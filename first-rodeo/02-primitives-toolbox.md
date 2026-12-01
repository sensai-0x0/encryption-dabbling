# 02 — The Primitives Toolbox

Protocols are built from a small set of building blocks called **primitives**. As a protocol analyst you usually **assume the primitives are sound** and attack how they're *combined*. To do that you need to know, for each one, three things:

1. **What it promises**
2. **What it does *not* promise** (the thing people wrongly assume)
3. **How it gets misused**

---

## The cheat sheet

| Primitive | Promises | Does **not** promise | Classic misuse |
|---|---|---|---|
| **Hash** (SHA-256, SHA-3, BLAKE2) | Collision and preimage resistance | Secrecy or authentication | `H(key ‖ msg)` used as a MAC, which allows length-extension with SHA-2 |
| **MAC** (HMAC, Poly1305) | Only key-holders can produce a valid tag | Confidentiality or non-repudiation | Non-constant-time tag comparison leaks the tag byte by byte |
| **Block cipher** (AES) | A keyed permutation on 16-byte blocks | Anything on its own, because it needs a *mode* | ECB mode makes equal blocks produce equal ciphertexts (the "ECB penguin") |
| **Stream / CTR mode** | XOR with a pseudorandom keystream | Integrity: flipping a ciphertext bit flips the plaintext bit | Nonce reuse exposes `c1 ⊕ c2 = p1 ⊕ p2` |
| **AEAD** (AES-GCM, ChaCha20-Poly1305) | Confidentiality and integrity, plus authenticated "associated data" | Safety under nonce reuse; key commitment | Reused nonce: GCM leaks the authentication key |
| **KDF** (HKDF) | Turns shared secrets into independent, uniform keys | Strength from low-entropy input (passwords need Argon2 or scrypt) | Missing `info`/context labels let keys for different purposes collide |
| **Diffie–Hellman / ECDH** (X25519) | Two parties derive a shared secret over a public channel | Authentication: plain DH is wide open to MITM | Not validating peer public keys enables invalid-curve and small-subgroup attacks |
| **Signature** (Ed25519, ECDSA, ML-DSA) | Only the private-key holder can sign; anyone can verify | Freshness: an old signature can be replayed | ECDSA nonce reuse reveals the private key |
| **KEM** (ML-KEM / Kyber) | Encapsulate a random secret to a public key | Authentication of the sender | Not binding the KEM ciphertext/public key into the transcript |
| **RNG / CSPRNG** | Unpredictable bytes | Anything, if it's seeded badly | Low-entropy seeds on embedded devices produce shared RSA factors |

---

## The primitives in more depth

### Hashes

A hash maps any input to a fixed-size digest. Good hashes are **one-way** (preimage resistant) and **collision resistant**. Protocols use them for transcript hashes, commitments, fingerprints ("safety numbers") and as building blocks for HMAC and HKDF.

*Red flag:* a protocol that hashes a concatenation of variable-length fields without length prefixes. `H("ab" ‖ "c") = H("a" ‖ "bc")`, which is an **ambiguous encoding** bug.

### MACs

A MAC is a keyed checksum. HMAC-SHA-256 is the standard. In AEAD, Poly1305 or GHASH plays this role.

*Red flag:* MAC-then-encrypt with CBC padding, the TLS ≤1.2 pattern. It leads to padding oracles (see file 04). **Encrypt-then-MAC** or AEAD is the safe order.

### Symmetric encryption and AEAD

Modern protocols should use AEAD. It takes:

```
AEAD.Encrypt(key, nonce, plaintext, associated_data) -> ciphertext ‖ tag
```

The **nonce must never repeat under the same key**. This is the single most important rule in applied crypto, and you can see why by running the demo in [file 05](05-tools-practice-and-ethics.md#hands-on-1-nonce-reuse-in-60-seconds).

*Associated data* (AD) is authenticated but not encrypted, for things like headers, sender IDs and sequence numbers. Ask yourself: **what *should* be in the AD but isn't?**

*Key commitment:* standard AES-GCM and ChaCha20-Poly1305 are *not* key-committing. One ciphertext can be crafted to decrypt validly under two different keys. That matters in group messaging and in "invisible salamander" attacks.

### Key derivation (HKDF)

HKDF has two steps:

- **Extract:** `PRK = HMAC(salt, input_key_material)` concentrates entropy.
- **Expand:** `OKM = HMAC(PRK, info ‖ counter)` derives as many labelled keys as needed.

Protocols chain HKDF calls into a **key schedule**. Signal's root chain, TLS 1.3's schedule and Noise's `MixKey` are all HKDF chains. When you analyse one, draw the chain as a diagram (see file 03).

### Diffie–Hellman

Alice picks secret `a` and sends `A = g^a`. Bob picks `b` and sends `B = g^b`. Both compute `g^ab`. An eavesdropper sees `A` and `B` but can't compute `g^ab`. This is the CDH assumption.

**DH alone authenticates nobody.** Mallory can do DH with Alice *and* with Bob and relay between them. Every authenticated key exchange is an answer to the question "how do we stop that?" The answers are signatures (SIGMA, TLS), static DH keys mixed in (X3DH, Noise), or out-of-band verification (safety numbers, QR codes).

In protocol specs:

- **Ephemeral keys** (`e`, `EK`) are fresh per session and give forward secrecy.
- **Static / identity keys** (`s`, `IK`) are long-term and give authentication.
- **Signed prekeys / one-time prekeys** (`SPK`, `OPK`) let someone start a session while the other side is offline. These are Signal-specific.

### Signatures

A signature proves who produced a message and is publicly verifiable, so it gives non-repudiation. This is why deniable protocols like X3DH *avoid* signing the conversation and use DH-based authentication instead.

*Red flag:* **what exactly is signed?** If the signature doesn't cover the session's ephemeral values and both identities, it can probably be replayed or redirected into another session.

### KEMs and post-quantum crypto

A **Key Encapsulation Mechanism** has three operations:

```
(pk, sk)        = KeyGen()
(ct, ss)        = Encaps(pk)      // sender gets ciphertext + shared secret
ss              = Decaps(sk, ct)  // receiver recovers shared secret
```

KEMs replace DH in post-quantum settings because lattice schemes don't offer a non-interactive DH-style operation. The standards are **ML-KEM** (FIPS 203), **ML-DSA** (FIPS 204) and **SLH-DSA** (FIPS 205).

**Hybrid** designs (Signal PQXDH, Apple PQ3, TLS X25519MLKEM768) combine classical ECDH with ML-KEM, so an attacker has to break *both*. When analysing a hybrid, check:

- Are *both* secrets fed into the KDF? A combiner that discards one is a downgrade.
- Is the KEM ciphertext/public key bound into the transcript? Unbound KEM values are a recurring source of issues in formal analyses.
- Can the attacker strip the PQ part and fall back to classical-only?

---

## Rule of thumb

> **Primitives rarely break. Glue breaks.**
>
> When you read a protocol, the interesting questions are almost never "is AES secure?" They are "is this nonce unique?", "does this signature cover that field?", "is this key used for two purposes?" and "what happens if this message is replayed?"

---

**Previous:** [01 — Threat models](01-threat-models-and-security-goals.md) · **Next:** [03 — Reading a protocol](03-reading-a-protocol.md)
