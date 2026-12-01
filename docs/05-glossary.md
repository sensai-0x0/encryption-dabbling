# 05 — Glossary

> **Field guide:** [README](README.md) · [01 Repository map](01-repository-map.md) · [02 Learning journey](02-learning-journey.md) · [03 Cryptography primer](03-cryptography-primer.md) · [04 Critical files](04-critical-files.md) · **05 Glossary** · [06 Workbook](06-exercises.md)

Terms and symbols used across the repository, in alphabetical order. Each entry
gives a plain definition first, then where to read more. Symbols are at the end.

---

## A

**A1–A4.** The four attacker abilities Shaivra adds to Signal's threat model:
entropy-failing endpoints (A1), correlated hybrid failure (A2), a censor or
auditor (A3), and a silent cloner (A4). → `analysis/YOLO.md` §1,
`docs/IMPLEMENTATION.md` §1.2.

**AEAD (authenticated encryption with associated data).** Encryption that also
detects tampering, including tampering with unencrypted headers. → Primer §1.

**Associated data.** Bytes that an AEAD authenticates but does not encrypt, such
as a message header.

## B

**B1–B6.** Six assumptions every stack in the corpus shares: good randomness,
independent hybrid failures, undetectable key copies, visible ciphertext, one
group transcript, and bandwidth as the reason PQ ratchets are sparse. →
`analysis/01-core-of-modern-encryption.md` §6.

**Backend.** The Rust trait in `cli/src/cipher.rs` that a real construction
implements. → [04 — Critical files](04-critical-files.md) §2.

**Braid.** See *ML-KEM Braid*.

## C

**[CLAIM].** A design property that has not been proven. In `analysis/YOLO.md` it
marks a hypothesis with a named test, not a result.

**Classic McEliece.** A code-based KEM with a very large public key (261,120 B
for `mceliece348864`) and a very small ciphertext (96 B). Shaivra's covert lane
uses it because only the ciphertext travels covertly.

**Clone tripwire.** Shaivra's cross-lane check that detects a copied device once
the copy starts sending. A clone that only reads is not detected. → YOLO §6.

**Combiner.** The function that mixes several secrets into one key. Signal and
Shaivra use concatenation followed by HKDF. → Primer §5, §9.

**Concatenation combiner.** `HKDF(salt, k₁ ∥ k₂ ∥ …)`. Secure as long as one
input is secret, under the dual-PRF assumption on HMAC.

**Covert lane.** Shaivra's third SCKA, whose messages are hidden in
LLM-generated text.

**CKA / SCKA (continuous key agreement / sparse CKA).** A protocol that keeps
producing fresh shared keys over a conversation. *Sparse* means keys come out
only at epoch boundaries, so the expensive messages can be chunked. SPQR is an
SCKA.

## D

**D1–D7.** The seven settled build decisions (crate layout, licence, McEliece
crate, SQIsign binding, ML-KEM/ML-DSA library, extractor, CLI meaning). →
`docs/IMPLEMENTATION.md` §2.

**Deniability.** The property that a transcript can't prove to a third party who
said what.

**Device share.** A secret bound to one device: a PUF response when hardware
exists, otherwise a TEE-sealed secret.

**Diffie–Hellman (DH).** Two parties derive a shared secret from each other's
public values. X25519 is the standard curve. → Primer §4.

**Domain separation.** Giving each use of a key derivation its own label, so keys
for different jobs are computationally independent. → Primer §3.

**Double Ratchet (DR).** Signal's classical ratchet: a hash chain per message for
forward secrecy, plus a DH step per round trip for post-compromise security. →
Primer §6.

**Dual PRF.** A function that stays pseudorandom when keyed through *either* of
its inputs. HMAC's dual-PRF property is what makes the concatenation combiner
safe when the salt is compromised.

## E

**Epoch.** A numbered period in an SCKA or MLS group. A new key is produced at
each epoch boundary.

**Erasure coding / fountain code.** Adding redundancy so a message can be rebuilt
from any large-enough subset of its chunks. Shaivra plans to use `raptorq`
(RFC 6330).

**Extractor.** A function that turns a source with some min-entropy into nearly
uniform bits. → *Leftover hash lemma*, *Hedged entropy*.

## F

**Fail closed.** On any error, refuse to proceed rather than falling back to
something weaker. The `shaivra` CLI exits 3 and writes nothing while no backend
exists.

**Forward secrecy (FS).** Stealing today's keys doesn't reveal past messages. →
Primer §6.

## H

**Hedged entropy.** Combining several randomness sources so one failing source
isn't fatal. Shaivra extracts a key from ratchet state and the device share, then
uses it to process OS randomness with HKDF (option (b)). → YOLO §5,
IMPLEMENTATION §8.3.

**HKDF.** HMAC-based key derivation: *extract* a uniform key, then *expand* it
into labelled sub-keys. → Primer §3.

**HMAC.** The standard MAC built from a hash function.

**Hybrid.** Combining a classical and a post-quantum primitive so the result is
secure if either holds.

## I

**Isogeny.** A structure-preserving map between elliptic curves. Finding one
between two given curves is the hard problem behind SQIsign.

## K

**KAT (known-answer test).** A fixed input/output pair published with a
primitive, used to check an implementation.

**KEM (key encapsulation mechanism).** One side encapsulates a fresh secret to
the other's public key; the other decapsulates it. → Primer §4.

