# 09 — Cross-stack comparison

## 1. Compare roles before comparing algorithms

| Repository/stack | What it actually supplies | What it does not supply by itself |
|---|---|---|
| libsignal | Signal's asynchronous session and messaging cryptographic protocols | Complete application identity UI, transport reliability, metadata protection, or endpoint security |
| vodozemac | Olm/Megolm sessions and supporting Matrix crypto | Homeserver synchronization, room membership policy, device-list trust, backups |
| matrix-rust-sdk | Matrix E2EE orchestration, device verification/trust, room-key and backup state | The fundamental Olm/Megolm algorithms, which it obtains from vodozemac |
| matrix-spec | Interoperable event formats and client/server requirements | A software implementation or assurance for a particular client |
| OpenMLS / mls-rs | MLS group key agreement, epochs, message protection, state/provider APIs | A complete Authentication Service, Delivery Service, transport, or application policy |
| liboqs | Uniform API over many PQ KEM/signature implementations | Identity, sessions, ratchets, transcript binding, replay policy |
| PQClean | Standalone scheme implementations for reuse/testing | An integrated library, higher-level protocol integration, or current maintenance in the reviewed archived snapshot |
| libcrux | Classical/PQ primitives and selected protocol building blocks with scoped verification | A complete deployment-independent messaging trust model; blanket verification of every binary |
| TFHE-rs | Encryption and evaluation of computations over encrypted data | Secure messaging sessions, peer authentication, transport, or ordinary AEAD semantics |
| SQIsign | Post-quantum digital signatures | Encryption, KEM-based key establishment, sessions, or ratcheting |

The main architectural split is therefore:

```text
Signal / Matrix / MLS       = protocols and state machines over time
liboqs / PQClean / libcrux = replaceable cryptographic operations
TFHE-rs                    = computation while data remains encrypted
SQIsign                    = authentication/signing primitive
```

## 2. The shared messaging skeleton

Signal, Matrix, and MLS all implement versions of the following:

| Common element | Signal | Matrix | MLS |
|---|---|---|---|
| Device/user identity | Identity keys and account/device session conventions | Device keys plus cross-signing and verification | Credentials and signature keys validated by an Authentication Service |
| Offline initiation | Prekey bundles and an initial message | Device identity/one-time keys and Olm pre-key messages | Pre-published `KeyPackage`s and `Welcome` |
| Shared-secret establishment | Multiple DH operations; PQXDH adds a KEM secret | Olm Triple DH with Curve25519 | HPKE/TreeKEM path secrets and epoch key schedule |
| Key derivation | HKDF/HMAC-based root and chain schedules | HKDF/HMAC/SHA-256 schedules | Cipher-suite KDF with labeled epoch secrets |
| Continuous state | Pairwise root/send/receive chains; SPQR V1 for new reviewed sessions, with legacy exceptions | Olm pairwise chains; Megolm sender hash ratchet | TreeKEM group epochs plus per-sender secret-tree generations |
| Message integrity/confidentiality | Authenticated encryption or encrypt-then-MAC, depending on protocol path | AES-CBC + HMAC in Olm/Megolm; Ed25519 also authenticates Megolm | Cipher-suite AEAD with authenticated MLS framing/context |
| Out-of-order support | Skipped message keys | Olm skipped keys; Megolm random-access ratchet | Per-sender generation derivation under epoch/replay policy |
| Group efficiency | Sender-key group sessions over pairwise channels | Megolm room keys distributed over Olm/other secure channels | Native group key agreement and shared epoch keys |
| Server role | Prekey/ciphertext delivery and service features | Homeserver key APIs, to-device events, room-event storage | Application-defined directory and Delivery Service |

The difference is not whether these stacks “use a ratchet.” It is the **shape, ownership, and replacement schedule of the state**.

## 3. Initial key establishment

### Signal: X3DH background → current PQXDH

- X3DH combines identity, signed-prekey, ephemeral, and optionally one-time-prekey DH results. It remains relevant protocol background, but the reviewed libsignal rejects new incoming X3DH sessions.
- PQXDH retains this structure and adds a PQ KEM encapsulation secret to the KDF input.
- The KEM protects initial confidentiality against recorded-traffic quantum attacks under its assumptions.
- PQXDH's own specification limits the claim: mutual authentication remains classical, so “PQXDH” must not be read as “every aspect is post-quantum secure.”
- One-time and last-resort prekey behavior determines replay and FS details.

### Matrix: Olm Triple DH

- Alice uses her identity key and an ephemeral key with Bob's identity and one-time key.
- Three DH outputs feed the initial HKDF root/chain state.
- The base Olm 3DH has no separate X3DH-style signed prekey; Matrix nevertheless publishes `signed_curve25519` one-time keys and verifies their device signatures in the SDK.
- Matrix additionally binds sender/recipient users and device keys inside encrypted Olm plaintext. Those SDK/spec checks—not vodozemac's generic session MAC alone—provide Matrix identity binding.

