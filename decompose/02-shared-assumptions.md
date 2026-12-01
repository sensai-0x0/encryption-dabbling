# 02 — Shared assumptions across the repositories

## Executive summary

The repositories do **not** share one mathematical hardness assumption or one threat model. Their real common denominator is operational:

1. A mathematical problem or primitive must remain hard for the intended adversary.
2. Secret values and fresh randomness must be generated and handled correctly.
3. Implementations must preserve the primitive's preconditions and reject invalid inputs.
4. Trusted state must not be confused with attacker-controlled network data.
5. The surrounding application must supply the identity, storage, transport, and policy guarantees that a lower layer explicitly leaves undefined.

The messaging stacks add further assumptions about credential authenticity and state progression. Those are not meaningful in the same way for a standalone KEM, FHE operation, or signature function.

## 1. Computational assumptions are a family, not a single foundation

| Repository/stack | Important computational or primitive assumptions |
|---|---|
| Signal classical path | Diffie–Hellman-related assumptions for X25519 key agreement; secure hashes/KDFs; MAC/AEAD security; signature security where used |
| Signal PQ path | Classical assumptions **and** Module-LWE/ML-KEM security for hybrid confidentiality; classical identity authentication remains a separate boundary in PQXDH |
| Matrix Olm | Curve25519 DH security, HKDF/HMAC/SHA-256, AES-CBC plus HMAC construction |
| Matrix Megolm | One-way HMAC ratchet, AES-CBC plus HMAC, Ed25519 signatures, and authentic Olm distribution |
| MLS | Cipher-suite-selected KEM/HPKE, KDF/hash, AEAD, and digital signature security; credential authentication supplied by the AS |
| liboqs / PQClean | Scheme-specific lattice, code-based, hash-based, multivariate, isogeny, or other assumptions; there is no universal “PQ security” assumption |
| libcrux | Same primitive-level requirements as the selected classical/PQ algorithm, plus correctness of its verified/unverified implementation boundary |
| TFHE-rs | LWE/GLWE-related lattice hardness with selected parameters, correct noise/failure bounds, and the stated IND-CPA or IND-CPA^D model |
| SQIsign | SQIsign's isogeny/quaternion-related hardness assumptions plus hash/challenge and signature-soundness requirements |

### What “hybrid” does and does not assume

A well-designed hybrid combiner can preserve confidentiality when at least one component remains secure, but this is a property of the **complete combiner and transcript binding**, not an automatic result of placing two algorithms side by side. Authentication can have a different robustness boundary from confidentiality. Signal's PQXDH is the clearest example in this corpus: its PQ shared-secret protection does not make its classical identity authentication quantum secure.

## 2. Randomness and freshness

All stacks assume an appropriate source of cryptographic randomness or an exactly specified deterministic alternative.

- Ephemeral DH keys and ratchet keys must be unpredictable.
- KEM key generation and encapsulation require the scheme's specified randomness.
- Prekeys and `KeyPackage`s need freshness to support one-time consumption and FS.
- Symmetric session seeds, challenges, IVs/nonces, and some signatures have scheme-specific uniqueness or unpredictability requirements.
- TFHE encryption samples randomness and noise; incorrect distributions can break security or correctness, not merely performance.
- Test RNGs and deterministic known-answer-test paths are not production entropy sources.

**Freshness is also a state assumption.** A randomly generated key that is restored and reused after a backup rollback is no longer one-time in the protocol sense.

## 3. Endpoint integrity and secrecy of local state

The protocols assume that an honest endpoint performs the specified operations and protects its current secrets.

A currently compromised endpoint can generally:

- read received and sent plaintext;
- export current and future keys derivable from compromised state;
- sign or MAC as the compromised identity;
- alter safety warnings, membership displays, and verification UI;
- weaken randomness or leak newly generated secrets, preventing PCS;
- retain keys that the protocol asks it to delete.

FS and PCS therefore concern carefully scoped compromise scenarios, not immunity to a persistently hostile endpoint. Recovery requires new honest entropy, an honest implementation, and authenticated protocol progress.

## 4. Correct deletion and protected storage

Ratchet security depends on state lifecycle as much as on algorithms:

