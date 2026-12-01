# 01 — The core of modern encryption, as the repos actually build it

_Date: 2026-12-01. Sources: `research/repos/*` (shallow clones), `research/protocols/*/raw`, and arXiv abstracts from `research/.meta/arxiv.json`. Byte sizes come from the `api.h` headers in PQClean and the-sqisign._

## TL;DR

Eleven codebases from five organisations all build the same machine:

> **authenticated key agreement (DH ∥ KEM) → HKDF chain → AEAD, re-keyed continuously by a ratchet.**

The differences are in *which* KEM, *how often* the ratchet turns, and *who* the group is. Every design shares four assumptions: endpoint randomness is good, a key copy cannot be detected, ciphertext is visibly ciphertext, and hybrid components fail independently. Those shared assumptions are where to look for novelty (see `02-avenue.md`).

---

## 1. The repos, one paragraph each

| Repo | What it is | Core construction |
|---|---|---|
| **libsignal** (`rust/protocol`) | Signal's production protocol | PQXDH handshake, then the **Triple Ratchet**: Double Ratchet plus SPQR (Sparse Post-Quantum Ratchet, an external `spqr` crate, v1.7.0), sealed sender, sender keys for groups, and `tahini.rs` session-management policy |
| **vodozemac** | Matrix's Olm/Megolm in Rust | Olm: 3DH → `HKDF(0, S, "OLM_ROOT")` → Double Ratchet. Megolm: a 4-part hash ratchet per sender. It also has an HPKE module and ECIES. Classical only. |
| **matrix-rust-sdk** (`matrix-sdk-crypto`) | Element's crypto engine | Wraps vodozemac and adds device verification (SAS), cross-signing, key backup, dehydrated devices, and secret storage |
| **matrix-spec** | Normative Matrix spec | The wire format and trust model that sit around Olm/Megolm |
| **openmls / mls-rs** | RFC 9420 MLS | TreeKEM: a ratchet tree of HPKE keys, giving O(log n) group re-keying. Epochs, commits and a key schedule. Crypto providers are pluggable (libcrux, RustCrypto, AWS-LC, CryptoKit). |
| **libcrux** | Formally verified primitives (hax/F\*) | ML-KEM, ML-DSA, ECDH, and **libcrux-psq**, a handshake that registers a PQ-PSK. Its ciphersuites mix X25519 + ML-KEM-768 + **Classic McEliece 460896f**. |
| **liboqs / PQClean** | Reference PQ zoo | ML-KEM, HQC, Classic McEliece, ML-DSA, Falcon, SPHINCS+ |
| **the-sqisign** | Isogeny signatures | Very small sigs and keys, with the cost moved into signing time |
| **tfhe-rs** | TFHE fully homomorphic encryption | Computation on ciphertext using LWE plus programmable bootstrapping. This is the one repo that is not about transport. |

### Size reality check (from headers in the clones)