### MLS: asynchronous group initiation

- A member obtains other members' signed `KeyPackage`s.
- Add proposals and a commit establish/update group state; `Welcome` conveys the new member's entry into the epoch.
- HPKE path encryption and the epoch secret schedule replace the need for a separate O(n) pairwise-session architecture inside the MLS protocol.
- Credential meaning and package-directory behavior remain application responsibilities.

**Key distinction:** Signal and Olm initialize a pairwise session that may later carry group keys; MLS initializes and evolves the group as the primary cryptographic object.

## 4. Continuous key evolution and compromise recovery

| Design | One-way symmetric advance | Fresh asymmetric input | FS profile | PCS profile |
|---|---|---|---|---|
| Signal Double Ratchet | Per-message sending/receiving chains | DH ratchet steps | Old message keys protected when prior state is deleted | Can heal after honest, authenticated fresh DH input; active persistent compromise can defeat it |
| Signal Triple Ratchet / SPQR | Classical chains plus PQ epoch-derived chains | DH and ML-KEM continuous agreement | Hybrid design protects under its combined assumptions | PQ healing is sparse and depends on message exchange/progress |
| Olm | Per-message chain | Curve25519 ratchet steps | Similar conceptual pairwise-chain model | Classical healing under fresh honest ratchet progress |
| Megolm | Four-part HMAC ratchet with efficient seeking | None inside an outbound session | Partial: retained/shared ratchet state exposes messages from that index onward | No in-session backward secrecy/PCS; rotate sessions to limit exposure |
| MLS | Secret-tree per-sender generations | TreeKEM commit secret and epoch transition | Old epochs/generations protected subject to retained state | Fresh commits can heal scoped compromise; insider/delivery/state caveats remain |
| TFHE | No messaging ratchet | Not applicable | Determined by key/ciphertext retention, not conversational FS | No messaging PCS notion |
| KEM/signature libraries | No messaging ratchet | One operation at a time | Determined by caller | Determined by caller |

### The central group trade-off

Megolm optimizes for efficient sending, server-held history, and selective history sharing. The cost is that a current outbound ratchet predicts future state and an exported old ratchet permits decryption from that point forward.

MLS optimizes for continuous group key agreement and membership-driven epochs. The cost is more group-state machinery, commit ordering/fork handling, and infrastructure assumptions.

Signal sender keys use pairwise secure channels to distribute group sender state, retaining a sender-key performance model while relying on correct group membership and rotation above the pairwise primitive.

## 5. Group consistency and history

### Megolm

- A ciphertext can be decrypted repeatedly given the appropriate ratchet state.
- Replay detection is an application responsibility.
- The base design does not ensure every recipient sees the same transcript.
- History can intentionally be shared by exporting ratchet state at an index.

### MLS

- Group members authenticate shared state through tree/epoch transcripts and commits.
- Concurrent commits and delivery behavior still require DS/application policy; MLS is not a standalone consensus system.
- New-member access to application history is separate from deriving the current MLS epoch.
- Exporters and application state must be handled separately from message keys.

### Signal groups

- Pairwise sessions distribute sender-key material and control messages.
- Each sender has its own group encryption state.
- Membership and delivery semantics depend on the surrounding Signal group/session system.

**Comparison conclusion:** “same plaintext for everyone” and “same ordered history for everyone” are different guarantees. None of the three should be treated as a general solution to metadata privacy or distributed consensus.

## 6. Cryptographic algorithm profile

| Layer | Classical profile | PQ profile in reviewed corpus |
|---|---|---|
| Signal | X25519/Curve25519, SHA-2/HKDF/HMAC, AES-based message protection, Ed/XEdDSA-related identity mechanisms | PQXDH KEM input and ML-KEM Braid/SPQR/Triple Ratchet; exact deployment state must be checked separately |
| Matrix | Curve25519, Ed25519, SHA-2/HKDF/HMAC, AES-256-CBC | No PQ Olm/Megolm path identified in the reviewed stack |
| OpenMLS | Bundled providers advertise RFC suites 1–3: X25519/P-256 HPKE, AES-GCM or ChaCha20-Poly1305, Ed25519/P-256 signatures | Broad opt-in draft/private matrix: pure/hybrid ML-KEM, XWing, and selected ML-DSA suites; provider subsets differ and these are not RFC 9420 defaults |
| mls-rs | Multiple RFC suites through OpenSSL, AWS-LC, RustCrypto, WebCrypto, or CryptoKit backends | AWS-LC-only private pure-ML-KEM and XWing experiments with classical signatures and placeholder HPKE KEM IDs; not wire-compatible by assumption with OpenMLS drafts |
| liboqs | Supporting symmetric code as needed | Broad KEM/signature catalog with mixed standardization, maintenance, and assurance tiers |
| PQClean | Common AES/SHA/random utilities | ML-KEM, HQC, Classic McEliece, ML-DSA, Falcon, SPHINCS+ implementations (with older names remaining in prose); archived snapshot |
| libcrux | X25519/P-256, AES, ChaCha, SHA, Ed25519/ECDSA/RSA-PSS | ML-KEM, ML-DSA, hybrid KEM constructions such as X-Wing |
| TFHE-rs | Lattice-based FHE | Lattice hardness does not turn it into an MLS/Signal replacement |
| SQIsign | Hash/arithmetic support around isogenies | Isogeny-based signatures only |

