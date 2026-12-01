# 01 — Base-level protocol anatomy

This file builds a secure-messaging protocol from the bottom up. The stages describe the shared architecture of Signal, Matrix, and MLS. Later sections explain where TFHE and SQIsign fit, because they solve different problems and do not implement this whole lifecycle.

## 0. Start with the security contract, not an algorithm

Before selecting cryptography, define:

- **Assets:** message plaintext, identity keys, session state, group membership, backups, metadata, and availability.
- **Adversary:** a network observer, malicious delivery server, malicious group member, compromised identity service, thief with an old device, or actively compromised current device.
- **Desired properties:** confidentiality, integrity, source authentication, forward secrecy (FS), post-compromise security (PCS), deniability, transcript consistency, replay resistance, and metadata protection.
- **Compromise window:** old messages only, messages after recovery, an entire epoch, or everything protected by a long-lived identity key.

No repository provides every property against every adversary. In particular, an endpoint that is currently controlled by an attacker can read plaintext and send as its owner; cryptography cannot make that endpoint honest.

## 1. Split the system into trust domains

A useful minimal model has five domains:

1. **Client endpoints** generate and hold secret keys, encrypt, decrypt, and enforce local policy.
2. **An identity/authentication service** maps human or application identities to credentials or public keys.
3. **A delivery service** stores and forwards handshake and ciphertext messages.
4. **Untrusted storage/network infrastructure** may retain ciphertext indefinitely.
5. **Other participants** may be honest, compromised, or malicious.

The protocol should state which domain can violate which property. End-to-end encryption normally aims to keep plaintext confidential from domains 2–4, but identity authentication may still depend on domain 2. Delivery can usually be denied by any service on the path.

| Stack | Identity/trust layer | Delivery layer |
|---|---|---|
| Signal | Signal identity keys and client verification/safety-number policy; server-distributed prekeys | Signal service and recipient devices |
| Matrix | Device keys, cross-signing, interactive verification, homeserver key APIs | One or more Matrix homeservers |
| MLS | Application-selected Authentication Service and credential type | Application-selected Delivery Service |
| Primitive/FHE/signature libraries | Not defined | Not defined |

## 2. Establish identities and long-term credentials

A human name is not a cryptographic identity. Each participant needs a key or credential that the rest of the protocol can recognize.

Typical key classes are:

- **Identity/signing key:** relatively long-lived; authenticates the participant or device.
- **Initial key-agreement key:** establishes the first shared secret.
- **Prekey/KeyPackage:** pre-published material that permits asynchronous addition or session creation.
- **Ratchet key:** shorter-lived key-agreement state replaced during a session.
- **Symmetric chain/epoch state:** derives current encryption keys.

The base rule is to keep **authentication identity**, **key establishment**, and **application identity** bound together. Possessing a valid public key is insufficient unless the recipient knows whose key it is.

Differences begin immediately:

- Signal uses identity keys plus signed and one-time prekey material.
- Matrix identifies devices, then uses cross-signing and verification to decide which devices are trusted.
- MLS puts a credential and signature key in a `LeafNode`/`KeyPackage`; the application chooses how credentials are validated.
- A bare KEM or signature library returns keys and bytes but has no concept of a user, device, room, or trust decision.

## 3. Make asynchronous initiation possible

A recipient may be offline, so the initiator cannot always perform a live exchange. The common solution is pre-publication:

1. Bob generates initial key material.
2. Bob authenticates the publishable package where required.
3. Bob uploads packages to a directory.
4. Alice retrieves one, validates it, and uses it to construct the first message.
5. Bob consumes the private material according to the protocol's one-time or fallback-key rules.

The shared assumption is that the initiator receives the **intended recipient's authentic package**, not an attacker-selected substitute. The server need not know the resulting session secret, but a malicious directory can attempt key substitution if authentication is weak.

Signal calls these prekeys, Matrix uploads device one-time keys, and MLS publishes `KeyPackage`s. A standalone KEM API supplies `keygen`, `encapsulate`, and `decapsulate`, but package expiry, one-time consumption, directory semantics, and identity binding belong to the protocol.

## 4. Generate fresh, unpredictable values

Fresh randomness contributes ephemeral keys, KEM encapsulation randomness, symmetric session seeds, nonces where applicable, and challenges.

At a base level:

```text
(secret seed, public material) = KeyGen(secure randomness)
```

Required assumptions are that the random source is unpredictable, independent where required, and not under attacker control. Repeating a value can destroy one-time-key semantics, nonce uniqueness, signature security, or forward secrecy depending on the primitive.

This is universal across the corpus. TFHE additionally samples cryptographic noise; SQIsign and PQ signature implementations require secure signing randomness or deterministic derivation exactly as their schemes specify.

## 5. Establish shared secret input

The initiator combines its secret material with the recipient's public material. Two common mechanisms are:

### Diffie–Hellman-style agreement

