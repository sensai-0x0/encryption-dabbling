# 03 — Signal / libsignal

**Repository:** `research/repos/libsignal`
**Reviewed commit:** `68ba4f58a6c4`
**Role:** platform-independent Rust implementation of Signal protocol components, exposed to official clients through Java, Swift, and TypeScript bindings.

The repository overview identifies `libsignal-protocol` as the Signal/Double Ratchet implementation and `signal-crypto` as a primitive layer ([README](../research/repos/libsignal/README.md#L1-L25)). This review follows the executable protocol paths rather than treating that high-level description as proof that every historical protocol remains enabled.

## 1. What this revision actually implements

| Component | Status at the reviewed commit | Primary source |
|---|---|---|
| PQXDH | Required for new incoming sessions | `rust/protocol/src/pqxdh.rs`, `session.rs` |
| X3DH | Historical/migration context; new incoming X3DH sessions rejected | `rust/protocol/src/session.rs:136–143` |
| Double Ratchet | X25519 root ratchet + HMAC-SHA256 message chains | `rust/protocol/src/double_ratchet.rs`, `ratchet/keys.rs` |
| SPQR / Triple Ratchet | Integrated and initialized at V1 for new PQXDH sessions | `rust/protocol/src/ratchet.rs`, `triple_ratchet.rs` |
| ML-KEM Braid | Implemented in pinned external `spqr` crate, not vendored here | `Cargo.toml`, `Cargo.lock` |
| Tahini | Current per-device active/archive session policy | `rust/protocol/src/tahini.rs`, `session_management.rs` |
| Sesame | Legacy specification/model context, not the current promotion policy | `rust/protocol/models/tahini/` |
| Sender Keys | Classical per-sender HMAC chain + XEdDSA message signatures | `rust/protocol/src/group_cipher.rs`, `sender_keys.rs` |
| Sealed Sender | Outer sender-certificate/content protection, separate from inner session FS/PCS | `rust/protocol/src/sealed_sender.rs` |

The current one-to-one pipeline is:

```text
Signed EC + KEM prekey bundle
              │
              ▼
            PQXDH
     root key │ chain key │ SPQR auth key
              ▼
      Double Ratchet + SPQR V1
              │ hybrid HKDF message-key derivation
              ▼
 AES-256-CBC/PKCS#7 + HMAC-SHA256 (8-byte tag)
              │
              ▼
 Tahini per-device active/archive session policy
```

## 2. PQXDH: asynchronous hybrid key establishment

### Bundle and trust inputs

A current prekey bundle contains registration/device identifiers, an X25519 identity key, a signed EC prekey, a signed KEM prekey, and optionally a one-time EC prekey. The implementation verifies both signed prekeys against the bundle identity key before session initiation ([bundle validation](../research/repos/libsignal/rust/protocol/src/session.rs#L230-L253); [bundle fields](../research/repos/libsignal/rust/protocol/src/state/bundle.rs#L124-L175)).

This authenticates prekeys **to the supplied identity key**. The separate identity-store/trust decision determines whether that key is accepted for the intended user/device.

### Initiator computation

Alice generates fresh ephemeral key `EK_A`, encapsulates to Bob's KEM prekey, and computes:

```text
DH1 = DH(IK_A, SPK_B)
DH2 = DH(EK_A, IK_B)
DH3 = DH(EK_A, SPK_B)
DH4 = DH(EK_A, OPK_B)        // only when OPK_B is present
SS  = KEM.Encapsulate(KEM_PREKEY_B)

secret_input = 0xFF × 32 || DH1 || DH2 || DH3 || [DH4] || SS
```

The initiator path is in [`pqxdh.rs`](../research/repos/libsignal/rust/protocol/src/pqxdh.rs#L194-L235); the recipient reconstructs the same input at [lines 326–375](../research/repos/libsignal/rust/protocol/src/pqxdh.rs#L326-L375).

The recipient validates the initiator's base key before DH, and the X25519 wrapper rejects an all-zero DH result. These checks are protocol security requirements, not optional encoding polish.

### KDF outputs

HKDF-SHA256 expands the secret input into three 32-byte values:

1. initial Double Ratchet root key;
2. initial Double Ratchet chain key;
3. initial SPQR authentication/key material.

The reviewed info string is `WhisperText_X25519_SHA-256_CRYSTALS-KYBER-1024` ([KDF source](../research/repos/libsignal/rust/protocol/src/pqxdh.rs#L70-L90)). The initiator also performs a fresh X25519 sending-ratchet step against Bob's signed prekey; Bob initially uses that signed prekey as sending-ratchet state ([ratchet initialization](../research/repos/libsignal/rust/protocol/src/ratchet.rs#L40-L107)).

### Exact KEM boundary

The handshake is generic over its serializable KEM public-key type:

- `Kyber1024` (`0x08`) is always present;
- `MLKEM1024` (`0x0A`) is behind `mlkem1024`;
- `Kyber768` (`0x07`) is behind `kyber768`.

See [`kem.rs`](../research/repos/libsignal/rust/protocol/src/kem.rs#L199-L249) and [feature declarations](../research/repos/libsignal/rust/protocol/Cargo.toml#L51-L56). Therefore, the source's conceptual “ML-KEM” comments should not be simplified into “the default prekey is standardized ML-KEM-1024”; the actual supplied key type and feature configuration decide.

### One-time versus last-resort state

The optional EC one-time prekey determines whether `DH4` contributes. The KEM store interface does not itself distinguish one-time from last-resort KEM keys, and the provided in-memory store does not delete a KEM key on use ([store API](../research/repos/libsignal/rust/protocol/src/storage/traits.rs#L137-L162); [in-memory behavior](../research/repos/libsignal/rust/protocol/src/storage/inmem.rs#L196-L204)).

Consequently, initial PQ forward secrecy depends on the embedding client's KEM prekey lifecycle. A KEM ciphertext and an HKDF label do not guarantee one-time deletion.

### X3DH status and shared limitations

The older X3DH construction uses `DH1…DH4` without the KEM secret; its specification and deniability/prekey analysis remain useful background ([X3DH digest](../research/protocols/signal/processed/signal-x3dh.md)). In this revision, however, version-3 incoming prekey sessions are rejected with `X3DH no longer supported` ([receive gate](../research/repos/libsignal/rust/protocol/src/session.rs#L136-L143)).

PQXDH's specification explicitly retains classical identity authentication. Hybrid initial confidentiality does not imply post-quantum peer authentication. Prekey exhaustion/reuse, replay without one-time keys, malicious identity substitution, and compromised client randomness remain separate concerns ([PQXDH limitations](../research/protocols/signal/processed/signal-pqxdh.md#L18-L28)).

## 3. Double Ratchet: classical continuous key evolution

### Symmetric chain

Each chain step uses HMAC-SHA256 domain separation:

```text
message_seed   = HMAC-SHA256(chain_key, 0x01)
next_chain_key = HMAC-SHA256(chain_key, 0x02)
```

Source: [`ratchet/keys.rs`](../research/repos/libsignal/rust/protocol/src/ratchet/keys.rs#L141-L182).

Old chain state should be deleted. Skipped message seeds are cached for out-of-order messages and removed when consumed. Limits include 25,000 forward jumps, 2,000 skipped keys, five receiver chains, and three archived sessions ([constants](../research/repos/libsignal/rust/protocol/src/consts.rs#L8-L12)).

### DH root ratchet

A new remote X25519 ratchet key triggers two derivations:

1. old root + DH(current local sender, new remote key) → new root and receiver chain;
2. that root + DH(new local ephemeral, new remote key) → final root and sender chain.

See [`double_ratchet.rs`](../research/repos/libsignal/rust/protocol/src/double_ratchet.rs#L271-L319). Root derivation uses HKDF-SHA256 with the old root as salt and `WhisperRatchet` as info ([root KDF](../research/repos/libsignal/rust/protocol/src/ratchet/keys.rs#L199-L218)).

The one-way chains protect earlier message keys after old-state deletion; fresh honest DH input supplies classical post-compromise recovery under subsequent authenticated protocol progress. Retained skipped keys and archived sessions remain independently sensitive.

## 4. SPQR V1 and Triple Ratchet

### Integration, not just a specification reference

Every newly initialized PQXDH session initializes SPQR V1 with initiator direction `A2B`, recipient direction `B2A`, and the PQXDH-derived third secret as authentication material ([SPQR setup](../research/repos/libsignal/rust/protocol/src/ratchet.rs#L40-L107) and [recipient setup](../research/repos/libsignal/rust/protocol/src/ratchet.rs#L114-L169)). Legacy records can still represent empty SPQR state, but new sessions request V1.

Every encrypt/decrypt path invokes the SPQR state machine:

- `spqr::send` produces a message key and an SPQR payload carried in `SignalMessage`;
- `spqr::recv` processes the payload and produces the corresponding key;
- the Double Ratchet message seed and SPQR key are combined.

Sources: [encrypt integration](../research/repos/libsignal/rust/protocol/src/triple_ratchet.rs#L85-L103), [decrypt integration](../research/repos/libsignal/rust/protocol/src/triple_ratchet.rs#L214-L252), and [wire field](../research/repos/libsignal/rust/protocol/src/proto/wire.proto#L10-L17).

### External Braid dependency

The Braid implementation is in pinned `spqr v1.7.0`, commit `3a69df8f01179fce970693f072b710a8ab8dc6c2`, not in libsignal itself ([dependency](../research/repos/libsignal/Cargo.toml#L109-L111)). Its V1 protocol uses incremental ML-KEM-768, erasure-coded chunks, HKDF-SHA256 epoch/chain derivation, and HMAC-SHA256 authentication. Those properties belong to the pinned dependency and should not be misattributed to vendored libsignal code.

Conceptually, Braid streams an ML-KEM encapsulation key and ciphertext components across messages, yielding fresh epoch shared secrets. Erasure coding makes large PQ objects transportable, while the sparse schedule avoids a full KEM exchange for every DH ratchet step. The [ML-KEM Braid digest](../research/protocols/signal/processed/signal-mlkem-braid.md#L18-L28) details that protocol.

### Hybrid message-key derivation

The final message material is:

```text
HKDF-SHA256(
  salt = SPQR message key, when present,
  IKM  = Double Ratchet message seed,
  info = "WhisperMessageKeys"
) → AES-256 key || HMAC-SHA256 key || 16-byte IV
```

Source: [`ratchet/keys.rs`](../research/repos/libsignal/rust/protocol/src/ratchet/keys.rs#L28-L43) and [lines 99–118](../research/repos/libsignal/rust/protocol/src/ratchet/keys.rs#L99-L118). With SPQR active, both ratchets must be defeated to derive the final message material under the composition's assumptions.

PQ healing is not instantaneous: Braid requires message exchange, can be stalled by delivery loss, and has a vulnerable message window that depends on participant behavior. It also does not replace classical identity signatures with PQ authentication.

## 5. Exact one-to-one message protection

The reviewed path uses:

- AES-256-CBC with PKCS#7 padding;
- HMAC-SHA256 truncated to eight bytes;
- MAC input covering serialized sender/receiver identity keys and the versioned message protobuf, including ratchet key, counters, ciphertext, SPQR payload, and optional addresses.

Sources: [CBC call](../research/repos/libsignal/rust/protocol/src/triple_ratchet.rs#L103-L113), [MAC construction](../research/repos/libsignal/rust/protocol/src/protocol.rs#L75-L127), and [verification](../research/repos/libsignal/rust/protocol/src/protocol.rs#L214-L235).

This is encrypt-then-MAC, not a named AEAD mode. Optional ServiceId/device address bytes are checked when present but can be absent for backward compatibility ([address handling](../research/repos/libsignal/rust/protocol/src/protocol.rs#L175-L212)).

Decryption uses candidate state and commits only after SPQR processing, MAC verification, and CBC decryption all succeed ([failure atomicity](../research/repos/libsignal/rust/protocol/src/triple_ratchet.rs#L194-L210) and [state commit](../research/repos/libsignal/rust/protocol/src/triple_ratchet.rs#L254-L293)). That ordering prevents unauthenticated messages from becoming accepted session state.

## 6. Tahini: current multi-session policy

A `ProtocolAddress` identifies a user/device pair; session stores are per device, while fan-out to all devices belongs to the application. A `SessionRecord` holds at most one active session, up to three archives, and Tahini direction/deadlock state ([record structure](../research/repos/libsignal/rust/protocol/src/state/session.rs#L638-L679)).

### Active/archive rules

- A newly accepted session becomes active according to identity and simultaneous-initiation rules.
- Archives can decrypt delayed messages but are never promoted back to active ([archive behavior](../research/repos/libsignal/rust/protocol/src/session_management.rs#L610-L620)).
- For crossing initiations with matching identities, the lexicographically higher initiator base-key/session ID wins; an identity mismatch makes the incoming session active ([Tahini tie-break](../research/repos/libsignal/rust/protocol/src/tahini.rs#L186-L230)).
- More than five send/receive direction changes on an inactive session trigger deadlock recovery by archiving the active session ([deadlock policy](../research/repos/libsignal/rust/protocol/src/tahini.rs#L47-L51)).
- A locally initiated, unacknowledged session older than 30 days cannot be used for sending; obtaining a fresh bundle is the caller's responsibility.

### Why this matters cryptographically

Allowing an old archived session to become active again can reopen compromised conversation state. Tahini's “archive never promoted” policy is therefore part of conversation-level PCS, not merely memory management.

The included Tamarin models explicitly abstract parts of the asynchronous exchange/ratchets and exclude long-term identity compromise from the Tahini PCS claim ([model scope](../research/repos/libsignal/rust/protocol/models/tahini/README.md#L27-L55)). They are not machine-checked proofs of the Rust implementation.

The older [Sesame specification](../research/protocols/signal/processed/signal-sesame.md) remains useful for understanding multi-device fan-out, stale sessions, retry/expiration, and malicious-server device-list behavior, but its session-promotion policy should not be presented as current Tahini behavior.

## 7. Prekey receive, identity, and persistence boundaries

A new prekey session is built as an uncommitted candidate. The implementation does not install it or consume prekeys before the inner message authenticates/decrypts ([candidate flow](../research/repos/libsignal/rust/protocol/src/session_management.rs#L281-L299)). After success it stores session/identity state, applies a KEM-prekey replay gate, and removes the one-time EC prekey ([commit flow](../research/repos/libsignal/rust/protocol/src/session_management.rs#L465-L516)).

Identity stores commonly implement TOFU by default, but direction-specific trust callbacks allow clients to require approval after identity changes ([store contract](../research/repos/libsignal/rust/protocol/src/storage/traits.rs#L43-L49)). Fingerprints support comparison of stable identifiers and identity keys ([fingerprint source](../research/repos/libsignal/rust/protocol/src/fingerprint.rs#L156-L215)).

Serialized session state contains root/chain/skipped keys and private ratchet material. Secure encrypted at-rest storage, rollback resistance, zeroization, and transactions across identity/session/prekey stores remain client responsibilities. The protocol crate supplies no transport and assumes the application/server supplies bundles and routes ciphertexts.

## 8. Sender Keys: group encryption

### Distribution

A new distribution contains a caller-supplied distribution UUID, random 31-bit chain ID, random 32-byte chain seed, fresh X25519 signing key pair, and iteration zero ([creation](../research/repos/libsignal/rust/protocol/src/group_cipher.rs#L228-L263)). The distributed record carries current chain seed, iteration, chain ID, UUID, and public signing key.

The distribution message has no independent signature/MAC in `process_sender_key_distribution_message`; the function accepts the supplied sender address and stores state ([processing](../research/repos/libsignal/rust/protocol/src/group_cipher.rs#L196-L225)). Authenticity/confidentiality therefore depend on the outer authenticated pairwise Signal channel and correct membership policy.

### Ratchet and message format

```text
message_seed   = HMAC-SHA256(chain_key, 0x01)
next_chain_key = HMAC-SHA256(chain_key, 0x02)
HKDF-SHA256(message_seed, info="WhisperGroup")
  → 16-byte IV || 32-byte AES key
```

Messages use AES-256-CBC/PKCS#7 and a 64-byte XEdDSA signature over the versioned message protobuf ([group cipher](../research/repos/libsignal/rust/protocol/src/group_cipher.rs#L41-L66); [chain derivation](../research/repos/libsignal/rust/protocol/src/sender_keys.rs#L25-L45)).

Receivers verify the signature before advancing chain state, cache skipped seeds, cap forward jumps, and retain up to five sender-key states ([receive path](../research/repos/libsignal/rust/protocol/src/group_cipher.rs#L75-L122)).

### Security boundary

- Earlier keys can be protected by one-way advance and deletion.
- Current chain compromise reveals future chain keys until external rekey.
- There is no internal DH or ML-KEM healing.
- The per-sender XEdDSA key is classical and is not the long-term identity key on every message.
- Membership changes and rotation are caller-driven; reusing a distribution UUID reuses state.
- Any PQ property of distribution comes from the outer pairwise session, not from Sender Keys themselves.

## 9. Sealed Sender is an outer wrapper

Sealed Sender wraps an already encrypted inner Signal message with sender certificate, content hint, message type, and optional group context. It does not replace PQXDH/Triple Ratchet/Sender Keys ([content structure](../research/repos/libsignal/rust/protocol/src/sealed_sender.rs#L506-L614)).

- V1 uses X25519/HKDF, AES-256-CTR, and truncated HMAC.
- V2 derives one-use content material and uses AES-256-GCM-SIV for shared content, with per-recipient masking/authentication ([V2 source](../research/repos/libsignal/rust/protocol/src/sealed_sender.rs#L1031-L1155)).
- Server/sender certificates use classical XEdDSA and require trusted-root, server-signature, revocation, and expiry checks ([certificate validation](../research/repos/libsignal/rust/protocol/src/sealed_sender.rs#L130-L169)).

This adds a server-issued certificate trust assumption and reduces sender-content exposure to routing infrastructure. It does not hide recipient routing from that infrastructure, and its classical outer wrapping does not inherit the inner session's ongoing FS/PCS automatically.

## 10. Security properties by layer

| Layer | FS mechanism | PCS mechanism | Main limit |
|---|---|---|---|
| PQXDH | Fresh EC ephemeral, optional EC OPK, KEM encapsulation/prekey lifecycle | Not an ongoing recovery protocol | KEM may be last-resort/reused; deletion delegated; classical identity authentication |
| Double Ratchet | One-way chains + X25519 root steps | Fresh honest peer DH progress | Skipped/archive state remains; persistent endpoint/RNG/identity compromise defeats healing |
| SPQR V1 | PQ epoch/chain progress | Fresh ML-KEM Braid epochs | External dependency; requires exchange/progress; no PQ identity signature |
| Triple Ratchet | HKDF-combined DR + SPQR material | Combined classical/PQ recovery paths | Legacy V0 sessions and full persistent compromise are outside the strongest claim |
| Tahini | Not a key ratchet | Prevents archived sessions becoming active; forces recovery from loops | Abstract model is not implementation proof; archives retain old capability |
| Sender Keys | One-way HMAC chain | None internally | Current-state compromise lasts until caller-driven rotation |
| Sealed Sender | Fresh outer ephemeral/one-use wrapping | None as a session protocol | Classical certificates/wrapping; inner protocol must supply FS/PCS |

## 11. What distinguishes Signal in this corpus

- Pairwise-first asynchronous composition with mandatory PQXDH + SPQR V1 for new sessions at this revision.
- Continuous hybrid message-key derivation, while identity and Sender Key authentication remain classical.
- Conversation-level active/archive policy (Tahini) treated as part of recovery rather than only session storage.
- Group scalability through Sender Keys, whose PCS depends on external rotation and whose distribution inherits pairwise security.
- Separate outer metadata/sender-certificate protection through Sealed Sender, with its own server trust assumptions.
- Strong dependence on client prekey deletion, secure persistent state, identity verification, and honest subsequent message flow.

## 12. Sources

- [libsignal overview](../research/repos/libsignal/README.md#L1-L25)
- [PQXDH implementation](../research/repos/libsignal/rust/protocol/src/pqxdh.rs)
- [Double/Triple Ratchet implementation](../research/repos/libsignal/rust/protocol/src/triple_ratchet.rs)
- [Tahini implementation](../research/repos/libsignal/rust/protocol/src/tahini.rs)
- [Sender Keys implementation](../research/repos/libsignal/rust/protocol/src/group_cipher.rs)
- [PQXDH specification digest](../research/protocols/signal/processed/signal-pqxdh.md)
- [Double Ratchet specification digest](../research/protocols/signal/processed/signal-double-ratchet.md)
- [ML-KEM Braid specification digest](../research/protocols/signal/processed/signal-mlkem-braid.md)
- [Sesame specification digest](../research/protocols/signal/processed/signal-sesame.md)
- [XEdDSA specification digest](../research/protocols/signal/processed/signal-xeddsa.md)