Algorithm agility is useful only when both sides negotiate the same suite, credentials remain valid, and the protocol's security composition is understood.

## 7. Trust placement

| Question | Signal | Matrix | MLS |
|---|---|---|---|
| Who says this key belongs to this identity? | Signal identity/prekey model plus client trust verification | Cross-signed device graph and verification policy | Application-selected Authentication Service |
| Who supplies offline key material? | Prekey directory/service | Homeserver device-key APIs | DS/directory |
| Who orders group updates? | Surrounding session/group workflow | Room/event and client semantics | DS plus application commit/fork policy |
| Who stores E2EE state? | Client/session stores | matrix-rust-sdk store and backup machinery | Implementation storage/provider interfaces |
| Who decides room/group membership? | Signal application/group system | Matrix room authorization plus client key policy | Application proposals/credential and authorization policy |

MLS deliberately standardizes cryptographic group state while leaving more deployment architecture open. Matrix specifies a larger federated client/server ecosystem. libsignal implements protocols within Signal's more integrated product architecture.

## 8. Security and assurance are not the same axis

- **Protocol security analysis** asks whether an idealized construction meets properties under a threat model.
- **Conformance testing** asks whether an implementation follows protocol formats and state transitions.
- **Implementation verification** asks whether code matches a mathematical/functional specification under tool and hardware assumptions.
- **An audit** reviews a scoped snapshot for defects.
- **Operational security** includes key storage, UI, updates, logging, backups, server configuration, and endpoint compromise.

The corpus includes examples of each, but no repository tops every axis. In particular:

- libcrux's verification badges are scoped by crate and layer.
- mls-rs's RFC conformance statement is not a full third-party audit.
- vodozemac's audit does not replace review of Matrix's composition layers.
- liboqs's breadth is not a uniform production endorsement.
- PQClean's portability and testing goals do not make its archived code a maintained protocol library.
- TFHE-rs's IND-CPA^D parameter discussion does not assert side-channel resistance.

## 9. Most consequential differences at a glance

1. **Pairwise-first vs group-first:** Signal/Olm establish pairwise channels; MLS makes group epochs native.
2. **Sender-key vs continuous group agreement:** Megolm/sender keys favor efficient fan-out and history; TreeKEM favors continuous membership/key evolution.
3. **Integrated vs delegated identity:** Signal and Matrix ship more of their identity model; MLS delegates credential authentication to an AS.
4. **Integrated vs delegated delivery:** Matrix specifies a homeserver ecosystem; MLS defines DS responsibilities without choosing one deployment; libsignal fits Signal's service.
5. **Classical vs hybrid PQ:** the reviewed Matrix path is classical; new libsignal sessions combine PQXDH with SPQR while identity/Sender Key authentication remains classical; MLS PQ support consists of distinct opt-in experiments, with OpenMLS offering selected ML-DSA suites and mls-rs retaining classical signatures.
6. **In-session healing:** Double Ratchet/Olm/MLS can introduce fresh asymmetric entropy; Megolm requires outbound-session rotation for its documented PCS limitation.
7. **History as a feature vs history as policy:** Megolm ratchet export directly encodes selective history access; MLS current-epoch access does not itself distribute application history.
8. **Primitive assurance vs system assurance:** formal proofs, audits, and conformance claims cover different boundaries.

## 10. Bottom line

The common encryption stack is:

```text
hard problem + randomness
  → primitive (DH/KEM/signature/hash/AEAD)
  → authenticated and domain-separated key schedule
  → explicit mutable state
  → per-message/epoch protection
  → identity, delivery, storage, and recovery policy
```

Signal, Matrix, and MLS share that architecture but distribute responsibilities differently. liboqs, PQClean, and libcrux inhabit the primitive/provider layer; SQIsign can strengthen the authentication layer; TFHE-rs replaces the goal with encrypted computation. Treating them as interchangeable “encryption protocols” hides the exact trust and state assumptions that determine real security.
