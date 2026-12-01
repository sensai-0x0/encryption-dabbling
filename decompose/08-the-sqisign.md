# 08 — SQIsign: isogeny-based signatures, not encryption

**Repository:** `research/repos/the-sqisign`
**Reviewed commit:** `f417ebd4c2c3`
**Role:** C implementation of SQIsign key generation, signing, and verification with generic and selected architecture-specific finite-field backends.

SQIsign is a digital-signature scheme. It can authenticate protocol objects when integrated into a credential/cipher-suite design, but it does not encrypt messages, encapsulate shared secrets, or provide a messaging ratchet.

## 1. Where signatures fit in a protocol

A signature scheme supplies:

```text
KeyGen()                    → (public_key, secret_key)
Sign(secret_key, message)   → signature
Verify(public_key, message, signature)
                            → accept / reject
```

A messaging protocol can use this to authenticate a prekey, `KeyPackage`, credential, group update, or sender-key message. It must still define:

- the identity/credential authorized to use the public key;
- the canonical message encoding and domain-separation label;
- protocol version, suite, group/session, and epoch context;
- revocation, expiry, and key-rotation policy;
- replay and state-transition rules;
- how confidentiality is established independently.

A valid SQIsign signature proves verification under a public key. It does not prove that a homeserver, directory, or UI has mapped that key to the intended human.

## 2. Internal mathematical stack

The repository decomposes the implementation into:

| Module | Responsibility |
|---|---|
| `common` | Hashing, seed expansion, PRNG, memory support |
| `mp` | Multi-precision integer arithmetic |
| `gf` | `GF(p)` and `GF(p²)` arithmetic |
| `ec` | Elliptic curves, isogenies, pairings, and basis operations |
| `quaternion` | Quaternion orders, ideals, and response-related algebra |
| `id2iso` | Translation between ideal and isogeny representations |
| `hd` | Higher-dimensional `(2,2)`-isogeny/theta computations |
| `signature` | Key generation and signing |
| `verification` | Public-key/signature decoding and verification |
| `precomp` | Parameter-specific constants |

See the repository's [project structure](../research/repos/the-sqisign/README.md#L169-L218). This is substantially more than a drop-in change of scalar multiplication: SQIsign combines elliptic-curve, quaternion-ideal, and higher-dimensional isogeny machinery.

## 3. Key generation

At a conceptual level:

1. Seed the cryptographic PRNG and key-generation domain.
2. Sample a secret quaternion ideal of the required prime norm.
3. Search for a suitably short equivalent ideal and evaluate its corresponding secret isogeny.
4. Use the resulting codomain curve as the public key.
5. Retain the secret ideal plus basis-change information needed for signing.
6. Serialize compact public and secret key forms.

