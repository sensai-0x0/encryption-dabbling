# 03 — Cryptography primer

> **Field guide:** [README](README.md) · [01 Repository map](01-repository-map.md) · [02 Learning journey](02-learning-journey.md) · **03 Cryptography primer** · [04 Critical files](04-critical-files.md) · [05 Glossary](05-glossary.md) · [06 Workbook](06-exercises.md)

How the modern encryption stack works, built up one layer at a time: from sealing
a single message to the fourth strand Shaivra proposes. Each section ends with a
pointer into the repository where the real thing lives.

This primer favours intuition over formulas. When you want the formulas, follow
the pointers.

---

## The whole stack on one page

Every messaging system in the corpus is some subset of this diagram (from
`analysis/01-core-of-modern-encryption.md` §5):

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

Read it bottom-up: the sections below start with sealing one message (AEAD) and
climb to the root key and beyond.

---

## §1 Sealing one message: AEAD

**Authenticated encryption with associated data (AEAD)** takes a key, a nonce,
a plaintext and some associated data, and produces a ciphertext. It promises two
things at once:

- **Confidentiality:** without the key, the ciphertext reveals nothing about the
  plaintext except its length.
- **Integrity:** any change to the ciphertext *or the associated data* makes
  decryption fail.

The **nonce** must never repeat under the same key. Reusing it can leak the XOR
of two plaintexts and, for some AEADs, let an attacker forge messages. The
**associated data** is authenticated but not encrypted: headers, sender ids,
version numbers.

Examples: AES-GCM, ChaCha20-Poly1305.

> **In the repo:** `fables/01-the-magpie-and-the-sealed-letters.md`;
> `first-rodeo/02-primitives-toolbox.md` §AEAD; `first-rodeo/05-tools-practice-and-ethics.md` has a
> 60-second nonce-reuse demo.

## §2 Fingerprints and stamps: hashes and MACs

- A **hash** (SHA-256) turns any input into a fixed-size fingerprint. It is hard
  to find two inputs with the same fingerprint (collision resistance) or an input
  for a given fingerprint (preimage resistance).
- A **MAC** (HMAC) is a keyed fingerprint. Only someone with the key can produce
  a valid tag, so it proves a message came from a key-holder and was not changed.

## §3 Turning secrets into keys: HKDF

Raw shared secrets are lumpy: not uniformly random, and the wrong length. **HKDF**
fixes both in two steps:

1. **Extract:** `PRK = HMAC(salt, input key material)` squeezes the input into a
   uniform pseudorandom key.
2. **Expand:** `T(i) = HMAC(PRK, T(i−1) ∥ info ∥ i)`, with `T(0)` empty,
   stretches it into as many output bytes as needed (RFC 5869). The **info**
   string is a label that separates uses. Keys derived for "encryption" and for
   "authentication" are then computationally independent: knowing one tells you
   nothing useful about the other.

That label is called **domain separation**. Shaivra registers every label it uses
(`shaivra/root/v1`, `shaivra/stego/v1`, …) in `docs/IMPLEMENTATION.md`
Appendix B, and `rules/rust.md` treats changing one as a breaking change.

## §4 Agreeing on a secret in public

Two tools let strangers agree on a shared secret over a channel everyone can see.

**Diffie–Hellman (DH).** Each side has a secret number and publishes a public
value derived from it. Each side combines its own secret with the other's public
value and gets the same result. An eavesdropper sees both public values but
cannot compute the result. X25519 is the elliptic-curve version everyone uses.

**Key encapsulation (KEM).** One side publishes a public key. The other runs
`Encaps(pk)` to get a random shared secret *and* a ciphertext that carries it.
The owner runs `Decaps(sk, ct)` to recover the same secret. ML-KEM (FIPS 203) and
Classic McEliece are KEMs.

The difference that matters later: DH needs both sides to contribute; a KEM lets
one side push a secret to the other.

**Signatures** (Ed25519, ML-DSA, SQIsign) prove who sent something: only the
private key can sign, anyone with the public key can verify.

> **In the repo:** `first-rodeo/02-primitives-toolbox.md` §Diffie–Hellman, §KEMs;
> `decompose/01-base-protocol-anatomy.md` §5.

