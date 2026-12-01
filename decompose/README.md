# Encryption repository decomposition

This directory decomposes every repository cloned under `research/repos/` into its cryptographic role, protocol flow, trust assumptions, state transitions, and security trade-offs. It then compares the stacks from first principles.

**Review date:** 2026-12-01
**Method:** source-oriented review of the checked-out repositories, supplemented by the protocol specifications already in `research/protocols/`. This is an architectural analysis, not a new security audit, formal proof, or claim that a particular release is safe for production.

## Reading order

1. [Base-level protocol anatomy](01-base-protocol-anatomy.md) — a step-by-step model from identities and entropy to encryption, receipt, ratcheting, and recovery.
2. [Shared assumptions](02-shared-assumptions.md) — what must hold across the corpus, and which assumptions are often mistaken for protocol guarantees.
3. [Signal / libsignal](03-signal-libsignal.md) — asynchronous two-party setup, Double Ratchet, post-quantum ratcheting, sessions, and sender-key groups.
4. [Matrix stack](04-matrix-stack.md) — Matrix's specification, vodozemac's Olm/Megolm ratchets, and matrix-rust-sdk's identity and key-distribution state machine.
5. [MLS implementations](05-mls-implementations.md) — the common MLS protocol and the different provider/API choices in OpenMLS and mls-rs.
6. [Post-quantum primitive libraries](06-pq-primitive-libraries.md) — liboqs, PQClean, and libcrux; what KEM/signature libraries provide and what they deliberately leave to protocols.
7. [TFHE-rs](07-tfhe-rs.md) — encrypted computation rather than secure message transport.
8. [SQIsign](08-the-sqisign.md) — isogeny-based signatures rather than encryption or key establishment.
9. [Cross-stack comparison](09-cross-stack-comparison.md) — shared elements, material differences, and the consequences of each design choice.

## Repository inventory

| Repository | Reviewed commit | Category | Principal role |
|---|---:|---|---|
| `libsignal` | `68ba4f58a6c4` | Messaging implementation | Signal sessions, two-party and group encryption |
| `vodozemac` | `283b4e2158ed` | Messaging primitives | Olm and Megolm ratchets plus Matrix verification primitives |
| `matrix-rust-sdk` | `829c1809ecaf` | Messaging orchestration | Device trust, room-key distribution, backup, and E2EE state |
| `matrix-spec` | `f7fb1a63ef2e` | Protocol specification | Matrix event formats and required client/server behavior |
| `openmls` | `711d28ea5279` | Messaging implementation | RFC 9420 MLS library with pluggable providers |
| `mls-rs` | `67fc7e2efbb9` | Messaging implementation | RFC 9420 MLS library and client/group APIs |
| `liboqs` | `3a9a81ea176f` | Primitive library | Common C APIs for many PQ KEMs and signatures |
| `PQClean` | `0586a824fc0d` | Primitive source collection | Portable, standalone PQ reference implementations |
| `libcrux` | `24330863b3d1` | High-assurance primitive library | Classical/PQ primitives with scoped formal verification |
| `tfhe-rs` | `27bec6dc5a8b` | Encrypted-computation library | TFHE/FHE keys, ciphertexts, and homomorphic operations |
| `the-sqisign` | `f417ebd4c2c3` | Signature implementation | SQIsign key generation, signing, and verification |

`element-web` appears in the corpus manifest with `clone: false` and is not present under `research/repos/`; it is therefore outside this source review. Matrix client cryptography is covered at its actual implementation layers: `matrix-rust-sdk` and `vodozemac`.

## The most important distinction

A **protocol** coordinates identifiable participants, authenticated state transitions, key establishment, message protection, and recovery. A **primitive** performs a narrower operation such as encapsulating a secret, signing bytes, or encrypting one value. A ratchet or group key schedule connects primitives over time; it still depends on an application for identity, storage, transport, and policy.

Consequently, “common to every repository” does **not** mean “every repository has a handshake and a ratchet.” The common base is smaller: mathematical hardness assumptions, correct implementations, secret/random state, and a boundary between trusted and untrusted data. The richer messaging lifecycle is common to Signal, Matrix, and MLS, but not to the primitive, FHE, and signature repositories.

## Evidence and interpretation

- Paths and line ranges refer to the commits listed above, not to a moving upstream branch.
- Protocol specification claims, implementation behavior, and this report's comparisons are labeled separately where confusion is possible.
- “Post-quantum” is scoped to the component being discussed. A PQ KEM does not automatically make authentication, every ratchet, backups, or the whole application post-quantum secure.
- Forward secrecy (FS), post-compromise security (PCS), authentication, deniability, transcript consistency, metadata privacy, and availability are separate properties; none implies all the others.
