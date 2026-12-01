# 07 — TFHE-rs: encrypted computation, not secure message transport

**Repository:** `research/repos/tfhe-rs`
**Reviewed commit:** `27bec6dc5a8b`
**Role:** pure-Rust implementation of Zama's TFHE variant for Boolean and integer computation over encrypted data, with Rust, C, and client-side WASM APIs.

TFHE-rs answers a different question from Signal, Matrix, or MLS:

> Can a server evaluate a function over ciphertexts without obtaining the decryption key or plaintext?

It does not establish an authenticated messaging session or evolve per-message keys. Its central state problem is **ciphertext noise and plaintext/carry capacity**, not conversational ratcheting.

## 1. Layered architecture

The high-level flow rests on progressively richer ciphertext semantics:

```text
core_crypto
  LWE/GLWE keys, encryption, key switching, PBS, FFT/NTT
       │
       ▼
shortint / boolean
  Small plaintext blocks, lookup tables, noise/degree tracking
       │
       ▼
integer
  Radix/CRT vectors of blocks, carry propagation, larger arithmetic
       │
       ▼
high_level_api
  FheUint*, FheInt*, FheBool, strings, operator overloading
       │
       ▼
Rust / C / WASM APIs and CPU/CUDA/HPU backends
```

The repository overview lists Boolean/integer arithmetic, programmable bootstrapping, size-efficient public-key encryption, and compressed ciphertext/server-key transfer ([README](../research/repos/tfhe-rs/README.md#L24-L50)).

## 2. Keys and trust domains

A standard workflow has three conceptual key classes:

| Key | Owner/sharing | Purpose |
|---|---|---|
| `ClientKey` | Secret; remains with the data owner | Secret-key encryption and decryption; root of the client's decryption capability |
| `ServerKey` | May be sent to the computing server | Public evaluation material, including bootstrapping and key-switching keys |
| `CompactPublicKey` | Public encryption key, with corresponding private material and conversion/casting machinery | Lets other parties encrypt compact lists for the private-key holder |

The project documentation is explicit that the client key must remain private while the server key can be public and enables FHE computation ([key generation](../research/repos/tfhe-rs/tfhe/docs/fhe-computation/compute/configure-and-generate-keys.md#L22-L25)). The integer tutorial distinguishes all three key types and the key-switch/cast required to turn compact-public-key ciphertexts into ciphertexts usable with the client/server computation keys ([key types](../research/repos/tfhe-rs/tfhe/docs/references/fine-grained-apis/integer/README.md#L5-L19)).

### Trust assumption

The evaluation server receives ciphertexts and evaluation keys but not the secret client key. Under the selected LWE/GLWE parameters and security model, evaluation should not reveal plaintext.

The evaluation keys are not unencrypted secret keys, but they do contain encryptions of secret-key coefficients under related keys: bootstrapping material encrypts LWE secret coefficients under GLWE, and key-switching material encrypts input-key coefficients under an output key. Publishing them therefore relies on the scheme's key-dependent/circular-security analysis in addition to a bare standalone-LWE statement ([bootstrap-key definition](../research/repos/tfhe-rs/tfhe/src/core_crypto/entities/lwe_bootstrap_key.rs#L16-L38); [keyswitch-key definition](../research/repos/tfhe-rs/tfhe/src/core_crypto/entities/lwe_keyswitch_key.rs#L15-L31)).

The server still sees information outside the FHE confidentiality claim, potentially including the chosen computation, ciphertext sizes/counts, timing, communication patterns, and client/server metadata. FHE does not automatically hide the program or access pattern.

## 3. Base encryption construction

TFHE-rs primarily uses Learning With Errors (LWE) ciphertexts. A message is encoded into high bits and random noise occupies low bits:

```text
encoded_plaintext = Δ · message + error
```

An LWE secret key is a vector `s`. A ciphertext contains a random mask `a` and body `b`, schematically:

```text
b = <a, s> + Δ · message + error
ciphertext = (a, b)
```

The mask/body and noise are essential to security and correctness. This is not an AEAD construction: there is no ordinary messaging session ID, nonce-based authenticated associated data, or built-in peer identity semantics.

Source: [LWE ciphertext explanation](../research/repos/tfhe-rs/tfhe/docs/getting-started/security-and-cryptography.md#L14-L51).

## 4. Homomorphic computation step by step

### Step 1 — Configure parameters

The client selects message/carry capacity, LWE/GLWE dimensions, moduli, noise distributions, key-switch/PBS parameters, and backend-compatible bundles. High-level defaults are safer than independently combining arbitrary sets: parameters determine security, failure probability, correctness, and performance.

### Step 2 — Generate client and evaluation keys

`generate_keys(config)` produces the secret `ClientKey` and public/evaluation `ServerKey`. The client transfers the server key, not its decryption key.

### Step 3 — Encrypt inputs

The client encrypts with the client key, or another party uses the compact public-key path. In the latter case, expansion/casting key-switches ciphertexts into the computation key domain.

### Step 4 — Evaluate leveled operations

Ciphertext addition and other leveled operations combine ciphertext components without decrypting. They generally increase noise. Integer operations also consume carry/padding capacity as values grow.

### Step 5 — Key-switch and bootstrap when required

Key switching changes the key under which a ciphertext is encrypted. Programmable bootstrapping (PBS):

1. refreshes/reduces ciphertext noise;
2. evaluates an arbitrary function represented as a lookup table over the encrypted input;
3. uses public bootstrapping/key-switching evaluation material.

PBS enables nonlinear operations and continued deep computation, but is much more expensive than simple leveled arithmetic ([PBS/noise documentation](../research/repos/tfhe-rs/tfhe/docs/getting-started/security-and-cryptography.md#L53-L94)).

### Step 6 — Track message degree, carries, and noise

Small-integer ciphertexts carry semantic bounds in addition to raw LWE data:

- **Message degree/capacity:** has the encoded value outgrown its allotted bits?
- **Carry space:** can further additions/multiplications be represented without wrapping?
- **Noise level:** is the error still below the decryption/failure bound?

Default high-level operations manage these invariants and bootstrap/carry-propagate as needed. Lower-level `unchecked_*` APIs shift more preconditions to callers. Incorrect degree/noise bookkeeping can yield silently wrong results rather than a clean authentication error.

### Step 7 — Return and decrypt

The server returns result ciphertexts. Only the holder of the corresponding client secret key should be able to decrypt them. The simple high-level repository example demonstrates encrypting inputs, setting the server key on the computation side, evaluating arithmetic, and decrypting on the client side ([README example](../research/repos/tfhe-rs/README.md#L91-L142)).

## 5. Noise is not a messaging ratchet

The superficial parallel is “both systems update state.” The meanings differ fundamentally:

| Messaging ratchet | TFHE noise/carry management |
|---|---|
| Changes secret keying material over time | Tracks/governs ciphertext correctness during computation |
| Supports FS/PCS through deletion/fresh secrets | Supports continued correct homomorphic evaluation |
| Advances after messages/epochs/commits | Advances according to arithmetic and PBS operations |
| Compromise concerns stolen keys/state | Failure concerns decryption errors, parameter attacks, and plaintext confidentiality |
| Out-of-order messages require skipped-key policy | Ciphertext evaluation order follows the circuit/dependency graph |

TFHE therefore does not gain conversational forward secrecy merely because ciphertexts change during computation. Long-term FS requires key rotation/deletion policy outside the homomorphic arithmetic.

## 6. Security model and parameter assumptions

The reviewed documentation states that default parameters target at least 128-bit security using lattice estimation, and high-level defaults choose bootstrap failure probability at most `2^-128` across CPU/GPU/HPU backends ([security parameters](../research/repos/tfhe-rs/tfhe/docs/getting-started/security-and-cryptography.md#L96-L123)).

The README describes default high-level parameters in the **IND-CPA^D** model, contrasting them with parameters for the less strict IND-CPA model ([security model](../research/repos/tfhe-rs/README.md#L194-L213)).

This yields several distinct requirements:

1. LWE/GLWE hardness must hold for the selected dimensions, moduli, secret, and noise distributions.
2. Parameter estimation must remain current against lattice attacks.
3. Encryption randomness/noise must follow specified distributions.
4. Bootstrap/decryption failure probability must remain within the model's bound.
5. Decryption-related interfaces must not create capabilities outside the intended model.
6. Message/carry/noise invariants must hold or results can be wrong even without a confidentiality break.
7. Evaluation-key publication requires the key-dependent/circular-security assumptions described above.

The `2M128` parameter label denotes the approximate bootstrap-failure target, not by itself a 128-bit attack-cost proof. Security estimation must be reproduced for the exact frozen numerical parameters. The root README and detailed security page name different estimator cost models in this snapshot (`BDGL16` versus `MATZOV`), another reason to pin and evaluate the exact release rather than quote a generic security level ([README estimator note](../research/repos/tfhe-rs/README.md#L198-L209); [detailed estimate](../research/repos/tfhe-rs/tfhe/docs/getting-started/security-and-cryptography.md#L96-L123)).

For strong IND-CPA^D usage, the documentation additionally requires re-randomizing encrypted inputs to the predefined function, including untrusted proven compact-public-key inputs ([re-randomization guidance](../research/repos/tfhe-rs/tfhe/docs/fhe-computation/advanced-features/rerand.md#L1-L5)).

**IND-CPA-style confidentiality is not ciphertext authenticity or malicious-server computation integrity.** A complete application needing proof that the server evaluated the agreed function correctly requires an additional verifiable-computation/protocol mechanism. Deserialization/conformance checks also do not authenticate which client produced a ciphertext or bind it to a particular key/transport session.

## 7. Optional proofs of correct encryption

The `zk-pok` feature supports zero-knowledge proofs for compact public-key encryption. A client proves correct encryption without revealing the message beyond its already known range; the server verifies before evaluation.

This feature requires a shared Common Reference String (CRS) generated in advance for the parameters. Metadata can bind a proof to arbitrary application bytes ([ZK-PoK documentation](../research/repos/tfhe-rs/tfhe/docs/fhe-computation/advanced-features/zk-pok.md#L1-L21) and [metadata/verification example](../research/repos/tfhe-rs/tfhe/docs/fhe-computation/advanced-features/zk-pok.md#L41-L74)).

The distinction is important:

- proof of **correct encryption** ≠ proof of sender identity;
- proof of correct encryption ≠ proof that the server performed the requested computation;
- CRS assumptions and verification are additional protocol dependencies.

## 8. Side-channel and input-validation boundaries

The reviewed README says side-channel mitigations had not yet been implemented ([disclaimer](../research/repos/tfhe-rs/README.md#L215-L218)). LWE-based quantum resistance therefore does not imply resistance to local timing, power, cache, or other implementation observation.

For deployment, untrusted serialized keys/ciphertexts also need size and parameter/conformance validation before expensive operations. Public evaluation keys and ciphertexts can be very large; network-facing applications must bound memory and compute rather than treating every input as a valid FHE object.

## 9. What TFHE-rs shares with messaging protocols

- Mathematical hardness and correct parameter selection.
- Secure random generation and secret-key protection.
- Strict serialization/input validation.
- Domain separation between key roles and parameter sets.
- Careful composition with transport, identity, storage, and application policy.

## 10. What is fundamentally different

- The server is meant to **compute on ciphertext**, not merely store/forward it.
- Evaluation keys enable computation without decryption; messaging has no direct equivalent.
- Noise growth and bootstrapping replace ratchet/epoch advancement as the core correctness machinery.
- There is no built-in asynchronous prekey handshake, AEAD message ordering, multi-device session, or group membership protocol.
- FS/PCS, replay resistance, transcript consistency, and deniability are application-layer additions, not consequences of TFHE.
- Confidentiality of encrypted values does not hide computation structure or prove evaluation integrity.

## 11. Bottom line

TFHE-rs belongs in the corpus as an alternative encryption goal: **compute without decrypting**. It can complement secure transport—for example, messaging could carry FHE ciphertexts—but it does not replace the authenticated handshake, key schedule, ratchet, replay policy, and identity system needed for secure messaging.
