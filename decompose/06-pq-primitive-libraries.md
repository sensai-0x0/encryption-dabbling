# 06 — Post-quantum primitive libraries: liboqs, PQClean, and libcrux

These repositories are related but not interchangeable. liboqs is an aggregation/API library, PQClean is a portable source collection, and libcrux is a Rust high-assurance primitive workspace. None is, by itself, an asynchronous messaging protocol.

## 1. The primitive boundary

A KEM API normally exposes:

```text
KeyGen()                 → (public_key, secret_key)
Encaps(public_key)       → (ciphertext, shared_secret)
Decaps(secret_key, ct)   → shared_secret_or_failure
```

A signature API exposes:

```text
KeyGen()                       → (public_key, secret_key)
Sign(secret_key, message)      → signature
Verify(public_key, msg, sig)   → valid_or_invalid
```

These operations omit essential protocol decisions:

- Which person/device owns `public_key`?
- Is the key current, revoked, or one-time?
- Which session/group and cipher suite does it belong to?
- What transcript is signed or used as KDF context?
- How are shared secrets combined and ratcheted?
- How are replay, loss, storage, deletion, backup, and recovery handled?

A KEM's shared secret must therefore enter an authenticated, domain-separated protocol key schedule. A signature must cover a structured, contextual message and be checked under an identity authorization policy.

## 2. liboqs — broad algorithms behind common C APIs

**Reviewed commit:** `3a9a81ea176f`

### Role and architecture

liboqs collects quantum-safe KEM and signature implementations, presents common APIs, and supplies tests/benchmarks. It is intended to support research, integration, and prototyping; protocol integrations live in projects such as OQS's OpenSSL provider rather than in the KEM API itself ([README](../research/repos/liboqs/README.md#L29-L39)).

The reviewed snapshot's KEM families include BIKE, Classic McEliece, FrodoKEM, HQC, Kyber, ML-KEM, NTRU, and NTRU-Prime. Signature families include CROSS, FAEST, Falcon, MAYO, ML-DSA, MQOM, QR-UOV, SDitH, SLH-DSA, SNOVA, SQIsign, and UOV, plus stateful LMS/XMSS ([algorithm table](../research/repos/liboqs/README.md#L43-L83)).

This breadth has three consequences:

1. **Algorithm presence is not a uniform security endorsement.** Standardization status, maintenance, implementation provenance, and support tier vary by family.
2. **Build selection matters.** `OQS_ALGS_ENABLED` controls what is built. Although the overview broadly describes default support for the table, the detailed build configuration disables Classic McEliece, XMSS, and LMS by default and applies platform conditions to other families. Callers must test `OQS_*_alg_is_enabled` or whether an algorithm constructor returns `NULL`, not infer availability from an identifier's presence ([build configuration](../research/repos/liboqs/CONFIGURE.md#L79-L113); [KEM defaults](../research/repos/liboqs/.CMake/alg_support.cmake#L91-L190)).
3. **Names are not all stable.** NIST-standardized ML-KEM/ML-DSA/SLH-DSA names are distinguished from other algorithm names subject to change. Standardization and support tier are also different: ML-KEM is Tier 1 in this snapshot, while standardized ML-DSA and SLH-DSA have different support tiers.

### Security assumptions

Each algorithm carries its own hardness and implementation assumptions. ML-KEM and Classic McEliece, for example, do not reduce to the same problem. Hash-based SLH-DSA has a different assumption/size/performance profile from multivariate or isogeny signatures.

At the API composition boundary, callers still need:

- an appropriate KEM security notion and binding properties for the protocol;
- signature unforgeability under the intended message/challenge model;
- correct randomness and failure handling;
- side-channel-resistant implementations on the target platform;
- state management for stateful LMS/XMSS signatures;
- hybrid protocol design where classical security must also be retained.

### Production and assurance caveat