- Old chain keys must become unavailable to the adversary for forward secrecy.
- One-time private prekeys must actually be consumed/deleted according to protocol rules.
- Skipped-message keys intentionally remain available for out-of-order decryption and enlarge the sensitive state set.
- Exported Megolm state intentionally grants decryption from its ratchet index onward.
- Backups and multi-device replication must be treated as additional copies of security-critical state.
- Persistent storage must resist accidental or malicious rollback if one-time use and monotonic ratchets are to survive restarts.

The libraries do not all make the same storage promise. OpenMLS and mls-rs expose storage/provider abstractions; matrix-rust-sdk implements a persistent E2EE state machine; vodozemac and primitive libraries operate at a narrower state/API layer.

## 5. Authentication requires an external trust decision

A signature proves possession of a signing key corresponding to a public key. It does not prove that the public key belongs to the human name shown in a UI.

Every complete messaging deployment needs an answer to:

> Which credential is authorized to represent this user/device/group member now?

| Stack | Where that answer comes from |
|---|---|
| Signal | Identity-key distribution and client verification/trust policy; prekey signatures authenticate parts of the bundle to an identity key |
| Matrix | Device identity keys, cross-signing, SAS/QR verification, and SDK trust requirements |
| MLS | The application's Authentication Service validates Basic/X.509 or custom credentials under group policy |
| KEM/signature/FHE libraries | No user-level answer; callers must bind keys to identities and contexts |

This assumption is especially important under active attack. A malicious key directory that can replace both a victim's key and the associated trusted identity mapping can mount impersonation even when every signature verifies mathematically.

## 6. Delivery infrastructure is usually untrusted for content, but not irrelevant

Signal, Matrix, and MLS are designed around asynchronous delivery through infrastructure that need not learn message plaintext. They nevertheless assume or require selected behavior from delivery and application layers:

- Handshake/prekey/`KeyPackage` lookup must return usable data.
- Ciphertexts must eventually be delivered for communication and healing to progress.
- Replay and duplication handling may be shared between protocol and application.
- Group operations may need ordering or fork-resolution policy.
- Attackers can drop precisely the messages that would advance a ratchet or heal a compromise.

MLS makes the Delivery Service explicit and discusses its role in ordering and available `KeyPackage`s. Matrix's homeserver carries events and device-key APIs while the SDK decides trust. libsignal exposes protocol operations that sit inside Signal's larger client/service workflow.

**Common availability limitation:** E2EE cannot force an adversarial server or network to deliver messages.

## 7. Group membership and insider policy

Encryption to a group assumes that authorized members are permitted to read group plaintext. Any member can copy or republish it.

Beyond that baseline, the stacks make different choices:

- MLS authenticates proposals/commits and evolves shared epochs, but applications and the AS/DS still shape membership authorization and message ordering.
- Megolm efficiently distributes a sender's ratchet, but group confidentiality depends on secure room-key distribution and rotation policy; it does not provide transcript consistency by itself.
- Signal sender-key groups distribute symmetric sender state over pairwise sessions; membership changes require appropriate session/key management.

“End-to-end encrypted group” therefore does not imply byzantine agreement, consistent history, sender anonymity, or protection from a legitimate but malicious member.

## 8. Primitive correctness and implementation safety

Across all repositories, the mathematical scheme is only one part of the assumption set:

- Parsers must bound attacker-controlled allocation and reject malformed encodings.
- Public keys/ciphertexts must be validated as required by the scheme.
- Decapsulation/decryption failures must not leak useful secret-dependent behavior.
- Secret-dependent branches and memory accesses can create side channels.
- Compiler optimizations and hardware must preserve intended behavior.
- Secret memory may persist unless zeroization is implemented and effective.
- Serialization and state migration must not change cryptographic meaning.

Assurance differs sharply:

- libcrux documents scoped functional correctness, memory safety, and secret-independence verification, while explicitly not guaranteeing that final executables are side-channel resistant or that all secrets are zeroized.
- PQClean emphasizes clean portable source and testing; its checked list has not historically guaranteed every secret-independence property for every implementation, and the reviewed snapshot is retired.
- liboqs aggregates implementations with different provenance, maintenance, and assurance levels and carries a strong production-use warning in the reviewed README.
- vodozemac reports an external audit; that does not audit every Matrix client/server composition or all future code.
- mls-rs reports RFC conformance work but no full third-party security audit in its reviewed README.
- TFHE-rs explicitly states that side-channel mitigations were not yet implemented in the reviewed README.

