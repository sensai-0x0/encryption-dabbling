# 04 — Matrix: matrix-spec, vodozemac, and matrix-rust-sdk

**Reviewed repositories/commits:**

- `matrix-spec` — `f7fb1a63ef2e`
- `vodozemac` — `283b4e2158ed` (0.11.2)
- `matrix-rust-sdk` — `829c1809ecaf` (`matrix-sdk-crypto` 0.20.0)

Matrix's E2EE architecture separates cryptographic ratchets from device trust and room policy. Treating all three repositories as one “Olm/Megolm library” hides the exact boundaries on which security depends.

## 1. Responsibility map

| Layer | Owner | Responsibility |
|---|---|---|
| Protocol specification | `matrix-spec` | Event/key formats, algorithm identifiers, verification, room-key distribution, backup, and required client/server behavior |
| Pairwise primitive | `vodozemac` | Olm accounts, 3DH setup, Double Ratchet, pre-key/normal messages, skipped keys |
| Group primitive | `vodozemac` | Megolm outbound/inbound ratchets, AES/HMAC encryption, Ed25519 signatures, session import/export |
| Verification primitive | `vodozemac` | SAS DH/HKDF, emoji/decimal encodings, and MAC operations |
| E2EE state machine | `matrix-rust-sdk` / `matrix-sdk-crypto` | Device JSON/signatures, cross-signing, verification protocols, trust policy, room-key sharing/rotation, backup/gossip |
| Network client | `matrix-rust-sdk` / higher-level `matrix-sdk` | HTTP requests, sync integration, sending outgoing state-machine requests |