```text
shared_dh = DH(my_private_key, their_public_key)
```

Both sides can derive the same value from complementary private/public inputs. Security relies on the relevant curve/group problem and correct validation.

### Key encapsulation

```text
(ciphertext, shared_secret) = Encaps(their_kem_public_key)
shared_secret = Decaps(my_kem_private_key, ciphertext)
```

A KEM establishes a random shared value; it does not by itself identify the encapsulator or authenticate the public key's owner.

Hybrid protocols combine classical and PQ outputs so that the combiner remains secure under its stated composition assumptions. Signal's PQXDH combines several DH results with a KEM secret; MLS cipher suites select the HPKE/KEM construction; Matrix's reviewed Olm/Megolm path is classical.

## 6. Authenticate and bind the transcript

Key agreement alone can be vulnerable to an active man in the middle. The protocol must bind some combination of:

- both identities or credentials;
- identity, signed-prekey, one-time-prekey, and ephemeral public keys;
- KEM public keys and ciphertexts;
- protocol version and cipher suite;
- group identifier, membership, and epoch;
- associated application context.

Authentication may come from signatures, a MAC keyed by an already authenticated secret, a credential validated by an external service, or interactive fingerprint/SAS verification.

**A critical shared rule:** validate before accepting state transitions. Invalid signatures, malformed keys, wrong group context, or failed AEAD authentication must not silently become trusted state.

Signal and Olm use key-agreement transcripts and identity conventions; MLS explicitly signs protocol objects and delegates credential validation to its Authentication Service. Matrix's SDK adds device-trust policy above the Olm primitive layer.

## 7. Turn secret input into independent keys

Raw DH/KEM output should pass through a key derivation function (KDF):

```text
key_material = KDF(
    secret_input,
    contextual_transcript_or_salt,
    protocol_and_purpose_labels
)
```

A key schedule uses **extraction** to produce uniform keying material and **expansion/domain separation** to produce independent keys for different roles and directions.

Typical independent outputs include root/init keys, sending and receiving chain keys, message keys, header keys, exporter keys, and authentication keys. Reusing one raw shared secret directly for every purpose would destroy protocol separation and can create cross-protocol attacks.

The common design across Signal, Matrix, and MLS is a hash/HMAC/HKDF-based key schedule. Their schedules differ in inputs and state topology; they are not interchangeable encodings.

## 8. Create state that evolves

A long-lived conversation should not encrypt everything with one static symmetric key. Three patterns appear in this corpus:

### Symmetric hash ratchet

```text
next_chain_key, message_key = KDF_chain(current_chain_key)
```

Old chain state should be deleted. Later state does not reveal earlier message keys if the one-way KDF and deletion assumptions hold. This supplies FS within a chain, but stolen current state lets an attacker advance it.

### Asymmetric ratchet / continuous key agreement

Fresh DH or KEM output is mixed into a root schedule. New uncompromised entropy can restore secrecy after an older compromise, providing PCS under protocol-specific conditions.

- Signal advances a DH ratchet and, for new sessions in the reviewed libsignal revision, combines it with SPQR sparse PQ continuous agreement; legacy sessions may lack SPQR.
- Olm uses Curve25519 ratchet steps.
- MLS mixes a commit secret and other inputs into a new group epoch.

### Sender-key ratchet

One sender distributes current ratchet state to recipients, then derives a sequence of message keys. This avoids performing an asymmetric operation with every recipient for every message. Megolm uses this model. It is efficient and supports history sharing, but its long-lived shared ratchet does not provide the same in-session PCS as a continuously re-authenticated asymmetric ratchet.

## 9. Protect each application message

Most messaging stacks converge on authenticated encryption with associated data (AEAD), or an encrypt-then-MAC construction with equivalent intended goals:

```text
ciphertext = Encrypt(message_key, nonce_or_iv, plaintext, associated_data)
plaintext  = Decrypt(message_key, nonce_or_iv, ciphertext, associated_data)
```

The requirements are:

1. **Unique key/nonce behavior** as demanded by the cipher.
2. **Integrity before plaintext release.** Authentication failure yields no accepted plaintext.
3. **Context in associated data or an equivalent authenticated encoding.** This can include identities, protocol version, session/group ID, and message type.
4. **One message key per intended use.** Ratchet advancement and skipped-key storage must agree on message indices.

The primitive differs: the reviewed Signal/Olm/Megolm protocol encodings use AES-CBC plus HMAC in important paths, while MLS cipher suites use AEAD algorithms such as AES-GCM or ChaCha20-Poly1305. Do not infer security merely from “AES”; key schedule, authentication coverage, nonce rules, and state handling are equally important.

## 10. Encode and transport without trusting the transport

A serialized message normally carries public routing/protocol fields plus protected content. Examples include a ratchet public key and message number, a Megolm session ID and index, or an MLS group/epoch and content type.