These statements are not interchangeable with protocol security proofs.

## 9. Domain separation and composition

The messaging protocols assume that keys and signatures used for one purpose cannot be silently reinterpreted for another. Labels, transcript hashes, protocol versions, cipher-suite identifiers, group/session IDs, and message types help provide that separation.

Composition also creates assumptions absent from isolated primitive tests:

- Identity keys must be bound to prekeys and recipients.
- A KEM ciphertext must be bound to the intended encapsulation key/session where the protocol requires it.
- Group membership must be bound to epoch/key schedule state.
- Room/session keys must be distributed over an authenticated channel.
- One component's replay or unknown-key-share behavior can amplify into long-lived group-key exposure.

A secure KEM, secure AEAD, and secure signature do not automatically compose into a secure messaging protocol.

## 10. Metadata, traffic analysis, and denial of service are separate models

None of the reviewed encryption protocols should be summarized as “hides everything from the server.”

Potentially exposed information includes participants, device counts, room/group identifiers, timing, sizes, message frequency, push tokens, IP addresses, and public protocol fields. The exact exposure depends on deployment and optional protections.

Likewise, cryptographic authentication does not eliminate resource exhaustion. Attackers may flood prekey lookups, malformed ciphertexts, skipped-message indices, expensive PQ operations, FHE ciphertexts, or signature verifications. Size limits, quotas, bounded state, and early validation remain necessary.

## 11. Assumptions that are *not* shared

To avoid false equivalence:

- **Not all are asynchronous messaging protocols.** Only the Signal, Matrix, and MLS stacks implement that broader architecture.
- **Not all provide encryption.** SQIsign is a signature scheme; primitive libraries also contain signatures.
- **Not all provide PCS.** Megolm's sender ratchet lacks in-session PCS; one-shot primitives have no session recovery concept.
- **Not all are post-quantum.** Olm/Megolm and several MLS suites are classical; TFHE's lattice basis does not make it a drop-in PQ messaging protocol.
- **Not all hide metadata.** This requires additional transport and system design.
- **Not all authenticate users.** Primitive APIs and much of the cryptographic core rely on callers for identity binding.
- **Not all have the same assurance level.** Reference code, audited code, conformance-tested code, and formally verified code make different claims.

## 12. Minimal checklist for evaluating any new construction

1. Name the exact hardness assumptions and primitive security notions.
2. Separate confidentiality from authentication and hybridize each deliberately.
3. Specify randomness, freshness, nonce, and one-time-consumption requirements.
4. Draw the identity-to-key trust path and define malicious-directory behavior.
5. Specify state deletion, persistence, backup, rollback, and multi-device behavior.
6. Define FS/PCS in terms of concrete compromised state and message windows.
7. State what malicious members and delivery services can reorder, replay, or suppress.
8. Bind protocol version, suite, identities, membership, and context into authentication.
9. Bound parsing and skipped/epoch state before expensive or persistent operations.
10. Treat metadata protection, availability, and endpoint compromise as separate engineering problems.

## Primary references

- [RFC 9750: Authentication Service, Delivery Service, and security considerations](https://www.rfc-editor.org/rfc/rfc9750.html#section-4)
- [RFC 9420: Security considerations](https://www.rfc-editor.org/rfc/rfc9420.html#section-16)
- [PQXDH security properties and limitations](../research/protocols/signal/processed/signal-pqxdh.md)
- [Double Ratchet security properties and limitations](../research/protocols/signal/processed/signal-double-ratchet.md)
- [Megolm limitations](../research/protocols/matrix/processed/matrix-megolm.md)
- [libcrux verification and side-channel scope](../research/repos/libcrux/README.md#L54-L70)
- [liboqs limitations and production warning](../research/repos/liboqs/README.md#L85-L105)
- [TFHE-rs security model and side-channel disclaimer](../research/repos/tfhe-rs/README.md#L194-L218)