**Kerckhoffs's principle.** A system must stay secure even when the attacker
knows everything about it except the key. → `first-rodeo/01-threat-models-and-security-goals.md` §1.

**Kill criterion.** A pre-registered result that stops or shrinks the project. →
`goal.md`.

## L

**Lattice.** A regular grid of points in many dimensions. Finding a short vector
in a high-dimensional lattice is believed hard, even for quantum computers. ML-KEM
and ML-DSA rest on related structured problems (Module-LWE and Module-SIS).

**Leftover hash lemma.** The theorem that a universal hash with a random seed
extracts nearly uniform bits from a source with enough min-entropy, provided the
source does not depend on the seed. That proviso is why IMPLEMENTATION §8.3
exists.

**L1–L4.** The four combiner lemmas gate P0 must prove: secrecy preservation, PCS
preservation, no strand confusion and epoch binding. → IMPLEMENTATION §4.1.

## M

**MAC (message authentication code).** A keyed tag proving a message came from a
key-holder and wasn't changed.

**Megolm.** Matrix's group ratchet: one hash ratchet per sender per room. No PCS.

**Min-entropy.** The worst-case unpredictability of a source: how hard its single
most likely output is to guess.

**MLS (Messaging Layer Security).** RFC 9420. Group messaging using a tree of
keys (TreeKEM). → Primer §8.

**ML-DSA.** NIST's lattice signature standard (FIPS 204).

**ML-KEM.** NIST's lattice KEM standard (FIPS 203), formerly Kyber.

**ML-KEM Braid.** Signal's specification of SPQR.

## N

**Nonce.** A number used once. Reusing an AEAD nonce under the same key is a
classic, catastrophic mistake.

## O

**Olm.** Matrix's pairwise protocol: triple DH plus a Double Ratchet.

## P

**P0–P5.** Shaivra's milestones, from the combiner proof (P0) to the auditor
harness (P5). → `goal.md`.

**PCS (post-compromise security).** After a compromise ends, future messages
become safe again. Also called healing. → Primer §6.

**Prekey bundle.** Keys a user uploads ahead of time so others can start a
session while they're offline.

**PQ / post-quantum.** Believed secure against attackers with large quantum
computers.

**PQXDH.** X3DH plus an ML-KEM encapsulation. → Primer §5.

**PRF (pseudorandom function).** A keyed function whose outputs look random to
anyone without the key.

**PUF (physically unclonable function).** A hardware fingerprint that comes from
manufacturing variation and is believed infeasible to clone. Its security is a
physical assumption, not a proof.

## Q

**Quad Ratchet.** Shaivra's design: the Triple Ratchet plus a covert fourth
strand.

## R

**Ratchet.** A key-update mechanism that only moves forward.

**Root key.** The top-level secret in a ratchet, from which chain keys are
derived.

## S

**Sealed sender.** Signal's feature that hides the sender from the server.

**Sender Keys.** Signal's group scheme: one hash chain per sender, distributed
over pairwise sessions.

**Shaivra.** The construction this lab proposes. → `analysis/YOLO.md`.

**SQIsign.** An isogeny-based signature with very small signatures (200 B in this
repo's `p324_3` build) and slow signing. A NIST additional-signatures round-3
candidate, not a standard.

**SPQR (Sparse Post-Quantum Ratchet).** Signal's ML-KEM-based SCKA. → Primer §7.

**Steganographic gap.** A measure of how detectable a hidden channel is, defined
against an auditor model (2602.23163). Shaivra's gate P5 requires it to be at
most ε.

**Steganography.** Hiding the existence of a message, not just its content.

## T

**Tamarin / ProVerif.** Tools that check symbolic models of protocols against
stated security properties.

**TEE (trusted execution environment).** An isolated area of a processor for
secrets. Weaker than a PUF: a TEE compromise can copy its contents.

**Transcript consistency.** All group members provably saw the same messages.
→ Primer §8.

**TreeKEM.** MLS's tree of keys. A commit re-keys one path to the root.

**Triple Ratchet.** Signal's Double Ratchet combined with SPQR. → Primer §7.

## X

**X3DH.** Signal's original asynchronous handshake: three or four DH operations
over a prekey bundle. → Primer §5.

**X25519.** Diffie–Hellman on Curve25519.

**`xc`.** Shaivra's cross-lane commitment: a hash of both lanes' epoch numbers and
transcript tips. → IMPLEMENTATION §3.

---

## Symbols

| Symbol | Meaning |
|---|---|
| `∥` | Concatenation |
| `⊕` | XOR, or loosely "combined with" in diagrams |
| `⊥` | Absent value (an empty strand in the combiner) |
| `ε`, `δ` | Small error or advantage bounds, fixed in advance |
| `λ` | Security parameter, in bits |
| `rk`, `rk'` | Root key before and after a ratchet step |
| `k_dr`, `k_spqr`, `k_cov` | The three strand keys feeding Shaivra's combiner |
| `ep_vis`, `ep_cov` | Visible-lane and covert-lane epoch numbers |
| `Ext_s`, `Ext` | Extractor (with seed `s`); Shaivra's chosen hedge uses HKDF-Extract |
| `H` | Hash function, or mean per-token entropy in the stego sections |
| `p^{1/3}` | Shorthand for `p^{1/3+o(1)}`: the best known *unconditional classical* attack on the supersingular isogeny and endomorphism-ring problems (2609.22018, 2610.21488) |