`matrix-sdk-crypto` explicitly performs no network I/O: callers push server changes in and pull outgoing requests out ([README](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/README.md#L1-L16)). vodozemac implements ratchets, not homeserver synchronization or trust policy ([README](../research/repos/vodozemac/README.md#L23-L39)).

The resulting encryption pipeline is:

```text
Self-signed device keys + cross-signing / interactive verification
                              │
                              ▼
        Homeserver device-key and signed one-time-key directory
                              │
                              ▼
               Olm pairwise device-to-device sessions
                              │
              authenticated m.room_key distribution
                              ▼
            Megolm outbound session per room sender
                              │
                              ▼
     AES-CBC + HMAC + Ed25519-signed room-event ciphertexts
```

## 2. Olm: pairwise 3DH and Double Ratchet

### Account keys

A vodozemac Olm account holds:

- a permanent Curve25519 DH identity key;
- a permanent Ed25519 signing key used for Matrix/device data;
- one-time Curve25519 keys;
- current/previous fallback keys.

The Ed25519 account key does not enter Olm's 3DH shared secret ([account structure](../research/repos/vodozemac/src/olm/account/mod.rs#L125-L150)).

Matrix publishes self-signed device JSON containing both key types. One-time and fallback keys are published as `signed_curve25519` objects. The SDK signs those objects and verifies the claimed device signature before creating an Olm session ([SDK prekey signing](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/olm/account.rs#L899-L960); [claim verification](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/olm/account.rs#L1052-L1088)).

### Initial Triple DH

Alice uses her identity key `I_A`, fresh ephemeral/base key `E_A`, Bob's identity key `I_B`, and a claimed one-time key `E_B`:

```text
S = ECDH(I_A, E_B)
  || ECDH(E_A, I_B)
  || ECDH(E_A, E_B)

R_0 || C_0,0 = HKDF-SHA-256(
  salt = 0,
  IKM  = S,
  info = "OLM_ROOT",
  length = 64
)
```

Specification: [Olm setup](../research/repos/matrix-spec/content/olm-megolm/olm.md#L30-L48). Implementation: [shared-secret derivation](../research/repos/vodozemac/src/olm/shared_secret.rs#L47-L80).

Non-contributory/all-zero X25519 results are rejected ([Curve25519 check](../research/repos/vodozemac/src/types/curve25519.rs#L46-L56)). The session ID is SHA-256 over initiator identity, base, and recipient one-time public keys ([session ID](../research/repos/vodozemac/src/olm/session_keys.rs#L22-L56)).

### DH root ratchet

A fresh ratchet key and DH output advance the root:

```text
R_i || C_i,0 = HKDF-SHA-256(
  salt = R_i-1,
  IKM  = ECDH(previous/current ratchet keys),
  info = "OLM_RATCHET",
  length = 64
)
```

Source: [root-key implementation](../research/repos/vodozemac/src/olm/session/root_key.rs#L25-L68). Fresh honest DH input can provide classical PCS after a scoped compromise, provided the attacker does not persistently control current state/randomness.

### Symmetric message chain

```text
message_key   = HMAC-SHA-256(chain_key, 0x01)
next_chain_key = HMAC-SHA-256(chain_key, 0x02)
```

Source: [`chain_key.rs`](../research/repos/vodozemac/src/olm/session/chain_key.rs#L25-L58). Consumed old state should be deleted; skipped keys are retained only for delayed/out-of-order messages.

### Message encryption

```text
AES_key || HMAC_key || IV = HKDF-SHA-256(
  salt = 0,
  IKM  = message_key,
  info = "OLM_KEYS",
  length = 80
)
```

The v1 construction uses AES-256-CBC/PKCS#7 and HMAC-SHA-256 truncated to eight bytes over version and payload ([specification](../research/repos/matrix-spec/content/olm-megolm/olm.md#L259-L280)). vodozemac verifies the MAC before CBC decryption ([cipher implementation](../research/repos/vodozemac/src/cipher/mod.rs#L188-L250)).

Pre-key messages carry setup keys and initial ciphertext until a response; normal messages carry ratchet public key, chain index, ciphertext, and MAC. The Matrix algorithm identifier is `m.olm.v1.curve25519-aes-sha2`.

## 3. Olm receive path, one-time keys, and replay limits

A new inbound session is candidate state. The referenced one-time key is deleted only after successful first decryption, preventing an attacker from exhausting keys with invalid pre-key messages ([account receive flow](../research/repos/vodozemac/src/olm/account/mod.rs#L283-L360)).

State commits only after successful authentication/decryption. Skipped keys are removed when consumed; failed authentication does not advance stored state ([receiver chain](../research/repos/vodozemac/src/olm/session/receiver_chain.rs#L186-L253)).

Implementation bounds are:

- up to 2,000 forward messages per receiving-chain gap;
- up to 40 retained skipped message keys per chain;
- up to five receiver chains.

These limits resist memory/CPU exhaustion but make sufficiently delayed/disordered messages undecryptable ([limits](../research/repos/vodozemac/src/olm/session/receiver_chain.rs#L29-L50)).

### Fallback-key trade-off

An honest homeserver should distribute each one-time key only once. Fallback keys support availability after exhaustion but are retained and can permit replay. A device signature proves which device published a key, not that a malicious server honored global single-claim semantics ([Matrix one-time/fallback-key requirements](../research/repos/matrix-spec/content/client-server-api/modules/end_to_end_encryption.md#L199-L227)).

The SDK rotates fallback keys weekly, while vodozemac retains current/previous fallback state. Availability, replay resistance, and FS therefore depend on both layers.

## 4. Identity binding is above the Olm primitive

Olm's specification warns that a session MAC alone does not prevent unknown-key-share attacks; application plaintext must identify sender and recipient ([Olm authentication considerations](../research/repos/matrix-spec/content/olm-megolm/olm.md#L282-L310)).

Matrix supplies that binding in encrypted pre-key plaintext:

- sender and recipient user IDs;
- sender and recipient Ed25519 device keys;
- signed sender device keys.

Receive-side SDK checks require the recipient to be the local user, decrypted sender to match outer sender, recipient key to equal the local device key, and sender device data to be consistent ([outgoing plaintext](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/olm/session.rs#L185-L209); [incoming checks](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/olm/account.rs#L1490-L1556)).

This distinction is essential:

```text
valid Olm session MAC
  ≠ authenticated Matrix user/device
  unless payload binding and device trust checks also pass
```

The formal Matrix analysis in the corpus shows how unsigned-prekey and identity-binding variants change FS/PCS and propagate into Megolm. Matrix's specification/SDK requirements—not a generic standalone Olm session—provide the stronger composition ([Matrix Reloaded digest](../research/protocols/matrix/processed/arxiv-2408.12743-matrix-reloaded.md#L18-L28)).

## 5. Megolm: scalable sender-key group encryption

### Outbound session state

Each room sender creates:

- a 32-bit message index;
- a fresh Ed25519 session signing key pair;
- 1024 random bits split into four 256-bit ratchet parts.

The Megolm session ID is the base64-encoded **session Ed25519 public key**, not the device's long-term Ed25519 key ([group session](../research/repos/vodozemac/src/megolm/group_session.rs#L28-L69)).

### Hierarchical hash ratchet

The four ratchet parts use HMAC-SHA-256 domain bytes `0x00`–`0x03`:

- part 3 advances each message;
- part 3 is reseeded from part 2 every `2^8` messages;
- parts 2–3 are reseeded from part 1 every `2^16`;
- parts 1–3 are reseeded from part 0 every `2^24`.

This permits arbitrary forward seeking with at most 1020 hashes ([ratchet specification](../research/repos/matrix-spec/content/olm-megolm/megolm.md#L35-L90); [implementation](../research/repos/vodozemac/src/megolm/ratchet.rs#L192-L263)).

### Message encryption and authentication

The full 128-byte ratchet state expands through HKDF-SHA-256 with `MEGOLM_KEYS` into AES key, HMAC key, and IV. Messages use:

1. AES-256-CBC/PKCS#7;
2. HMAC-SHA-256 truncated to eight bytes;
3. a 64-byte Ed25519 signature over version, payload, and MAC.

The outbound session encrypts/signs and only then advances ([encrypt path](../research/repos/vodozemac/src/megolm/group_session.rs#L85-L110)). Inbound processing verifies the session signature, finds/advances a ratchet copy, verifies MAC, and decrypts ([decrypt path](../research/repos/vodozemac/src/megolm/inbound_group_session.rs#L321-L384)).

### Session distribution and export

Initial `SessionKey` sharing includes version, current index, ratchet state, session public key, and a self-signature. Exported/ratcheted `ExportedSessionKey` omits that signature ([session-key formats](../research/repos/matrix-spec/content/olm-megolm/megolm.md#L187-L238)).

vodozemac therefore marks exported imports as `signing_key_verified=false`; provenance must come from the secure delivery/forwarding channel ([import semantics](../research/repos/vodozemac/src/megolm/inbound_group_session.rs#L128-L150)).

## 6. What Megolm deliberately trades away

### Partial forward secrecy

An inbound session retains earliest and latest ratchet state. Earliest state derives every later message key. Calling `advance_to` permanently discards earlier decrypt capability; retaining/exporting old state or backups intentionally extends history access ([ratchet retention](../research/repos/vodozemac/src/megolm/inbound_group_session.rs#L273-L335)).

### No in-session PCS

Any compromised ratchet state predicts all subsequent ratchet states. There is no fresh DH/KEM input inside Megolm. Recovery requires a new outbound session distributed over currently authenticated Olm channels ([documented limitation](../research/repos/matrix-spec/content/olm-megolm/megolm.md#L304-L323)).

### Replay and transcript consistency

Megolm ciphertext can be decrypted repeatedly by design. The spec recommends duplicate-index rejection, and vodozemac returns `message_index` to support it. The reviewed `matrix-sdk-crypto` room decryption path returns plaintext/metadata but does not itself perform event-level duplicate rejection; a higher application layer must deduplicate.

The protocol also does not guarantee all recipients receive the same ordered transcript. A sender can fork/selectively deliver messages.

### Authentication scope

The Ed25519 session signature proves possession of the Megolm session signing key. User/device authenticity comes from authenticated initial distribution, device-key binding, and cross-signing/trust policy. Forwarded history carries the forwarder's claim, not an independent proof from the original sender.

## 7. Device trust and cross-signing

### Key hierarchy

Matrix cross-signing defines three Ed25519 keys per user:

- **Master key (MSK):** user identity root; signs user-signing and self-signing keys.
- **User-signing key (USK):** signs another user's master key after verification.
- **Self-signing key (SSK):** signs the user's own devices.

A remote device is cross-signing trusted when a locally verified identity path authorizes the remote master, the master authorizes its self-signing key, and that key signs the device ([specification](../research/repos/matrix-spec/content/client-server-api/modules/end_to_end_encryption.md#L1003-L1045)).

### Pinning and verification are separate

The SDK pins first-seen master keys and detects later pin violations. Interactive verification sets a stronger previously-verified state. Local device states (`Verified`, `BlackListed`, `Ignored`, `Unset`) are also distinct from owner cross-signing trust ([user identity trust](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/identities/user.rs#L620-L655); [device trust](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/identities/device.rs#L824-L865)).

A server can create devices or replace an entire unverified key hierarchy. Signature-chain parsing alone does not establish the initial root of trust.

### SAS verification

SAS verification uses:

1. SHA-256 commitment over ephemeral public key/start content;
2. ephemeral Curve25519 DH;
3. HKDF-SHA-256 key derivation bound to users/devices/transaction;
4. decimal/emoji comparison;
5. HMAC-SHA-256 over verified keys/key IDs;
6. completion events and final trust/signature updates.

vodozemac supplies DH/HKDF/MAC/encoding primitives ([SAS implementation](../research/repos/vodozemac/src/sas.rs#L218-L305)). The SDK owns negotiation, commitments, state transitions, cancellation/done handling, key-change checks, and trust updates ([SAS state](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/verification/sas/inner_sas.rs#L44-L111)).

QR reciprocation is an optional SDK feature, not an inherent property of Olm.

## 8. SDK room-key distribution and rotation

### Sharing

For each room, the SDK tracks outbound session creation time/count, rotation settings, per-device shared/withheld state, and pending to-device requests. Each selected recipient receives an individually Olm-encrypted `m.room_key` containing current Megolm state ([outbound state](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/olm/group_sessions/outbound.rs#L196-L223); [share flow](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/session_manager/group_sessions/mod.rs#L468-L524)).

Encrypted room-event plaintext includes `room_id`, and receivers check it, preventing a homeserver from reassigning ciphertext to another room ([event binding](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/olm/group_sessions/outbound.rs#L577-L597)).

### Recipient strategies

SDK strategies include:

- `AllDevices` — low-level default legacy behavior;
- `ErrorOnVerifiedUserProblem`;
- `IdentityBasedStrategy` — only owner-signed devices;
- `OnlyTrustedDevices` — manually/locally/cross-signing trusted devices.

See [`share_strategy.rs`](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/session_manager/group_sessions/share_strategy.rs#L38-L103). The specification recommends withholding to-device secrets from non-cross-signed devices by default, but that is policy, not a vodozemac invariant; callers must select the stricter strategy.

Withheld notices can explain blacklisted, unverified, or no-Olm outcomes. They do not give the recipient the key and should not be treated as trusted plaintext availability signals without authenticated provenance.

### Rotation

SDK defaults are one week or 100 messages, with configured safety bounds ([rotation defaults](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/olm/group_sessions/outbound.rs#L73-L78)). Rotation occurs on expiry/invalidation, user departure, device deletion/blacklisting, history-visibility change, and algorithm change.

Rotation is Megolm's PCS mitigation: new state must be distributed securely. It cannot revoke old ciphertext or erase ratchets already held by former members.

### Incoming trust

Direct `m.room_key` provenance is stronger than forwarded/imported creator claims. The SDK merges ratchet connectivity and sender trust rather than blindly choosing the lowest index. Configurable `TrustRequirement` controls whether unknown, unsigned, unverified, or legacy senders may decrypt ([decryption trust](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/machine/mod.rs#L2268-L2405)).

Deprecated outer `sender_key` and `device_id` fields remain for compatibility but must not be used as source authentication.

## 9. History sharing, gossip, and backups

### Invited-history bundles

Matrix v1.19 history bundles include only sessions marked shareable. They are attachment-encrypted and sent only to appropriately trusted recipient devices. The recipient must retain/display who supplied the history because authenticity rests on that inviter's statement ([specification](../research/repos/matrix-spec/content/client-server-api/modules/end_to_end_encryption.md#L1550-L1685)).

The attachment primitive is AES-256-CTR with a fresh 256-bit key, random 64-bit IV prefix, zero initial counter, and ciphertext SHA-256; it is distinct from Megolm message encryption ([attachment construction](../research/repos/matrix-spec/content/client-server-api/modules/end_to_end_encryption.md#L348-L377)).

### Room-key requests and secret gossip

Forwarded room keys should match an outstanding request and arrive from a verified device of the same user. The SDK enforces request correlation, verified same-user origin, original entitlement, and appropriate share index ([forwarding policy](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/gossiping/machine.rs#L1100-L1180)). Automatic forwarding is optional and disabled by default.

Secret request/send similarly uses authenticated Olm channels and verified same-user policy. Imported cross-signing secrets must derive public keys matching the published identity before becoming trusted.

### Legacy server-side room-key backup

The legacy `m.megolm_backup.v1.curve25519-aes-sha2` flow is:

1. ephemeral Curve25519 ECDH with backup public key;
2. HKDF-SHA-256 into AES key, MAC key, IV;
3. AES-256-CBC/PKCS#7;
4. eight-byte HMAC-SHA-256 **of the empty string**, not the ciphertext.

The last step is a documented libolm compatibility bug. vodozemac intentionally reproduces it behind the tellingly named `insecure-pk-encryption` feature ([backup primitive](../research/repos/vodozemac/src/pk_encryption.rs#L230-L256)); the SDK warns against new use except compatibility ([backup warning](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/src/backups/mod.rs#L15-L24)).

Therefore the legacy backup ciphertext lacks meaningful ciphertext integrity. Backup `auth_data` must independently be trusted through an MSK/verified-device signature or trusted recovery-key source before upload/activation. Backups also preserve historical ratchets and weaken deletion-based FS by design.

### Secret Storage is different

`m.secret_storage.v1.aes-hmac-sha2` uses HKDF-SHA-256 with the secret name as info, AES-256-CTR with random IV, and full HMAC-SHA-256 over actual ciphertext ([specification](../research/repos/matrix-spec/content/client-server-api/modules/secrets.md#L208-L248)). It should not be confused with the broken legacy backup MAC. Passphrase-based key derivation uses PBKDF2-HMAC-SHA-512.

## 10. Standardized versus experimental behavior

| Feature | Status in this snapshot |
|---|---|
| Olm/Megolm v1 AES-CBC + eight-byte HMAC | Standardized and default |
| Experimental “v2” session config with full 32-byte MAC | vodozemac experimental config plus separate SDK feature; still CBC+HMAC, not an AEAD conversion |
| Cross-signing and SAS verification | Specified; trust decisions still policy |
| QR verification | Specified method; SDK feature optional/off by default |
| Automatic room-key forwarding | Optional SDK feature/off by default |
| Secret push | Experimental/off by default |
| Invited-history bundles | Stable Matrix v1.19 specification |
| Legacy backup hybrid encryption | Specified for compatibility but explicitly flawed |
| E2EE itself | Optional per Matrix room, not universal to all Matrix traffic |

The 2022 vodozemac audit in the corpus found generally sound implementation practices but scoped out Olm/Megolm design and Matrix composition. It documented the 64-bit tags, memory/swap exposure, and skipped-key/FS trade-offs for that older revision ([audit digest](../research/protocols/matrix/processed/matrix-vodozemac-audit-least-authority.md#L18-L35)). It is not a current blanket assurance statement for this commit or the SDK.

## 11. Security properties and assumptions

| Property | Olm | Megolm / SDK composition |
|---|---|---|
| Confidentiality | 3DH + evolving root/chain keys + AES/HMAC | Shared sender ratchet + AES/HMAC; recipients depend on secure distribution |
| Source authentication | Session MAC plus encrypted identity payload and signed device/cross-signing checks | Session Ed25519 signature plus distribution provenance and SDK trust |
| Forward secrecy | Good after deletion, bounded by skipped-key retention | Partial; earliest ratchet/export/backups deliberately preserve history |
| PCS | Fresh honest DH ratchet progress can heal | None inside a session; SDK rotation required |
| Replay resistance | Ratchet state plus SDK replay hash tracking | Repeated decryption by design; higher-layer event deduplication needed |
| Transcript consistency | Pairwise only | Not supplied |
| Metadata privacy | Outer device/sender/transport metadata remains | Room/sender/session/timing/membership metadata remains |
| Availability | Bounded state and unwedging help; server can still drop/exhaust/reorder | Withheld notices/rotation help; server can drop keys/events and cause UTD |

Core assumptions are:

1. Users verify/pin the correct identity roots and apply suitable device-sharing/decryption policy.
2. Signed prekey/device JSON and encrypted identity payloads are checked before state acceptance.
3. Clients generate honest randomness and protect persistent Olm/Megolm/cross-signing secrets.
4. Old state deletion is real; backup/rollback/export behavior is included in the threat model.
5. Olm channels distributing Megolm state are currently authentic and confidential.
6. Session rotation follows membership/history changes.
7. Higher layers deduplicate room events and enforce room authorization.
8. Homeservers may be malicious for substitution, replay, metadata observation, and availability even when they cannot decrypt correctly protected content.

## 12. What distinguishes Matrix in this corpus

- A specified federated client/server ecosystem rather than only a cryptographic session library.
- Clear separation between pairwise Olm and sender-keyed Megolm.
- Rich SDK-owned device identity, cross-signing, verification, room-key sharing, history, gossip, and backup behavior.
- Efficient random-access/history-sharing group ratchet with explicitly weaker PCS and transcript consistency than continuous group key agreement.
- Security outcomes strongly affected by recipient strategy, trust requirement, backup choice, and retention policy—not just by primitive correctness.
- Classical Curve25519/Ed25519/AES/HMAC baseline; no PQ Olm/Megolm path identified in these checkouts.

## 13. Sources

- [Matrix Olm specification](../research/repos/matrix-spec/content/olm-megolm/olm.md)
- [Matrix Megolm specification](../research/repos/matrix-spec/content/olm-megolm/megolm.md)
- [Matrix E2EE module](../research/repos/matrix-spec/content/client-server-api/modules/end_to_end_encryption.md)
- [vodozemac Olm account/session implementation](../research/repos/vodozemac/src/olm/account/mod.rs)
- [vodozemac Megolm implementation](../research/repos/vodozemac/src/megolm/group_session.rs)
- [matrix-sdk-crypto architecture](../research/repos/matrix-rust-sdk/crates/matrix-sdk-crypto/README.md)
- [Matrix Reloaded formal-analysis digest](../research/protocols/matrix/processed/arxiv-2408.12743-matrix-reloaded.md)
- [vodozemac audit digest](../research/protocols/matrix/processed/matrix-vodozemac-audit-least-authority.md)