The reviewed README strongly warns against relying on the library to protect sensitive production data, explains that implementations have not all received equivalent auditing/scrutiny, and recommends hybrid cryptography for early PQ deployment ([security limitations](../research/repos/liboqs/README.md#L85-L105)).

That warning should be read together with per-algorithm tier/provenance information, not flattened into “every algorithm is equally experimental” or ignored because one standardized algorithm has a high-quality upstream implementation.

### What distinguishes liboqs

- Broadest algorithm catalog in this comparison.
- Uniform C ABI/API and integration/test tooling.
- Multiple upstream implementations and assurance levels behind one facade.
- Research/prototyping orientation rather than a complete protocol trust model.

## 3. PQClean — clean standalone implementations, now archived

**Reviewed commit:** `0586a824fc0d`

### Role and architecture

PQClean collects standalone implementations intended to be copied or integrated into libraries, benchmark frameworks, embedded projects, optimized implementations, and formal-verification work ([goals](../research/repos/PQClean/README.md#L20-L40)).

It explicitly does **not** aim to provide:

- one integrated library build for all schemes;
- benchmarking as the integrated deliverable;
- higher-level application or protocol integration.

Each scheme/parameter/implementation directory has a small namespaced NIST-style API. Integrators copy source into their own build and provide common dependencies such as secure random bytes, SHA-2, SHA-3/fips202, AES, or cSHAKE as needed ([integration guidance](../research/repos/PQClean/README.md#L145-L196)).

### Engineering assumptions

The project checks properties including C99 portability, functional tests, buffer behavior, fixed test vectors, sanitizer/Valgrind results, no dynamic allocation in scheme APIs, namespacing, and per-scheme metadata ([requirements](../research/repos/PQClean/README.md#L73-L115)).

The reviewed checklist historically marks generic dynamic checks for no secret-dependent branching/memory access as incomplete. Consequently, “clean” means portable, testable, integration-friendly source—not a blanket proof of constant-time execution or protocol security.

### Snapshot status

The reviewed README declares PQClean retired and archived read-only, pointing users to PQ Code Package projects and other maintained implementations ([retirement notice](../research/repos/PQClean/README.md#L1-L16)). Its scheme list reflects an earlier NIST landscape: Kyber, HQC, Classic McEliece, Dilithium, Falcon, and SPHINCS+ ([schemes](../research/repos/PQClean/README.md#L117-L143)).

The prose scheme list still uses older names such as Kyber and Dilithium, while the actual tree contains ML-KEM-512/768/1024 and ML-DSA-44/65/87 alongside HQC, Classic McEliece, Falcon, and SPHINCS+; each family's `META.yml` is the better source for exact implementation/version metadata. Matching family names across repositories also do not guarantee matching specification revisions or wire formats.

This snapshot remains useful for studying implementation structure and historical provenance. It should not be presented as the current maintained source of standardized ML-KEM/ML-DSA/SLH-DSA implementations.

### What distinguishes PQClean

- Minimal standalone source units rather than a large runtime abstraction.
- Strong portability/testing conventions and easy extraction.
- Historical source used by downstream aggregators including liboqs.
- No protocol layer and no ongoing maintenance in the reviewed archived state.

## 4. libcrux — Rust primitives with scoped formal assurance

**Reviewed commit:** `24330863b3d1`

### Role and algorithm coverage

libcrux combines Rust code verified with hax and code generated from HACL*. The reviewed README lists:

- ML-KEM, X25519, P-256 DHKEM, X25519+ML-KEM-768 draft hybrid, and X-Wing;
- AES-GCM/CCM, ChaCha20-Poly1305, XChaCha20-Poly1305;
- BLAKE2, SHA-2, SHA-3, HKDF, HMAC, Poly1305;
- P-256 ECDSA, ML-DSA, Ed25519, and RSA-PSS;
- a PSQ protocol entry under its protocol category.

See the [crate/algorithm table](../research/repos/libcrux/README.md#L12-L40). The repository recommends selecting individual subcrates rather than treating the top-level re-exporter as the only integration point.

### Verification scope

libcrux distinguishes:

- HACL*-extracted code verified for memory safety, functional correctness against a high-level specification, and source-level secret independence;
- Rust code verified with hax for properties such as panic freedom and functional correctness against a mathematical specification;
- pre-verification or unverified wrapper/API regions.

The badges and per-subcrate notes matter. Verification of an extracted algorithm does not automatically verify every top-level Rust wrapper ([verification status](../research/repos/libcrux/README.md#L54-L65)).

The README also makes two important negative claims:

- final executables are not verified side-channel resistant, even where source is intended to be secret-independent;
- stack/heap secret zeroization is not guaranteed.

See [side-channel and zeroization scope](../research/repos/libcrux/README.md#L67-L70).

### HPKE and PSQ are protocol exceptions, with limited scope

libcrux is not exclusively isolated primitive functions. Its HPKE component supports Base, PSK, Auth, and AuthPSK modes, and its PSQ component implements a Noise-inspired handshake, derived sessions, bidirectional transport channels, and nonce state. PSQ assumes long-term public keys are known or validated out of band; its transport functions consume/produce byte buffers rather than performing network I/O. Its replay cache and transport nonce checks are protocol-specific, and stale serialized-session restoration can reintroduce nonce-reuse risk ([PSQ overview](../research/repos/libcrux/libcrux-psq/README.md#L13-L46); [transport implementation](../research/repos/libcrux/libcrux-psq/src/session/transport.rs#L140-L187)).

PSQ is pre-verification, and its external-secret rekey operation is not a Double Ratchet: it does not create per-message DH steps, asynchronous prekey sessions, native group membership, or a general application replay/order system. This exception narrows the “primitive only” description but does not turn libcrux into a general Signal/Matrix/MLS replacement.

### Maturity and deployment boundary

The reviewed snapshot describes all crates as pre-release (`<0.1`) and advises contacting maintainers before production use ([README](../research/repos/libcrux/README.md#L8-L10)). `no_std` support is useful for constrained integrations but does not supply identity certification, secure application storage, or general messaging policy. The top-level crate defaults to `std` and `all`; individual features and backends still have different verification and availability status.

### What distinguishes libcrux

- Formal-methods-centered Rust implementation rather than a broad C reference catalog.
- Both classical and PQ primitives, including hybrid KEM constructions.
- Explicitly scoped claims about functional correctness, secret independence, side channels, and zeroization.
- Used as a possible provider beneath protocol libraries such as OpenMLS, connecting implementation assurance to—but not proving—the protocol composition.

## 5. Direct comparison

| Dimension | liboqs | PQClean | libcrux |
|---|---|---|---|
| Primary language/API | C library with common KEM/signature APIs | Standalone C99 implementation directories | Rust subcrates |
| Main goal | Breadth, integration, prototyping, testing | Clean portable source for downstream reuse | High-assurance verified primitives |
| Classical + PQ | Primarily PQ plus supporting symmetric code | PQ schemes plus common support code | Both classical and PQ |
| Algorithm breadth | Broad | Narrower and historically scoped | Selected modern primitive set |
| Protocol integration | External providers/integrations | Explicitly out of scope | Selected protocol building blocks, not a complete messaging product |
| Assurance claim | Varies by upstream and support tier | Portability/testing conventions; no blanket secret-independence proof | Scoped formal verification with explicit residual gaps |
| Reviewed maintenance status | Active research library with production warning | Retired/archived | Pre-release crates |

## 6. Shared protocol obligations after choosing any provider

Regardless of provider, a messaging construction must still:

1. Authenticate public keys to identities/devices.
2. Validate algorithm identifiers, parameters, key/ciphertext formats, and suite negotiation.
3. Combine KEM/DH outputs through a context-bound KDF.
4. Include cipher-suite and protocol versions in the transcript.
5. Decide one-time consumption, expiration, fallback, and revocation behavior.
6. Protect signing/KEM secret keys and ensure correct randomness.
7. Handle decapsulation/signature failures without oracle leakage.
8. Construct FS/PCS through state evolution rather than expecting it from a one-shot KEM.
9. Set resource limits for large PQ keys, ciphertexts, and signatures.
10. Track algorithm-specific maturity instead of treating “post-quantum” as one assurance label.

## 7. Bottom line

- Choose **liboqs** to study broad algorithm integration behind common C APIs, while reading each algorithm's support and production caveats.
- Study **PQClean** for clean standalone implementation architecture and historical provenance, not as a maintained modern protocol dependency.
- Choose **libcrux** when Rust and scoped formal assurance are central, while preserving its exact verification boundary and addressing residual side-channel/zeroization concerns.

The secure messaging protocol remains a separate artifact in all three cases.