| Primitive | Public key | Ciphertext / Sig |
|---|---:|---:|
| ML-KEM-768 | 1 184 B | 1 088 B |
| HQC-128 | 2 249 B | 4 433 B |
| Classic McEliece 348864 | **261 120 B** | **96 B** |
| ML-DSA-44 | 1 312 B | 2 420 B |
| Falcon-512 | 897 B | ~666–752 B |
| SQIsign (p324_3, this repo's build) | **83 B** | **200 B** |

Most of the design pressure in modern PQ messaging comes from these numbers. SPQR exists because 1–2 KB KEM messages per ratchet step are too large to send in one message.

---

## 2. The Signal stack, layer by layer

1. **Identity.** Each user has a long-term X25519 identity key. XEdDSA lets the same key sign prekeys.
2. **Asynchronous handshake: X3DH → PQXDH.** The initiator combines DH(IK_a, SPK_b), DH(EK_a, IK_b), DH(EK_a, SPK_b), optionally DH(EK_a, OPK_b), and a KEM encapsulation to Bob's signed ML-KEM prekey. In `pqxdh.rs` the KDF info label is literally `WhisperText_X25519_SHA-256_CRYSTALS-KYBER-1024`. The PQ secret is concatenated into one HKDF, which is the standard "concat combiner".
3. **Double Ratchet (classical CKA).** Each round trip a fresh DH turns the root chain, which gives **post-compromise security (PCS)**. A symmetric hash chain per message gives **forward secrecy (FS)**.
4. **SPQR / ML-KEM Braid (sparse CKA).** The PQ ratchet cannot afford a full KEM per message, so it:
   - uses ML-KEM's **incremental interface**. `ct1` can be computed from the 32-byte `ek_seed` and the hash `hek`, before the 1 KB `ek_vector` arrives.
   - **erasure-codes** the large pieces into chunks that ride on ordinary messages.
   - emits keys only at **epoch** boundaries. Epochs are strictly ordered, which is the SCKA definition.
5. **Triple Ratchet** (`triple_ratchet.rs`) mixes the DR output and the SPQR epoch secret into the message key. To break it, an attacker must break both the classical and the PQ CKA.
6. **Sesame / Tahini** handle multiple devices, session archiving, simultaneous-initiation tiebreaks and deadlock breaking. These are pure state-machine policies, so they are where the protocol meets messy reality.
7. **Sealed sender** hides the sender from the server. It is the only metadata-hiding feature in the stack, and it is weak: timing and IP addresses remain visible.

## 3. The Matrix stack, compared

- **Olm** is the Double Ratchet with 3DH and no PQ component. In vodozemac it is the same structure as Signal, minus PQXDH and SPQR.
- **Megolm** uses one outbound hash ratchet per sender per room. It provides **no PCS**: a ratchet value can be shared forward, but the session cannot heal. Rotation is driven by policy (message count or time).
- In the Matrix model, **trust comes from verification** (SAS emoji, cross-signing) rather than from the protocol. "Matrix Reloaded" and the Least Authority audit show that most of the risk sits in that glue, not in the primitives.

## 4. MLS: the group generalisation

- TreeKEM turns pairwise ratchets into a tree. A commit re-keys the path from the committer to the root, so groups get O(log n) PCS.
- Every member derives the same epoch secret. That gives a cryptographic **transcript-consistency** hook which Signal groups (sender keys) do not have. *Send and Pretend* (2607.27510) shows the consequences: polls and group views in deployed apps can diverge.

## 5. The common skeleton

```
            ┌──────── long-term identity (sig or DH) ────────┐
handshake:  DH ∥ KEM ──► HKDF(label, transcript) ──► root key
                                                     │
ratchet:     CKA (DH, per round trip)  ⊕  SCKA (KEM, per epoch)
                                                     │
messages:            chain key ──► message key ──► AEAD
                                                     │
groups:      sender-key hash chain (Signal/Megolm)  or  TreeKEM (MLS)
```

Every repo is some subset of this diagram. The design moves available are:
- **Combiner:** concat-then-HKDF (Signal, libcrux-psq), or MLS-style PSK injection.
- **Cadence:** per message, per round trip, per epoch, or per commit.
- **Asymmetry of sizes:** McEliece has huge keys and tiny ciphertexts. ML-KEM is balanced. SQIsign has tiny signatures and slow signing.

## 6. Shared blind spots (the inputs to file 02)

| # | Assumption every repo makes | Evidence in the corpus that it is fragile |
|---|---|---|
| B1 | **Endpoint randomness is good** | *APQKE-DR* (2611.32024): low-entropy boot and RNG subversion collapse PQ-initialised ratchets |
| B2 | **Hybrid components fail independently** | *Correlated Failures in Hybrid PQ + QKD* (2611.39984): defence-in-depth claims fail under a joint failure distribution |
| B3 | **A key copy cannot be detected.** PCS heals only after the attacker stops being active. | Classical state can always be cloned. The ancillary unclonable-crypto papers (2603.08916, 2607.28561, 2608.17629, 2610.03590) show what changes when it cannot be cloned. |
| B4 | **Ciphertext looks like ciphertext.** The existence of communication leaks. | Only sealed sender and mixnets (2608.13008, 2609.01326, 2611.22732) address this, and only at the network layer |
| B5 | **The group sees one transcript** | *Send and Pretend*: it does not, outside MLS |
| B6 | **Bandwidth is the reason PQ ratchets are sparse** | SPQR exists because of 1 KB messages. Nobody has asked what else a *sparse, chunked, erasure-coded* key-agreement lane could ride on. |

B6 is the one most likely to lead somewhere new. SPQR has made PQ key agreement **tolerant of a slow, lossy, low-capacity carrier**. That is exactly the kind of channel steganography provides.