The delivery service may reorder, replay, drop, duplicate, delay, or partition messages. E2EE protects selected contents; it does not automatically hide sender/recipient relationships, timing, sizes, IP addresses, room membership, or all protocol headers.

Transport independence therefore means “the application can carry these messages over different transports,” not “the transport cannot affect security or availability.” Ordering of MLS commits and prevention of some replay/desynchronization behavior still require delivery/application rules.

## 11. Receive in a fail-closed order

A robust receiver conceptually performs:

1. Parse with bounded sizes and strict types.
2. Resolve the candidate session/group without trusting unauthenticated fields alone.
3. Check protocol version, cipher suite, sender authorization, and credential policy.
4. Verify signatures/MACs as required.
5. Authenticate ciphertext and associated context.
6. Only then release plaintext and commit the corresponding state update.
7. Persist state atomically enough to prevent rollback or reuse after restart.

The order matters because unauthenticated fields can otherwise select attacker-chosen state or trigger resource exhaustion before authentication.

## 12. Handle loss, reordering, replay, and rollback

Asynchronous messaging needs a deliberate state policy:

- Derive and temporarily retain skipped message keys for out-of-order delivery.
- Bound skipped-key storage to limit memory denial of service and later key exposure.
- Track replay identifiers or indices where the underlying ratchet permits repeated decryption.
- Reject or reconcile old epochs and conflicting commits.
- Protect stored state against rollback; otherwise deleted keys and consumed one-time packages can reappear.

Megolm explicitly permits ratchet-state sharing and repeated decryption, placing replay handling at the application layer. Double Ratchet-style sessions retain skipped keys for immediate out-of-order decryption. MLS uses epochs and per-sender generations, with application/delivery coordination for group-state consistency.

## 13. Change membership and recover from compromise

### Removal

Removing a participant must make future keys unavailable to that participant. In MLS, a commit updates group keying material. In a sender-key system, rotating only some state may be insufficient if the removed member retains material that can predict future keys; the session/rotation policy matters.

### Addition

Adding a participant requires deciding history access. Possession of a current symmetric ratchet can intentionally grant history from a chosen point, as in Megolm, while MLS Welcome processing establishes the new member at a group epoch with separate application history policy.

### Compromise recovery

Recovery needs fresh secret input that the attacker does not control, authenticated so the attacker cannot substitute it. Deleting an old key alone does not heal a compromised session. The precise PCS guarantee depends on message flow, honest randomness, endpoint integrity, membership updates, and which state was compromised.

## 14. Define deletion, backup, and multi-device behavior

Security properties end at retained copies:

- Deleted chain state supports FS only if storage really becomes unavailable to the adversary.
- Skipped keys, exported session state, logs, crash dumps, and backups extend the compromise window.
- Multi-device support creates additional endpoints and enrollment/trust transitions.
- Restoring old state can conflict with one-time consumption and ratchet monotonicity.

Matrix's SDK explicitly owns backup, device verification, and room-key distribution above vodozemac. MLS implementations expose storage/provider interfaces but leave deployment policy to applications. libsignal supplies session primitives while official clients and service behavior complete the product.

## 15. The reusable reference pipeline

The common messaging pipeline can now be written compactly:

```text
threat model
  → identities and credentials
  → pre-published asynchronous key material
  → fresh randomness
  → DH/KEM shared-secret input
  → authenticated transcript and context
  → domain-separated key schedule
  → evolving pairwise/epoch/sender-key state
  → per-message authenticated encryption
  → untrusted transport
  → strict verification and state transition
  → replay/loss/rollback handling
  → membership change, deletion, backup, and recovery policy
```

The largest differences between Signal, Matrix, and MLS are not the existence of these stages; they are **who owns each stage, which state advances, what authenticates it, and what happens after compromise**.

## Where the non-messaging repositories fit

- **liboqs, PQClean, libcrux:** supply selected operations at stages 4–7 and signature/AEAD building blocks, not the complete pipeline.
- **TFHE-rs:** supplies public/secret/evaluation keys and ciphertext operations for computing on encrypted data. Noise growth and programmable bootstrapping replace the messaging ratchet as the central state-management concern.
- **SQIsign:** supplies key generation, signing, and verification for stage 2/6 authentication, not shared-secret establishment or message encryption.

## Primary references

- [MLS RFC 9420, especially Sections 3, 7–9, 12, and 16](https://www.rfc-editor.org/rfc/rfc9420.html)
- [MLS Architecture RFC 9750, especially Sections 2–5 and 8](https://www.rfc-editor.org/rfc/rfc9750.html)
- [PQXDH digest](../research/protocols/signal/processed/signal-pqxdh.md)
- [Double Ratchet digest](../research/protocols/signal/processed/signal-double-ratchet.md)
- [Olm digest](../research/protocols/matrix/processed/matrix-olm.md)
- [Megolm digest](../research/protocols/matrix/processed/matrix-megolm.md)
