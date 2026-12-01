# 05 — MLS: OpenMLS and mls-rs

**Repositories:** `research/repos/openmls` and `research/repos/mls-rs`
**Reviewed commits:** OpenMLS `711d28ea5279`; mls-rs `67fc7e2efbb9`
**Common protocol:** Messaging Layer Security (MLS), RFC 9420.

Both repositories implement the same core asynchronous group key-agreement protocol. Their main differences are provider decomposition, identity/policy integration, retention defaults, backend breadth, and experimental extensions—not the basic TreeKEM and epoch schedules.

## 1. MLS's place in the corpus

MLS is **group-first**. Instead of establishing pairwise sessions and then distributing each sender's group key, members maintain a shared public ratchet tree and shared epoch secrets.

```text
Credentials + pre-published KeyPackages
                  │
                  ▼
       Add proposals + Commit / Welcome
                  │
                  ▼
       TreeKEM UpdatePath + commit_secret
                  │
                  ▼
             Epoch key schedule
        ┌─────────┼──────────┬────────────┐
        ▼         ▼          ▼            ▼
   next init   encryption  exporter   membership /
    secret      secret      secret    confirmation keys
                  │
                  ▼
       Secret tree / per-sender ratchets
                  │
                  ▼
       AEAD keys + nonces per generation
```

Two trees must not be confused:

1. The **TreeKEM ratchet tree** establishes group epoch secrets through public HPKE keys and direct paths.
2. The **secret tree** derives per-sender application/handshake message keys from the epoch's `encryption_secret`.

## 2. Group context and membership state