The implementation loops until ideal/isogeny generation succeeds, computes a deterministic basis and verification hint, and stores the public codomain curve ([keygen source](../research/repos/the-sqisign/src/signature/ref/lvlx/keygen.c#L19-L45) and [public-key assignment](../research/repos/the-sqisign/src/signature/ref/lvlx/keygen.c#L63-L75)).

The security intuition is that the public curve does not reveal the secret ideal/isogeny path needed to produce valid responses. The precise security claim depends on the SQIsign specification and parameter set, not merely on generic elliptic-curve discrete-log security.

## 4. Signing: commitment → challenge → response

SQIsign uses an identification-protocol structure transformed into a signature by hashing the message into the challenge.

### Step 1 — Commitment

The signer samples a fresh commitment ideal/isogeny and computes a commitment curve. This fresh randomness is domain-separated from key generation and response generation.

### Step 2 — Message-bound challenge

The implementation computes:

```text
challenge = Hash(public_key || commitment_curve || message)
```

In source, `hash_to_challenge` receives the public key, commitment curve, and message ([signing source](../research/repos/the-sqisign/src/signature/ref/lvlx/sign.c#L243-L254)). This binds the challenge to all three; changing the message or public key changes the required response.

### Step 3 — Secret-dependent response

The signer combines:

- the long-term secret ideal;
- the challenge ideal;
- the commitment ideal;
- fresh response randomness;
- auxiliary ideal/isogeny computations.

It computes a quaternion response element and a higher-dimensional isogeny encoding the response. The signature includes challenge data, auxiliary curve information, hints, and a basis-change matrix ([response computation](../research/repos/the-sqisign/src/signature/ref/lvlx/sign.c#L254-L315) and [signature output construction](../research/repos/the-sqisign/src/signature/ref/lvlx/sign.c#L316-L374)).

### Step 4 — Serialize

The public wrapper returns either a detached fixed-length signature or a signature concatenated with the original message. Signing failure returns an error and sets detached signature length to zero ([public wrapper](../research/repos/the-sqisign/src/sqisign.c#L26-L52)).

## 5. Verification

Verification performs the inverse consistency check without the signing secret:

1. Require the exact fixed signature length at the public API.
2. Check canonical/normalized basis-change matrix encoding.
3. Validate the public curve and initialize/validate the auxiliary curve.
4. Recompute the challenge isogeny from public key and signature data.
5. Reconstruct challenge and auxiliary bases.
6. Evaluate the higher-dimensional isogeny to recover the commitment curve.
7. Recompute `Hash(public_key || commitment_curve || message)`.
8. Accept only if the recomputed challenge equals the signature's challenge.

The complete control flow is visible in [`protocols_verify`](../research/repos/the-sqisign/src/verification/ref/lvlx/verify.c#L168-L217), with canonical matrix checks at [lines 7–35](../research/repos/the-sqisign/src/verification/ref/lvlx/verify.c#L7-L35).

The public `sqisign_open` wrapper zeros the output message region on verification failure and sets message length to zero ([wrapper](../research/repos/the-sqisign/src/sqisign.c#L78-L108)). Callers must still check the return code rather than treating output buffers as valid regardless of status.

## 6. Public API properties

The exposed API includes:

- `sqisign_keypair`;
- detached `sqisign_sign_signature` / `sqisign_verify`;
- combined `sqisign_sign` / `sqisign_open`;
- NIST-style `crypto_sign_*` wrappers.

Detached verification rejects any signature length other than `SIGNATURE_BYTES` ([API contract](../research/repos/the-sqisign/include/sig.h#L95-L112)). Build-time assertions check that NIST API size macros agree with generated encoded sizes ([NIST wrapper](../research/repos/the-sqisign/src/nistapi/api.c#L1-L20)).

`ENABLE_SIGN=OFF` builds verification-only functionality; generic, Broadwell, and ARM64 build types are available ([build options](../research/repos/the-sqisign/README.md#L37-L65)).

## 7. Parameter sets

The reviewed parameter documentation lists:

| Set | Target level | Prime form | Backends | Encoded sizes in this snapshot |
|---|---:|---|---|---|
| `p324_3` | 1 | `3·2^324 − 1` | ref/opt/Broadwell/ARM64 | 83 B public key / 200 B signature |
| `p500_27` | 3 | `27·2^500 − 1` | ref/opt/Broadwell/ARM64 | 129 B public key / 306 B signature |
| `p664_17` | 5 | `17·2^664 − 1` | ref/opt/Broadwell/ARM64 | 169 B public key / 406 B signature |

Sources: [parameter-set table](../research/repos/the-sqisign/ADD_PARAMETERS.md#L130-L136); encoded sizes from each set's generated header — [`p324_3`](../research/repos/the-sqisign/src/precomp/ref/p324_3/include/encoded_sizes.h#L4-L17), [`p500_27`](../research/repos/the-sqisign/src/precomp/ref/p500_27/include/encoded_sizes.h#L4-L17), and [`p664_17`](../research/repos/the-sqisign/src/precomp/ref/p664_17/include/encoded_sizes.h#L4-L17).

The parameter set controls challenge, response, key, and signature sizes as well as the security target; those constants are generated per set. The set must be part of any protocol negotiation and public-key/credential type; a verifier cannot safely infer it from arbitrary untrusted bytes alone. These byte sizes and level labels are implementation/design facts, not settled independent security estimates.

### Current concrete-security warning for this v2-style checkout

The reviewed `main` snapshot self-identifies as implementation version 2.0. The official project now separately lists a **version 3.0 specification dated 2026-09-01** and a `nist-v3` implementation branch. Its security discussion reports a 2026 Wesolowski attack reducing generic endomorphism-ring time complexity from approximately `p^(1/2+o(1))` to `p^(1/3+o(1))`, with exponential memory and a time–memory trade-off. The specification says concrete security is “in flux” and that parameters need revision; it does not claim a practical break of every SQIsign instance.

Accordingly, the level labels above must not be presented as settled 128/192/256-bit security for a new deployment. Evaluate the current v3 parameter analysis and branch instead of assuming this v2-style checkout's targets remain sufficient. Sources: [official specification/branch index](https://sqisign.org/) and [v3 specification, §§1.1 and 8.2](https://sqisign.org/spec/sqisign-20260901.pdf).

## 8. Security assumptions

A deployment assumes:

1. SQIsign's isogeny/quaternion-related hardness and identification/signature security hold for the selected level.
2. The hash-to-challenge construction behaves as required and binds public key, commitment, and exact message bytes.
3. Key-generation, commitment, and response randomness is secure and domain-separated.
4. Secret ideal/basis information remains confidential.
5. Public curves, auxiliary curves, matrices, and signatures are validated canonically.
6. Signing arithmetic does not leak secrets through timing, memory access, faults, or other side channels.
7. Protocol context and identity authorization are supplied outside the signature primitive.

The broader corpus classifies SQIsign as under NIST additional-signature consideration rather than as one of the already standardized ML-DSA/SLH-DSA algorithms ([liboqs algorithm table](../research/repos/liboqs/README.md#L62-L76)). That status should be tracked independently of implementation completeness.

The scheme's proof assumptions are more specific than “generic elliptic-curve discrete log” or an assumption-free isogeny-path statement. A complete proof of the round-2 scheme uses a Fiat–Shamir-with-hints framework: EUF-CMA security in the random-oracle model is based on a hinted One Endomorphism problem, or a hinted Full Endomorphism Ring problem plus hint indistinguishability ([Aardal et al., 2025/379](https://eprint.iacr.org/2025/379)). The public reference curve's known endomorphism ring is intentional setup; the security question is whether an attacker can obtain equivalent effective knowledge for a random public-key curve.

## 9. Constant-time testing is scoped, not a blanket guarantee

The repository includes Valgrind/ctgrind-style tests that poison secrets at the RNG and detect secret-dependent branches/memory indices. It explicitly documents exemptions for remaining non-constant-time multiprecision, `id2iso`, and quaternion layers ([constant-time tests](../research/repos/the-sqisign/README.md#L98-L138)).

It further warns that the general suppression file can hide the deliberately constant-time lattice-reduction package, so a separate harness is required. A green general test therefore does not establish constant-time behavior for every layer.

Known-answer tests, random self-tests, sanitizer configurations, and benchmarks improve confidence but do not replace an external security audit or a protocol composition proof.

## 10. Comparison with KEMs and FHE

| Property | SQIsign | ML-KEM-style KEM | TFHE-rs |
|---|---|---|---|
| Main output | Signature | Shared secret + ciphertext | Ciphertext and homomorphic result |
| Confidentiality | No | Establishes secret input for later encryption | Encrypts data for computation |
| Authentication | Yes, for signed bytes under a public key | Not identity authentication by itself | Not peer authentication by itself |
| Shared session key | No | Yes, after protocol KDF | Not a messaging session key |
| Ratchet/PCS | No | No, unless embedded in continuous key agreement | No messaging ratchet |
| Primary hardness family | Isogeny/quaternion-related | Module-lattice for ML-KEM | LWE/GLWE |

A complete post-quantum messaging design needs both confidentiality and authentication. Replacing a classical KEM with ML-KEM does not motivate removing signatures; replacing classical signatures with SQIsign does not encrypt anything.

## 11. Integration consequences for Signal/Matrix/MLS-style protocols

To use SQIsign in a messaging protocol, designers would need to:

1. Assign a new algorithm/credential/cipher-suite identifier and canonical encodings.
2. Decide whether identity keys, prekeys, `KeyPackage`s, commits, or sender messages are signed.
3. Include protocol and group/session context in every signed structure.
4. Define hybrid authentication if classical security must be retained alongside PQ security—typically requiring explicit verification policy for both signatures, not ambiguous optional signatures.
5. Budget signing/verification latency and key/signature sizes against asynchronous fan-out and mobile devices.
6. Address directory substitution and revocation; PQ signatures do not solve malicious identity mapping.
7. Keep KEM/DH and ratchet design separate from signature replacement.

## 12. Bottom line

SQIsign is a compactly scoped but mathematically deep **authentication primitive**. Its commitment-challenge-response structure is comparable at a high level to other signature schemes, while its ideal/isogeny implementation and side-channel surface are very different. It can become one component of a PQ protocol suite, but it neither replaces encryption nor supplies the trust and state machinery of Signal, Matrix, or MLS.