## §5 Starting a conversation while the other side sleeps: X3DH and PQXDH

Alice wants to message Bob, who is offline. Bob has uploaded a **prekey bundle**
to the server ahead of time: his identity key, a signed prekey and some one-time
prekeys.

**X3DH** has Alice run three or four DH operations mixing her identity and a fresh
ephemeral key with Bob's identity and prekeys, then feed all the results into
one HKDF. The result authenticates both parties *and* is fresh.

**PQXDH** adds one ML-KEM encapsulation to Bob's signed post-quantum prekey and
concatenates that secret into the same HKDF. This is the **concatenation
combiner**: the key stays *secret* as long as *either* the classical DH *or* the
KEM holds (under the dual-PRF assumption on HMAC). In libsignal's `pqxdh.rs` the
HKDF label is literally `WhisperText_X25519_SHA-256_CRYSTALS-KYBER-1024`.

One caveat matters: PQXDH's *authentication* is still classical. The PQXDH
specification says "Authentication in PQXDH is not quantum-secure", so it protects
against harvest-now-decrypt-later, not against an *active* quantum attacker
(`research/protocols/signal/processed/signal-pqxdh.md`).

> **In the repo:** `fables/02-the-sleeping-badgers-key-cupboard.md`;
> `research/protocols/signal/processed/signal-x3dh.md` and `signal-pqxdh.md`;
> `decompose/03-signal-libsignal.md` §2.

## §6 Keys that keep changing: the Double Ratchet

A single session key is a single point of failure. The **Double Ratchet** keeps
changing keys in two interlocking ways:

1. **The symmetric ratchet.** Every message advances a hash chain:
   `chain_key → (next_chain_key, message_key)`. Old chain keys are deleted. Since
   hashes can't run backwards, stealing today's chain key reveals nothing about
   yesterday's messages. That is **forward secrecy (FS)**.
2. **The DH ratchet.** Every round trip, each side contributes a fresh DH key, and
   the result is mixed into the **root key**. An attacker who stole the state
   but isn't actively interfering loses track after the next fresh DH. That is
   **post-compromise security (PCS)**, also called healing.

Forward secrecy protects the past. Post-compromise security protects the future.
They are different properties, and a protocol can have one without the other.
Megolm's hash ratchet only moves forward, which gives *partial* forward secrecy:
a stored ratchet value still decrypts everything after that point. But a Megolm
session never heals after compromise, so it has no PCS
(`research/protocols/matrix/processed/matrix-megolm.md`).

> **In the repo:** `fables/03-the-mill-that-forgot-old-keys.md`;
> `research/protocols/signal/processed/signal-double-ratchet.md`;
> `decompose/03-signal-libsignal.md` §3.

## §7 Surviving quantum computers: SPQR and the Triple Ratchet

A large quantum computer would break X25519. So the DH ratchet's healing would
fail. The fix is a post-quantum ratchet, but ML-KEM messages are about 1 KB each:
too large to attach to every chat message.

**SPQR** (the ML-KEM Braid) solves this with a **sparse continuous key agreement
(SCKA)**:

- It splits ML-KEM's large pieces into chunks that ride along on ordinary
  messages, erasure-coded so lost chunks don't matter.
- It uses ML-KEM's incremental interface, so encapsulation can start before the
  whole public key arrives.
- It only outputs a new key at **epoch** boundaries, which are strictly ordered.

The **Triple Ratchet** mixes the Double Ratchet output and the latest SPQR epoch
key into each message key. To break it, an attacker must break *both* the
classical and the post-quantum ratchet.

> **In the repo:** `fables/05-the-bridge-of-two-riddles.md`;
> `research/protocols/signal/processed/signal-mlkem-braid.md`;
> `decompose/03-signal-libsignal.md` §4.

## §8 Groups

Three designs appear in the corpus:

| Design | How it works | Trade-off |
|---|---|---|
| **Sender Keys** (Signal groups) | Each sender has one hash chain, shared with the group over pairwise sessions | Cheap, but no PCS per sender and no shared transcript |
| **Megolm** (Matrix) | One outbound hash ratchet per sender per room | Rotation is policy-driven; no PCS |
| **MLS / TreeKEM** (RFC 9420) | A tree of HPKE keys; a commit re-keys one path to the root | O(log n) re-keying with PCS; every member derives the same epoch secret |

That shared epoch secret gives MLS a hook for **transcript consistency**:
everyone can check they saw the same history. The *Send and Pretend* paper
(2607.27510) showed that WhatsApp, Signal, iMessage and Threema groups lack
this, so a malicious member can show different people different messages.

> **In the repo:** `fables/04-the-village-of-a-thousand-doors.md`;
> `decompose/04-matrix-stack.md`; `decompose/05-mls-implementations.md`.

## §9 The fourth strand: what Shaivra adds

`analysis/01-core-of-modern-encryption.md` §6 lists six assumptions every stack shares (B1–B6). Shaivra aims
at five of them: good endpoint randomness (B1), independent hybrid failures (B2),
undetectable key copies (B3), ciphertext that visibly looks like ciphertext (B4)
and, through its group extension, one shared group transcript (B5,
`analysis/YOLO.md` §7).

Its observation (B6): SPQR already made key agreement tolerant of a *slow, lossy,
low-capacity* channel. Steganography is exactly that kind of channel. So:

```
 visible lane  ─ DR (X25519) ──────────┐
               ─ SPQR (ML-KEM braid) ──┼─► combiner ─► root ─► chain ─► AEAD
 covert  lane  ─ McEliece SCKA (stego) ┘      ▲
                                              │
          r = HKDF( salt = Ext(HKDF(state) ∥ device_share), ikm = OS_RNG )
```

- **The covert lane** is a third SCKA. Each epoch sends a 96 B Classic McEliece
  ciphertext, a 200 B SQIsign signature, an 8 B epoch counter and a 32 B
  cross-lane commitment: **336 B**, hidden in ordinary LLM-generated text.
- **Why McEliece:** its public key is huge (261,120 B) but its ciphertext is tiny
  (96 B). Send the public key once over the visible lane; send only ciphertexts
  covertly.
- **The combiner** concatenates the three strand keys, each fixed at 32 bytes
  with a presence tag, into one HKDF keyed by the old root key. Where the strands
  are mixed (root key or message key) is still to be decided:
  libsignal mixes SPQR at the message-key layer (IMPLEMENTATION §3, item 4). The central claim is
  **monotonicity**: an attacker who fully controls the covert key still can't
  weaken the visible Triple Ratchet. Gate P0 must prove this, or the project
  stops.
- **Hedged entropy** combines several sources so one failing source (for
  example, a subverted RNG) isn't fatal. The design sketch's original version had
  a flaw: with a public extractor seed, a malicious RNG could bias the output. The
  fix chosen is to extract from the state and the device share only, then use that
  key to process the OS randomness with HKDF (decisions D6 and option (b),
  IMPLEMENTATION §8.3). That fix is itself a **[CLAIM]** until it is argued.
- **The clone tripwire:** each lane commits to the other's transcript. A cloned
  device that starts sending on one lane makes the lanes disagree, which raises
  `CLONE_SUSPECTED`. A clone that only reads is not detected.

What it does **not** buy: faster healing than SPQR. The covert lane heals over
days, by design.

Every property above is a **[CLAIM]** until its gate passes. See `goal.md` for
the kill criteria, and the [meta-analysis abstract](meta-analysis-abstract.md),
which ranks this direction first *because it is the cheapest to test*, not
because it is known to work.

> **In the repo:** `analysis/02-avenue.md`; `analysis/YOLO.md`;
> `docs/IMPLEMENTATION.md`.

---

## Three sentences to remember

1. Modern messaging is *agree → derive → encrypt*, re-run continuously by a
   ratchet.
2. Forward secrecy protects the past, post-compromise security heals the future,
   and post-quantum ratchets make the healing survive quantum computers.
3. Shaivra bets that a hidden, slow, extra ratchet strand can harden assumptions
   everyone else leaves unexamined, and it has pre-registered how that bet dies.