`GroupContext` binds protocol version, cipher suite, group ID, epoch, tree hash, confirmed transcript hash, and extensions. Both implementations reproduce this structure directly ([OpenMLS context](../research/repos/openmls/openmls/src/group/group_context.rs#L17-L53); [mls-rs context](../research/repos/mls-rs/mls-rs-core/src/group/context.rs#L44-L59)).

Each nonblank TreeKEM leaf represents one member/client and contains HPKE key material plus a credential/signature key. Parent nodes contain HPKE public keys, parent hashes, and unmerged-leaf information.

Standard proposals include:

- **Add:** introduce a member using a `KeyPackage`.
- **Update:** replace a member's leaf/key material.
- **Remove:** remove a member and update future keying material.
- **PSK:** mix a pre-shared key into the schedule.
- **ReInit / ExternalInit / GroupContextExtensions:** reinitialize, externally initiate, or change group extensions.

Proposals request changes; a **Commit** applies inline and/or referenced proposals, optionally supplies an `UpdatePath`, advances the epoch, updates transcript hashes, and derives new secrets.

An empty Commit is useful for rekeying. A pathless Commit, however, uses an all-zero commit secret rather than fresh TreeKEM entropy ([OpenMLS zero-secret path](../research/repos/openmls/openmls/src/schedule/mod.rs#L230-L237); [mls-rs empty path secret](../research/repos/mls-rs/mls-rs/src/tree_kem/path_secret.rs#L64-L67)). Therefore:

```text
new epoch number ≠ fresh entropy ≠ automatic PCS
```

## 3. Step 1 — Publish KeyPackages for asynchronous Adds

A `KeyPackage` advertises:

- protocol version and cipher suite;
- a unique HPKE init key;
- a signed `LeafNode` containing credential, signature key, and leaf HPKE key;
- capabilities, lifetime, and extensions;
- a signature over the complete package.

Validation covers package/leaf signatures, suite/version, keys, lifetime/capabilities, and init/leaf key inequality ([OpenMLS validation](../research/repos/openmls/openmls/src/key_packages/key_package_in.rs#L132-L147); [mls-rs validation](../research/repos/mls-rs/mls-rs/src/key_package/validator.rs#L9-L39)).

An existing member can add an offline client by retrieving its package. Single use supports replay resistance and initial forward secrecy; last-resort packages are an explicit exception with weaker lifecycle properties ([OpenMLS package lifecycle](../research/repos/openmls/openmls/src/key_packages/mod.rs#L1-L22)).

The package signature proves possession of its signing key. The Authentication Service must still decide whether the contained credential is authorized for the claimed application identity.

## 4. Step 2 — Establish/update the group with TreeKEM

For a full `UpdatePath`, the committer:

1. Replaces its leaf HPKE key.
2. Samples fresh path entropy.
3. Derives parent-node path secrets and HPKE keys toward the root.
4. Encrypts path secrets to resolutions of copath subtrees so every remaining member can decrypt exactly the needed path input.
5. Produces a fresh `commit_secret`.

OpenMLS implements path derivation and copath encryption/decryption in [`parent_node.rs`](../research/repos/openmls/openmls/src/treesync/node/parent_node.rs#L111-L174) and [`treekem.rs`](../research/repos/openmls/openmls/src/treesync/treekem.rs#L37-L156). mls-rs implements the corresponding flow in [`kem.rs`](../research/repos/mls-rs/mls-rs/src/tree_kem/kem.rs#L60-L172) and [`path_secret.rs`](../research/repos/mls-rs/mls-rs/src/tree_kem/path_secret.rs#L82-L134).

Recipients verify path consistency, reconstruct their direct-path private keys, and derive the same commit/epoch secrets. Old TreeKEM private keys should be deleted after successful state transition.

Fresh paths support epoch FS and scoped PCS. Removal without fresh secure path progress should not be oversold as complete healing.

## 5. Step 3 — Run the epoch key schedule

Conceptually, epoch `n` derives:

```text
joiner_seed    = KDF.Extract(init_secret_[n-1], commit_secret)
joiner_secret  = DeriveSecret(joiner_seed, "joiner")
intermediate   = KDF.Extract(joiner_secret, psk_secret)
welcome_secret = DeriveSecret(intermediate, "welcome")
epoch_secret   = ExpandWithLabel(
                   intermediate, "epoch", GroupContext_[n], KDF.Nh)
```

The epoch secret then derives independent labels:

- next `init_secret`;
- `sender_data_secret`;
- `encryption_secret`;
- `exporter_secret`;
- `epoch_authenticator`;
- `external_secret`;
- `confirmation_key`;
- `membership_key`;
- `resumption_psk`.

See the [OpenMLS schedule diagram/labels](../research/repos/openmls/openmls/src/schedule/mod.rs#L8-L116) and [mls-rs key schedule](../research/repos/mls-rs/mls-rs/src/group/key_schedule.rs#L86-L213).

Group context and transcript hashes bind keys to group/membership history. Confirmation tags authenticate the new epoch against the confirmed transcript. Membership tags authenticate public member messages.

Domain separation prevents Welcome, application encryption, exporter, and membership authentication from reusing one raw key.

## 6. Step 4 — Add offline members with Welcome

A Welcome contains:

1. The cipher suite.
2. Per-recipient `EncryptedGroupSecrets`, addressed by `KeyPackageRef`.
3. AEAD-encrypted, signed `GroupInfo`.

Each recipient's `GroupSecrets` carries the new `joiner_secret`, optional TreeKEM `path_secret`, and PSK identifiers. It is HPKE-encrypted to the recipient's KeyPackage init key with the `Welcome` label; encrypted GroupInfo is used as HPKE associated data.

The joiner:

1. Decrypts GroupSecrets using stored package private keys.
2. Validates GroupInfo signature, tree, credential, and group context.
3. Reconstructs private direct-path keys where required.
4. Derives epoch secrets.
5. Verifies the confirmation tag before accepting the group.

Sources: [OpenMLS Welcome processing](../research/repos/openmls/openmls/src/group/mls_group/creation.rs#L277-L299) and [mls-rs join processing](../research/repos/mls-rs/mls-rs/src/group/mod.rs#L306-L411).

If the `ratchet_tree` GroupInfo extension is absent, the tree must arrive authenticated out of band. Welcome delivery alone does not prove that the DS delivered the same current group state to everyone.

## 7. Step 5 — Derive per-message keys from the secret tree

The `encryption_secret` seeds a secret tree. Each member leaf derives separate application and handshake sender ratchets. For each generation:

```text
(current_ratchet_secret)
   ├─ AEAD key
   ├─ AEAD nonce base
   └─ next ratchet_secret
```

Implementations advance/delete consumed secret material and retain bounded skipped generations for out-of-order delivery ([OpenMLS sender ratchet](../research/repos/openmls/openmls/src/tree/sender_ratchet.rs#L185-L231); [mls-rs secret tree](../research/repos/mls-rs/mls-rs/src/group/secret_tree.rs#L208-L357)).

For `PrivateMessage` processing:

- framed content is signed with the sender's suite signature key;
- signed content is AEAD-encrypted with the per-generation key;
- the first nonce bytes are XORed with a random reuse guard;
- sender index, generation, and reuse guard are separately protected using `sender_data_secret` and a ciphertext sample.

Sources: [OpenMLS private framing](../research/repos/openmls/openmls/src/framing/private_message.rs#L217-L323); [mls-rs ciphertext processing](../research/repos/mls-rs/mls-rs/src/group/ciphertext_processor.rs#L98-L191).

Application messages therefore have both symmetric epoch confidentiality and sender-content authentication. The AEAD failure path must not consume accepted key/state transitions.

## 8. Authentication Service (AS): delegated identity trust

MLS credential validation is application-specific:

- A Basic credential is an opaque identity assertion, not a certificate.
- An X.509 credential relies on external chain, identity, expiry, and authorization validation.
- Credential rotation and external-sender authorization need group policy.
- Signature verification alone cannot prevent a malicious directory from mapping the wrong identity to a valid key.

OpenMLS treats credentials as opaque and requires callers to inspect `credentials_to_verify()` after staging relevant Commits before merge ([credential API](../research/repos/openmls/openmls/src/credentials/mod.rs#L1-L25); [verification queue](../research/repos/openmls/openmls/src/group/mls_group/staged_commit.rs#L1099-L1144)). BasicCredential is built in; X.509 is represented but not a built-in supported provider.

mls-rs exposes a richer `IdentityProvider` interface for member/external-sender validation, stable identity extraction, timestamp use, and successor authorization ([provider contract](../research/repos/mls-rs/mls-rs-core/src/identity/provider.rs#L12-L99)). Its Basic credential documentation warns that basic credentials cannot be properly validated and are not recommended for production; X.509 is supplied by a separate `mls-rs-identity-x509` crate ([Basic warning](../research/repos/mls-rs/mls-rs-core/src/identity/basic.rs#L18-L30)).

## 9. Delivery Service (DS): transport plus convergence policy

The DS distributes KeyPackages, Welcome, GroupInfo, proposals, and Commits. It need not learn plaintext, but it can observe public metadata, drop/reorder/replay traffic, and deny key updates.

A deployment normally needs:

- authentic package-directory policy with the AS;
- consistent selection/order of competing Commits;
- pending-Commit acceptance/application semantics;
- bounded out-of-order application-message handling;
- fork detection/resolution where the deployment permits forks.

OpenMLS queues a locally created proposal immediately and returns its reference so the application can roll it back; proposals received from the DS are only queued when the application inspects and calls `store_pending_proposal`, which lets the application reject or ignore them ([local proposal path](../research/repos/openmls/openmls/src/group/mls_group/proposal.rs#L424-L477); [received-proposal path](../research/repos/openmls/openmls/src/group/mls_group/processing.rs#L446-L457)). mls-rs leaves a created Commit pending until accepted/applied. Its example DS permits one winning Commit per state while proposals can arrive in any order ([example](../research/repos/mls-rs/mls-rs/examples/basic_server_usage.rs#L54-L100)).

MLS is transport agnostic, but transport-agnostic does not mean ordering-independent or immune to malicious-delivery availability attacks.

## 10. OpenMLS architecture and defaults

### Provider and group APIs

`MlsGroup` owns public group state, epoch/message secrets, TreeSync state, proposal queues, pending Commit state, resumption PSKs, and wire/AAD configuration. `PublicGroup` supports public observers ([group state](../research/repos/openmls/openmls/src/group/mls_group/mod.rs#L238-L327)).

`OpenMlsProvider` combines crypto/randomness and storage providers. RustCrypto and libcrux convenience providers bundle crypto with memory storage ([provider traits](../research/repos/openmls/traits/src/traits.rs#L100-L114)).

### Storage

The storage interface persists fine-grained versioned records: group state/context, transcript state, proposals, epoch/message secrets, own leaves, PSKs, KeyPackage bundles, signing keys, and TreeKEM keys ([storage traits](../research/repos/openmls/traits/src/storage.rs#L21-L174)). Memory, rusqlite, and SQLx SQLite backends exist; memory storage is for testing/prototyping.

### Retention defaults

- Past-epoch message secrets: **zero epochs retained by default**.
- Out-of-order tolerance: **five generations** by default.
- Maximum forward skip: **1000 generations** by default.

Sources: [group retention configuration](../research/repos/openmls/openmls/src/group/mls_group/config.rs#L47-L74) and [sender-ratchet limits](../research/repos/openmls/openmls/src/tree/sender_ratchet.rs#L21-L64).

These defaults favor reduced historical-key exposure. Retaining more old epochs improves delayed-message decryption but weakens the practical FS boundary.

### External joins and policy

External joins use signed GroupInfo with `external_pub`, HPKE-export an external init secret, insert ExternalInit, and force an UpdatePath. If a joining member has the same signature key as an old leaf, OpenMLS inserts a Remove for that old leaf. Base and opt-in draft extensions cover ratchet-tree export, required capabilities, external senders, last-resort packages, fork resolution, and additional draft functionality.

## 11. mls-rs architecture and defaults

### Client and independent providers

`Client` manages identities/groups; `Group` holds public/private state, key schedule, pending updates/Commit, signing secret, and storage. `ClientBuilder` composes independent crypto, identity, KeyPackage, group-state, PSK, and rules providers ([configuration](../research/repos/mls-rs/mls-rs/src/client_config.rs#L20-L50)).

### Storage and atomicity

Group snapshots serialize public state, private TreeKEM keys, epoch secrets, pending state, and signing keys. Applications must call `write_to_storage`; processing does not automatically persist ([storage call](../research/repos/mls-rs/mls-rs/src/group/mod.rs#L1618-L1626)).

The group-state contract emphasizes one atomic transaction for current state, prior epochs, and used-KeyPackage deletion ([storage contract](../research/repos/mls-rs/mls-rs-core/src/group/group_state.rs#L79-L103)). SQLite support includes ordinary SQLite and SQLCipher; the reviewed SQLite provider enables bundled SQLCipher by default.

### Retention defaults

With default RFC-compliant features:

- out-of-order support is enabled with a history map;
- maximum forward distance is **1024**;
- prior-epoch support is enabled;
- the in-memory backend retains **three prior epochs** by default.

Sources: [secret-tree limits](../research/repos/mls-rs/mls-rs/src/group/secret_tree.rs#L21-L21) and [in-memory prior-epoch default](../research/repos/mls-rs/mls-rs/src/storage_provider/in_memory/group_state_storage.rs#L33-L33).

This favors asynchronous history decryption while retaining more sensitive key material than OpenMLS's defaults. Applications control retention through configuration/storage policy.

### Rules and external replacement

`MlsRules` controls proposal filtering, control-message encryption/padding, path requirements, Welcome packaging, and external commits. Defaults include a ratchet-tree extension and one multi-recipient Welcome, while external commits are disabled by default ([rules defaults](../research/repos/mls-rs/mls-rs/src/group/mls_rules.rs#L42-L64)).

External replacement asks `IdentityProvider::valid_successor` whether the new identity may replace an existing one, rather than using OpenMLS's same-signature-key rule directly.

## 12. Classical cipher-suite support at these commits

| Provider | Advertised RFC suites |
|---|---|
| OpenMLS RustCrypto | 1, 2, 3 |
| OpenMLS libcrux | 1, 2, 3 |
| mls-rs OpenSSL | 1–7 |
| mls-rs AWS-LC | 1, 2, 3, 5, 7 |
| mls-rs RustCrypto | 1, 2, 3, 7 |
| mls-rs WebCrypto | 2, 5, 7 |
| mls-rs CryptoKit | 1, 2, 3, 5, 7 |

OpenMLS defines enum identifiers for all RFC suites 1–7, but its bundled providers advertise only 1–3; enum presence is not usable backend support. mls-rs's current RustCrypto source includes suite 7 even though the reviewed README table lists only 1–3 ([current provider](../research/repos/mls-rs/mls-rs-crypto-rustcrypto/src/lib.rs#L103-L121)).

Depending on suite, message AEAD is AES-128-GCM, AES-256-GCM, or ChaCha20-Poly1305, with suite-matched KDF/hash and EdDSA/ECDSA signatures.

## 13. Experimental PQ suites are not one interoperable MLS profile

### OpenMLS

Behind `draft-ietf-mls-pq-ciphersuites`, OpenMLS defines a broad draft/private matrix including:

- pure ML-KEM-768/1024 KEMs;
- ML-KEM+X25519 and ML-KEM+P-256/P-384 hybrids;
- XWing;
- classical Ed25519/ECDSA or ML-DSA-44/65/87 authentication depending on suite;
- AES-GCM or ChaCha20-Poly1305 variants.

Provider support varies: libcrux supports XWing and P-256 hybrid paths but lacks the required P-384 signature support for some suites; RustCrypto supports a different subset. Exact enum presence and provider advertisement must both be checked ([suite definitions](../research/repos/openmls/traits/src/types.rs#L474-L573); [libcrux provider](../research/repos/openmls/libcrux_crypto/src/crypto.rs#L107-L137)).

These are draft/private experiments, not RFC 9420 suites.

### mls-rs

Behind `post-quantum`, the AWS-LC provider advertises four private experiments:

| Suite | KEM | Other cryptographic profile |
|---|---|---|
| `ML_KEM_512` | Pure ML-KEM-512 | Suite 1 AES-GCM/SHA-256/Ed25519 |
| `ML_KEM_768` | Pure ML-KEM-768 | Suite 1 AES-GCM/SHA-256/Ed25519 |
| `ML_KEM_1024` | Pure ML-KEM-1024 | Suite 7 AES-GCM/SHA-384/P-384 ECDSA |
| `ML_KEM_768_X25519` | XWing hybrid | Suite 1 profile plus combiner hashes |

Source: [AWS-LC PQ construction](../research/repos/mls-rs/mls-rs-crypto-awslc/src/lib.rs#L328-L373).

Only AWS-LC advertises them, behind its unstable/PQ features. The code uses private suite IDs and placeholder HPKE KEM ID 15 marked as not assigned by an RFC. Signatures remain classical; there is no ML-DSA suite in this provider.

### Interoperability conclusion

OpenMLS and mls-rs use different experimental codepoints, KEM constructions, and signature support. Neither set is a standardized default MLS PQ profile, and wire compatibility must not be assumed.

Pure-ML-KEM suites also change the hybrid security story: PQ KEM confidentiality does not automatically preserve classical fallback or provide PQ signatures.

## 14. FS/PCS comparison

| Mechanism | OpenMLS | mls-rs |
|---|---|---|
| Per-message FS | Advance/delete sender ratchets | Same core mechanism |
| Epoch FS/PCS | Fresh TreeKEM paths + old private-key deletion | Same core mechanism |
| Empty-Commit rekey | Supported | Supported; empty Commits automatically include a path |
| Pathless Commit caveat | Zero commit secret | Zero commit secret |
| Default old epochs | None | Three in in-memory provider with prior-epoch feature |
| Out-of-order exposure | Five old generations; 1000 max skip | History map; 1024 max skip |
| Exporter handling | Epoch/exporter key schedule | Explicit `delete_exporter` support |
| Storage responsibility | Fine-grained provider records and merge lifecycle | Atomic snapshot/repository writes and package deletion |

Both libraries provide protocol mechanisms, not unconditional FS/PCS. Guarantees depend on fresh paths, secure deletion, accepted state transitions, storage rollback resistance, and how much historical key material the application retains.

## 15. Direct architectural comparison

| Area | OpenMLS | mls-rs |
|---|---|---|
| API | `MlsGroup`, `PublicGroup` | `Client`, `Group`, `ExternalClient` |
| AS integration | Explicit post-staging credential verification; Basic built in | Rich `IdentityProvider`; Basic and separate X.509 provider |
| DS integration | Reprocess own proposals after DS acceptance | Pending Commit acceptance/application; synchronized example DS |
| Welcome | Single multi-recipient | Single or per-recipient; single default |
| External replacement | Same-signature-key old-leaf removal | `valid_successor` policy callback |
| Default history retention | Minimal | More prior-epoch/out-of-order retention |
| Classical backend breadth | Bundled suites 1–3 | Up to all 1–7 through OpenSSL |
| PQ direction | Broad draft matrix including ML-DSA | AWS-LC-only pure/hybrid KEMs with classical signatures |
| Assurance statement in reviewed docs | RFC implementation with pluggable providers | RFC conformance statement, but README says no full third-party security audit |

## 16. Sources

- [RFC 9420](https://www.rfc-editor.org/rfc/rfc9420.html)
- [RFC 9750 MLS Architecture](https://www.rfc-editor.org/rfc/rfc9750.html)
- [OpenMLS README and supported classical suites](../research/repos/openmls/README.md#L13-L25)
- [OpenMLS schedule implementation](../research/repos/openmls/openmls/src/schedule/mod.rs)
- [mls-rs README and assurance notice](../research/repos/mls-rs/README.md#L21-L66)
- [mls-rs key schedule](../research/repos/mls-rs/mls-rs/src/group/key_schedule.rs)
