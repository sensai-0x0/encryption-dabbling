# Implementing Shaivra — a step-by-step guide

> **What this is.** This is the build order for the protocol in `goal.md` and `analysis/YOLO.md`: the Shaivra Quad Ratchet. The guide turns milestones P0–P5 into concrete steps. Each step has an input, an output, and a gate. A gate is a test that must pass before the next step starts.
>
> **What this is not.** It is not a proof, and nothing in it is audited. Every property marked **[CLAIM]** stays a claim until the step that tests it has passed. If a gate fails, the guide says what to do, and sometimes the answer is "stop".
>
> **Status:** 2026-12-02, pre-P0. Decisions D1–D7 are settled (§2). No cipher code exists. `cli/src/cipher.rs` still wires in `Pending`.

---

## How to read this guide

| If you want to… | Read |
|---|---|
| Know what you are building | §1 |
| See the settled build decisions (D1–D7) | §2 |
| Build it | §3–§10, in order |
| Check a byte count, label or dependency | Appendices A–C |

The steps follow the milestone table in `goal.md`, with one change: **the capacity measurement in P2 is pulled forward** to run alongside P0. Both are kill criteria. P2's measurement takes days and needs no cryptography, so there is no reason to build a state machine before knowing whether the carrier can hold it.

```
Step 0  Freeze the spec ─────────────────────────────┐
Step 1  P0  Combiner proof (Tamarin/ProVerif)   ◄─ KILL GATE
Step 2  P2a Capacity + determinism measurement  ◄─ KILL GATE   (parallel with Step 1)
Step 3  P1  SCKA lane state machine
Step 4  P2b Stego codec
Step 5  P3  Hedged-entropy extractor
Step 6  P4  Quad combiner + clone tripwire
Step 7  P5  Auditor harness                      ◄─ KILL GATE
Step 8      Wire into the CLI (flip is_available)
```

---

## 1. What you are building

Shaivra leaves Signal's Triple Ratchet unchanged on the **visible** channel. Beside it runs a **covert lane**: a sparse continuous key agreement (SCKA) with these properties:

- Its messages are a Classic McEliece ciphertext, a SQIsign signature and a cross-lane commitment.
- They are erasure-coded and hidden in ordinary LLM-generated text.
- Its output key is mixed into each **message key** as a fourth strand, at the same layer where libsignal mixes SPQR. The root and chain keys stay exactly as libsignal derives them (decision 2026-12-02; spec §4).
- All randomness passes through a **hedged-entropy extractor**.
- The two lanes commit to each other's transcripts, so a silently cloned device that starts sending creates a detectable divergence.

```
 visible lane  ─ DR (X25519) ─► root ─► chain ─► seed ──┐
               ─ SPQR (ML-KEM braid) ─► k_spqr ─────────┼─► message keys ─► AEAD
 covert  lane  ─ McEliece SCKA (stego) ─► k_cov ────────┘   (salt mix, spec §4.2)
                                              ▲
                                              │
          r = HKDF( salt = Ext(HKDF(state) ∥ device_share), ikm = OS_RNG )   (§8.3, option b)
```

### 1.1 What the covert lane buys, and when

Copy this table into any write-up, and do not upgrade the wording without new evidence. It restates `analysis/02-avenue.md` §2.

| Property | Gained? | Condition |
|---|---|---|
| Undetectable to censors and non-compromised observers | Yes, *if* Step 7 passes | The measured stego gap is ≤ ε |
| PCS against an attacker who stole software state | **Only with a device share** (PUF or TEE) that the attacker lacks, or a carrier platform the attacker does not watch | Otherwise the stolen state lets them trial-decode the lane |
| Detection of silent cloning | Partial | Only a clone that *sends* is detected. A passive clone is not. |
| Faster PCS than SPQR | **No** | The covert lane heals over days, by design |

### 1.2 Threat model

Signal's model (an active network, plus full state compromise at chosen times), extended with:

- **A1** Endpoint entropy failure: an early-boot hole or a subverted RNG path (`2611.32024`).
- **A2** Correlated hybrid failure: one event breaks X25519 and ML-KEM together (`2611.39984`).
- **A3** Censor or auditor: wants to learn *whether* key agreement is happening.
- **A4** Silent cloner: copies device state and keeps operating.

The adversary cannot clone the device share. It also cannot watch every carrier platform *and* hold the device share at the same time.

---

## 2. Decisions (settled 2026-12-02)

`AGENTS.md` lets agents edit only `cli/src/`, and it forbids adding dependencies or crates without asking. The lead settled D1–D7 on 2026-12-02; they are logged in `src/state/log.md`. Changing one later is a decision for the lead, not for an agent.

| # | Decision | Settled as | Consequence |
|---|---|---|---|
| D1 | Where the core lives | A `crates/` workspace: `shaivra-core`, `shaivra-stego` and `shaivra-sqisign-sys`. **`cli/` keeps the backend code**: the `Backend` implementation and session handling that wire the core crates into `shaivra`. | The protocol logic lives in the library crates, so it can be tested without the binary. `unsafe` is confined to `shaivra-sqisign-sys`. Creating `crates/` and editing `Cargo.toml` still need the lead's go-ahead at the time, per `AGENTS.md`. |
| D2 | Licence | **AGPL-3.0.** `spqr` and `libsignal` may be linked. | The `shaivra` binary is AGPL. Add a `LICENSE` file (AGPL-3.0) before linking either crate. libcrux, the-sqisign and raptorq (Apache-2.0) and `classic-mceliece-rust` (MIT) are compatible. |
| D3 | McEliece crate | `classic-mceliece-rust` 3.1.x, **with the audit gap recorded**. Never `pqcrypto-classicmceliece` or any other `pqcrypto-*` crate. | No audit of `classic-mceliece-rust` was found. It passes the reference KATs and is libcrux-psq's own dependency. `pqcrypto-classicmceliece` is unmaintained ([RUSTSEC-2026-0167](https://rustsec.org/advisories/RUSTSEC-2026-0167)). Re-check for an audit before any release. |
| D4 | SQIsign binding | A `shaivra-sqisign-sys` FFI crate that builds `research/repos/the-sqisign` with CMake and binds `nistapi`. | It is the **only** crate allowed `unsafe`, and every block carries a `// SAFETY:` comment. The 336 B covert payload stands. |
| D5 | ML-KEM / ML-DSA | **libcrux**: `libcrux-ml-kem` and `libcrux-ml-dsa` (hax/F\* verified). | RustCrypto `ml-kem`/`ml-dsa` are not used. Pin exact libcrux versions from crates.io when adding them. |
| D6 | Extractor | **HKDF-Extract to start** (RustCrypto `hkdf`). | The hedge uses a computational argument (HMAC as an extractor), not the leftover hash lemma. A Toeplitz extractor stays a possible later upgrade, gated on `randextract` test vectors and lead sign-off. §8.3 still applies: the salt plays the role of the public seed. |
| D7 | What the CLI means | **A session ratchet with a state file and peer identity.** | `shaivra` manages a persistent session per peer. `encrypt`/`decrypt` operate inside that session, and the state file holds ratchet state. It must be encrypted at rest, zeroized in memory, and written atomically. `Backend` stays `Pending` until Step 8. |

---

## 3. Step 0 — Freeze the specification

**Input:** `analysis/YOLO.md`.
**Output:** `docs/spec/shaivra-v1.md`. This needs the lead's approval to create.

Write down every byte. A Tamarin model, a Rust test and a future auditor must all read the same document. At minimum, the spec covers the following.

1. **Domain-separation labels.** Use Appendix B as the starting registry. Changing a label is a breaking change (`rules/rust.md`).
The byte-level result of this step is **`docs/spec/shaivra-v1.md`** (draft, 2026-12-02). The items below summarise its decisions; the spec is authoritative.

2. **Fixed-length, labelled inputs (settled: 32 B strands).** `k_cov` is exactly 32 bytes, derived by HKDF over the McEliece shared secret (spec §5.4). It enters the mix as `"shaivra/msg-salt/v1" ∥ u64(ep_cov) ∥ k_cov`, always 47 bytes, with no length field. A covert key therefore always sits at a fixed offset, and two different `(ep_cov, k_cov)` pairs can never encode to the same bytes. This is the defence against ambiguous encoding. `k_dr` and `k_spqr` are 32 bytes in libsignal (`rust/protocol/src/ratchet.rs`, `ratchet/keys.rs`).
3. **The mix (settled: message-key layer).** libsignal derives message keys as `HKDF(salt = k_spqr, ikm = seed, "WhisperMessageKeys")` (`ratchet/keys.rs`, `derive_keys`). Shaivra replaces only the salt, and only when a covert key is active (spec §4.2):
   ```
   salt = k_spqr                                                    if k_cov = ⊥   (byte-identical to libsignal)
   salt = HMAC(k_spqr or 0^32, "shaivra/msg-salt/v1" ∥ u64(ep_cov) ∥ k_cov)   otherwise
   ```
   Root and chain keys are untouched, so the Triple Ratchet stays unchanged, as `goal.md` requires. The trade-off: the covert strand protects message keys only while it is active, and does not heal the root chain.
4. **Key agreement without a header field.** Covert keys are chosen by bounded trial decryption against libsignal's existing MAC: the active key, then at most one pending key. Once active, there is no downgrade to ⊥ (spec §4.3, §5.5).
5. **The covert epoch payload** (336 B; spec §5.3 and §6). `xc` commits to both visible directions' hash chains *with their message counts* and to the covert chain. Each side checks the peer's `xc` against its own records at those counts, so reordering and loss cannot cause a false clone alarm (Step 6).
6. **The claims list.** Spec §9 registers claims C1–C8 and the gate that tests each one. Spec §10 lists every deviation from YOLO, with its reason.

**Gate 0:** the spec has no "TBD" in any byte layout, and every [CLAIM] is mapped to a step.

---

## 4. Step 1 (P0) — Prove the combiner cannot hurt the visible lane

**This is the first kill gate.** If a malicious `k_cov` can weaken the Triple Ratchet, stop the project (`goal.md`).

### 4.1 What exactly to prove

Write the property in two forms, because neither one covers it alone.

**(a) Symbolic (Tamarin 1.12 or ProVerif).** Model `k_cov` as **adversary-chosen**: the attacker supplies it, possibly as a function of everything it has seen. Then prove:

- **L1 Secrecy preservation:** for every adversary-chosen `k_cov`, a message key is secret whenever its `seed` is secret *or* its `k_spqr` is secret. This is spec claim C1.
- **L2 PCS preservation:** after a full state compromise, one honest DR round trip or one honest SPQR epoch restores secrecy of later message keys, exactly as in the unmodified Triple Ratchet.
- **L3 No input confusion:** two different `(ep_cov, k_cov)` pairs, or ⊥ and any present key, never yield the same salt input. This tests item 2's encoding.
- **L4 Epoch binding and no downgrade:** a replayed or rolled-back covert key yields different message keys. After activation, a receiver never accepts a message under `k_cov = ⊥` (spec §4.3).
- **Sanity lemmas:** every rule is reachable (an `exists-trace` lemma per step). Without these, a model that proves L1 by never running is useless.

Starting points, all in the corpus or linked:

- Signal's SPQR design was modelled in **ProVerif** by Cryspen ([Cryspen post](https://cryspen.com/post/signal-spqr-verification/)). If those models are available, extend them with a third ikm input instead of starting from zero.
- `2609.11882` built Tamarin models of Signal and WhatsApp that a runtime monitor checks against real executions. Reuse its rule structure for the Double Ratchet part.
- A 2026 ProVerif analysis of the Double Ratchet found forward-secrecy attacks automatically ([Oxford MRG](https://mrg.cs.ox.ac.uk/publications/automated-formal-analysis-of-signals-double-ratchet-attacks-fixes-and-security-proofs/main.pdf)). Check your DR model against those attacks before trusting it.
- Tamarin's latest release is 1.12.0 (March 2026) ([releases](https://www.github.com/tamarin-prover/tamarin-prover/releases)).

**(b) Computational write-up.** A symbolic model treats HKDF as a perfect hash, so it **cannot** see the real risk. The real risk is whether HMAC stays a PRF in its *message* input when part of that input is adversarial. Write a two-page argument:

- **When `k_spqr` is secret,** `salt = HMAC(k_spqr, …)` is a PRF output whatever `k_cov` is. HKDF then proceeds exactly as in libsignal, with a pseudorandom salt.
- **When only `seed` is secret,** `HKDF-Extract(salt, seed)` is HMAC keyed through its *message* input by `seed`. This is the **dual-PRF** assumption. The salt may be adversarial, but it is chosen without knowledge of `seed`. Concatenation followed by HKDF-Extract is the hybrid-KEM combiner whose security under the dual-PRF assumption on HMAC was proven by Bindel et al. ([discussion](https://arxiv.org/pdf/2611.21528)). The dual-PRF property of HMAC was itself only rigorously established in 2023 ([draft-wang-cfrg-key-combiners](https://www.ietf.org/archive/id/draft-wang-cfrg-key-combiners-01.txt)).
- **When only `k_cov` is secret** (claim C2), HMAC keyed by a known `s0` must still be a PRF through its message input. This is again the dual-PRF assumption, applied to a fixed 47-byte input with the key at a fixed offset (item 2).
- State the gaps honestly: these arguments assume the salt is independent of `seed`, and that the dual-PRF assumption holds for HMAC-SHA-256. Write both down.

### 4.2 Deliverables

```
proofs/
  shaivra_combiner.spthy    # Tamarin, or .pv for ProVerif
  README.md                 # how to run, expected lemma output, runtime
  computational.md          # the dual-PRF argument in (b)
```

**Gate 1:** L1–L4 and all sanity lemmas are verified. The computational argument has been reviewed by someone other than its author. Log the exact Tamarin/ProVerif version and run time in `src/state/log.md`.

**If L1 or L2 fails:** read the counterexample trace. If an encoding change fixes it, change Step 0 and re-run. If the failure comes from the fourth strand itself, **stop**. That is the first kill criterion in `goal.md`.

---

## 5. Step 2 (P2a) — Measure capacity and determinism first

**This is a kill gate, and it needs no cryptography.** Run it alongside Step 1.

### 5.1 Determinism: can two machines reproduce the same distribution?

White-box provably secure steganography needs both parties to compute **bit-identical next-token distributions**. The list-decoding scheme (`2604.21394`) says outright that "tokenisation or numerical mismatches would break synchronisation". GPU inference is usually not batch-invariant: changing the batch shape changes the reduction order and therefore the logits. Batch-invariant kernels exist but cost throughput ([survey of fixes](https://arxiv.org/pdf/2609.25624); [SGLang deterministic mode](https://sgl-project.github.io/_sources/advanced_features/deterministic_inference.md)). One integer-only inference paper reports exact int32 logits ([NeurIPS 2026](https://neurips.cc/virtual/2026/178970)). I found no evidence either way that llama.cpp's CPU or CUDA paths are batch-invariant, and upgrading llama.cpp versions can change token sequences.

Procedure:

1. Pin one open-weights model file by SHA-256, one inference build, one quantisation, CPU only, a fixed thread count and batch size 1.
2. On two different machines, generate 10⁴ prompts × 200 tokens. Hash every logit vector.
3. **Gate 2a:** 100% of logit hashes match, *or* switch to a black-box scheme (§5.2, row 2), which needs only a shared seed and the text.

### 5.2 Capacity: does one covert epoch fit in a week?

The payload is **336 B** (Appendix A). After the payload AEAD, per-chunk encryption and RaptorQ's 4-byte packet ID, the embedded cost per covert epoch is `2·⌈352/T⌉ × (T + 40)` bytes at rate ½, where T is the symbol size (spec §7.2). That is about **6,912 bits** at T = 176 and **9,984 bits** at T = 64. The figure of 5,376 bits used earlier ignored that overhead, and is only a lower bound. The kill criterion is one epoch per week.

| Scheme (corpus) | Published rate | Tokens needed per epoch | Notes |
|---|---|---|---|
| List-decoding PSS (`2604.21394`) | Approaches the mean token entropy H bits/token; F1 of a steganalyser ≈ 50% | ≈ (6,912 to 9,984) / H. **H is unmeasured for your carrier.** | White-box. Needs Gate 2a. |
| Feedback coding, BAM (`2609.24994`) | 8 bits in about 50 tokens, 0–0.1% error | ≈ 43,000–62,000 tokens | Black-box: shared seed only. 6–30% slower than ArcMark. |
| Seed channel (`2606.09135`) | 32 bits per generation, recovered from about 300 tokens with a known prompt | about 168 generations | No sampler change. The payload must already be uniform-looking ciphertext. |

Procedure:

1. Collect a realistic carrier corpus: the kinds of text the user really generates (replies, summaries, commit messages). Do not use synthetic high-temperature prose.
2. Measure the per-token entropy H on that corpus with the pinned model.
3. Compute weekly capacity = H × (tokens the user really generates per week) × (fraction of the time the user would accept assisted text).

**Gate 2b:** measured weekly capacity ≥ the embedded cost per epoch for the chosen T (≥ 6,912 bits), with margin. **If not:** shrink the payload (drop SQIsign and authenticate with a MAC keyed from the visible lane, giving 136 B) and re-measure. If even that fails, the avenue shrinks to "covert PSK refresh" (`analysis/02-avenue.md` §3).

---

## 6. Step 3 (P1) — The SCKA lane state machine

**Input:** the frozen spec. **Output:** `crates/shaivra-core/src/lane/` (after D1).

### 6.1 Shape

Reuse the SCKA interface from the ML-KEM Braid spec without changes (`signal-mlkem-braid`), so proofs and intuitions carry over. Keep the carrier abstract:

```rust
/// Moves opaque, already-encrypted chunks. Knows nothing about keys.
pub trait Carrier {
    fn send(&mut self, chunk: &Chunk) -> Result<(), CarrierError>;
    fn poll(&mut self) -> Result<Vec<Chunk>, CarrierError>;
}

/// The covert SCKA, as in the braid spec: Send / Receive, keys only at epoch boundaries.
pub struct Lane<K: Kem, S: LaneSigner> { /* private state, Zeroizing secrets */ }

impl<K: Kem, S: LaneSigner> Lane<K, S> {
    pub fn send(&mut self, rng: &mut impl CryptoRng) -> Result<Outbound, LaneError>;
    pub fn receive(&mut self, chunk: Chunk) -> Result<Option<EpochKey>, LaneError>;
}
```

Rules from `rules/rust.md` that bite here:

- `Epoch(u64)` and `Chunk(Vec<u8>)` are newtypes.
- `EpochKey` lives in `Zeroizing`, with no `Clone` and no derived `Debug`.
- Compare `xc` values with `subtle::ConstantTimeEq`.
- Every failure is a typed `LaneError`. Nothing panics on peer input.

### 6.2 Build order (TDD)

1. **Fakes first, named as fakes.** `#[cfg(test)] struct FakeKem` and `FakeSigner` must be visibly non-cryptographic (for example, `ct = epoch.to_be_bytes()`), so nobody mistakes them for real crypto (`AGENTS.md` hard stop).
2. **Property tests (`proptest`)** over random schedules of send, drop, duplicate and reorder:
   - *Agreement:* when both sides emit a key for epoch e, the keys are equal.
   - *Monotonicity:* epochs are strictly increasing. An old chunk never rolls an epoch back.
   - *Uniqueness:* no two epochs yield the same key.
   - *Liveness:* when loss is below the fountain code's overhead, every epoch eventually completes.
3. **Erasure coding:** wrap the payload with `raptorq` (RFC 6330, Apache-2.0). Reconstruction succeeds with probability 1 − 1/256^(h+1) after K + h packets ([raptorq docs](https://docs.rs/crate/raptorq/latest)). Pick the overhead h from Step 2's measured loss rate.
4. **Real KEM:** swap `FakeKem` for Classic McEliece 348864. The public key (261,120 B) is sent **once per rotation period inside the visible session** (spec §5.1). Its authenticity is the session's own, which is classical. YOLO's ML-DSA signature is dropped, because Signal has no ML-DSA identity key to verify it against (spec §10, D-3). Only the 96 B ciphertext travels covertly.
5. **Real lane signature:** SQIsign `p324_3` through `shaivra-sqisign-sys` (D4). The clone's `api.h` gives an 83 B public key and a 200 B signature. Test against the KAT files in `the-sqisign/KAT`. SQIsign is a NIST additional-signatures **round-3** candidate, not a standard ([NIST, May 2026](https://www.nist.gov/news-events/news/2026/05/nine-candidates-advance-third-round-additional-digital-signatures-pqc)). Keep it behind the `LaneSigner` trait so it can be replaced.

**Gate 3:** 100% of the property tests pass on ≥ 10⁵ random schedules with real primitives. The KAT tests pass. `cargo clippy -D warnings` is clean.

---

## 7. Step 4 (P2b) — The stego codec

**Input:** the scheme chosen by Step 2. **Output:** `crates/shaivra-stego/`.

1. **Encrypt before you embed.** The embedded bits must already be pseudorandom. `2606.09135` notes that its "perfect security" argument assumes a uniform seed. Derive the stego key per spec §7.1, from both parties' rotation secrets plus an optional *shared* twin-PUF secret. A local-only PUF cannot be used, because the peer could not compute it (spec §10, D-2). Encrypt every chunk, header included, under an AEAD with a random nonce, as in spec §7.2.
2. **Implement the codec as a `Carrier`**, so Step 3's property tests run unchanged over real cover text.
3. **Harness:** run inference out of process (the pinned model from Step 2), and give the codec only token distributions or token IDs. That keeps model code out of the trusted core.
4. **Measure real throughput:** bits per token, decode error rate, and time per epoch, on the carrier corpus from Step 2.

**Gate 4:** the lane's property tests pass over the real codec. The decode error per epoch is below the fountain code's tolerance. Measured capacity meets Gate 2b.

---

## 8. Step 5 (P3) — Hedged entropy

**Output:** `crates/shaivra-core/src/hedge/`.

### 8.1 Sources

```rust
pub trait EntropySource {
    /// Returns bytes plus the *claimed* min-entropy in bits. Claims are audited in tests.
    fn draw(&mut self, n: usize) -> Result<(Zeroizing<Vec<u8>>, MinEntropyBits), EntropyError>;
}
```

There are three sources: `getrandom` (OS), `HKDF(state, "shaivra/hedge/v1")`, and a `DeviceShare` slot. The slot holds a PUF response when hardware exists, and otherwise a TEE-sealed secret. The TEE secret is weaker: it can be cloned by an attacker who compromises the TEE.

### 8.2 The extractor (D6: HKDF-Extract to start)

The leftover hash lemma bounds in `2603.04493` and `2611.33270` apply to **universal hash families**. `2611.33270` shows the bound is tight up to a constant for 4-universal families. D6 chose the second option below for now. The first is kept for reference:

- **Toeplitz hashing (information-theoretic).** No audited Rust crate was found. The `randextract` reference library provides test vectors, and its authors found a real bug in a deployed Toeplitz implementation ([randextract](https://arxiv.org/pdf/2506.00124)). FFT-accelerated Toeplitz hashing has leaked keys through power analysis, so use the plain O(n·m) constant-time matrix product. This is an in-repo primitive and needs explicit sign-off under `rules/rust.md`.
- **HKDF-Extract (computational) — chosen.** Uses an audited crate. You lose the information-theoretic bound and argue with HMAC as a randomness extractor instead. Write that argument down in `proofs/computational.md` next to the combiner argument.

### 8.3 A flaw in the YOLO claim, and the fix chosen

YOLO §5 says the output is uniform "as long as *any one* source holds enough min-entropy". With a **public, fixed seed** `s`, that is false against A1. A subverted RNG shim that knows `s` can choose its output to bias `Ext_s`, because seeded extractors require the source to be independent of the seed. With D6's HKDF-Extract, the public salt plays the role of `s`. Three fixes were considered:

- (a) Derive `s` per session from a source the shim cannot see, and prove that independence.
- **(b) Chosen (2026-12-02).** Apply the extractor only to the honest-by-assumption sources, and combine its output with the OS RNG through a computational combiner.
- (c) Downgrade the claim to "uniform if the OS RNG is not adversarial and *some* source has entropy".

**Construction under (b):**

```
k_int = HKDF-Extract(salt = "shaivra/hedge/v1", ikm = HKDF(state, "shaivra/hedge/v1") ∥ device_share)
r     = HKDF-Expand(HKDF-Extract(salt = k_int, ikm = OS_RNG(32 B)), info = "shaivra/hedge/v1" ∥ purpose, L)
```

This has the same structure as the root combiner, and it gets the same two-case argument:

- **OS RNG subverted, internal sources healthy.** `k_int` is secret and uniform. The shim cannot see the state or the device share, so it cannot choose its output as a function of `k_int`. HMAC keyed by `k_int` is a PRF, so `r` is pseudorandom whatever the shim returns.
- **Internal sources compromised (stolen state, no device share), OS RNG healthy.** Security rests on HMAC as a dual PRF, keyed through `ikm` by the fresh OS randomness.

**[CLAIM]**, to be argued in `proofs/computational.md`: `r` is pseudorandom if *either* (the OS RNG is healthy) *or* (the device share is secret *and* the shim has no access to it).

What (b) does **not** give: protection when the OS RNG is subverted *and* the attacker holds the device share. Also, the state-derived input adds no fresh entropy after a full state compromise, which is why the device share matters.

### 8.4 Fault injection

Reproduce the Entropy Attack Suite from `2611.32024` against all three strands:

- an early-boot deterministic window (the DRBG is a function of a b-bit seed);
- an RNG-path shim that replaces RNG output with a 16-bit LCG.

That paper found Hamming-weight checks look normal *even when the key was fully recoverable*. So test by **recovering keys from transcripts**, not with statistical tests.

**Gate 5:** with any single source failed, transcript-based recovery finds no key in 10⁴ runs. With all sources failed, the session **refuses to start** (fail closed) rather than proceeding.

---

## 9. Step 6 (P4) — Quad combiner and clone tripwire

1. **Simulation first.** Build a Triple-Ratchet-shaped harness in `shaivra-core` from the `spqr` crate's SCKA plus a DR model. D2 (AGPL) allows this. Integration with production libsignal comes later and is optional.
2. **Message-key mix:** implement spec §4.2–§4.3 exactly: the salt mix, bounded trial decryption and no downgrade. Its unit tests are lemmas L3–L4, re-expressed as byte-level tests, plus a test that with `k_cov = ⊥` the message keys are byte-identical to libsignal's.
3. **Tripwire:** each side keeps a ring buffer of `(ep_vis, tip_vis)`. On receiving a covert epoch, look up the peer's claimed `ep_vis` and compare `xc` in constant time.
   - A **match** confirms the epoch.
   - A **mismatch** raises `CLONE_SUSPECTED` and forces full re-initialisation.
   - An **unknown** `ep_vis` (too old, or not yet seen) is buffered, never treated as a mismatch.
4. **Simulate the cloner (A4):** fork a device's full state mid-session and let the clone send one visible message.

**Gate 6:**
- Clone injection is detected within one covert epoch in 100% of 10⁴ simulations.
- **Zero** false alarms under the random loss and reorder schedules from Step 3. A tripwire that fires on packet loss is a denial-of-service lever.
- An attacker who can only *drop* covert traffic can delay detection but cannot trigger it.

---

## 10. Step 7 (P5) — Try to break it

Pre-register ε, δ and the sample sizes in `src/state/log.md` **before** running anything.

| Attack | Method (corpus) | Pass condition |
|---|---|---|
| Stego detection | Steganographic gap Δ = I_rec − I_sen with a trusted Sentinel model of comparable capability (`2602.23163`). Also run a paraphraser. | Normalised gap ≤ ε at N = 10⁴ |
| Carrier statistics | Neural distinguisher on cover vs normal text (`2606.10692` recipe) | AUC ≤ 0.5 + δ |
| In-context leakage | Arbitrary-cipher probes on the generating model (`2609.09553`) | The model does not reproduce the stego mapping |
| Entropy | Step 5's suite, re-run on the integrated system | As Gate 5 |
| Combiner | Step 1's models, re-run against the *implemented* encodings | As Gate 1 |

`2602.23163` warns that a weaker Sentinel can produce *negative* gaps. Use a Sentinel at least as capable as the generator, or the test passes vacuously.

**Gate 7 (kill):** every row passes. If stego detection fails, the "unseen" property is dead. The lane may survive as a second PQ healing path, but stop calling it covert.

---

## 11. Step 8 — Wire into the CLI

Do this only after Gates 1, 3, 5 and 6 pass. Under D7, the CLI drives a **session ratchet with a state file and peer identity**. Under D1, that session and backend code lives in `cli/src/` and calls the core crates.

1. Implement `Backend` for the real session type in a new module under `cli/src/`. Write the failing `#[cfg(test)]` test first.
   - **Session state file:** encrypted at rest, written atomically (temp file then rename), and refused if its version or peer identity does not match.
   - **Peer identity:** load it from the state file and bind it into the session. An unknown or changed peer identity is an error, never a silent re-key.
2. `is_available()` returns `true` only when every required component initialised successfully. Any initialisation error keeps it `false`. **Never** fall back to plaintext or a debug key.
3. Map each new error to a documented exit code. Error messages must not include key material.
4. Run `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings` and `cargo test --workspace`. The acceptance suite in `cli/tests/` belongs to the lead. Do not edit it to make your change pass.

---

## 12. Kill criteria, collected

| Criterion | Tested at | Action |
|---|---|---|
| The combiner lets a malicious `k_cov` weaken the visible lane | Gate 1 | **Stop** |
| Capacity < 336 B per week on a realistic carrier | Gate 2b / 4 | Shrink to a 136 B payload; if that fails, covert PSK refresh only |
| No deterministic inference path and black-box capacity too low | Gate 2a + 2b | Stop the covert lane |
| An LLM auditor detects the carrier | Gate 7 | Drop the "unseen" claim |
| Without a device share, no PCS benefit over SPQR | Step 6 analysis | Ship only with hardware, or stop |

---

## Appendix A — Byte budget (verified against local clones)

| Item | Bytes | Source |
|---|---:|---|
| Classic McEliece 348864 public key | 261,120 | `research/repos/PQClean/crypto_kem/mceliece348864/clean/api.h` |
| Classic McEliece 348864 ciphertext | 96 | same |
| Classic McEliece 348864 shared secret | 32 | same |
| SQIsign `p324_3` public key / signature | 83 / 200 | `research/repos/the-sqisign/src/nistapi/p324_3/api.h` |
| SQIsign `p500_27` / `p664_17` signature | 306 / 406 | same directory |
| Epoch counter | 8 | spec |
| Cross-lane commitment `xc` | 32 | spec (SHA-256) |
| **Covert payload per epoch** | **336** | 96 + 200 + 8 + 32 |
| Encrypted payload (AEAD tag) | 352 | spec §7.2 |
| Embedded per epoch, rate ½: `2·⌈352/T⌉ × (T + 40)` | 864 (T = 176) to 1,248 (T = 64) | spec §7.2; Step 2 |
| Payload without SQIsign (MAC instead) | 136 | Step 2 fallback |

## Appendix B — Domain-separation registry (v1)

| Label | Used for |
|---|---|
| `shaivra/msg-salt/v1` | Message-key salt mix (spec §4.2) |
| `shaivra/cov-key/v1` | 32 B covert strand key (spec §5.4) |
| `shaivra/xc/v1` | Cross-lane commitment (spec §6) |
| `shaivra/tip/v1` | Transcript hash chains (spec §6) |
| `shaivra/lane-sig/v1` | Prefix of the SQIsign-signed message (spec §5.3) |
| `shaivra/lane-keys/v1` | Lane-key announcement (spec §5.1) |
| `shaivra/stego/v1` | Stego key (spec §7.1) |
| `shaivra/payload/v1` | Payload and chunk AEAD (spec §7.2) |
| `shaivra/hedge/v1` | Hedged entropy (spec §8, §8.3 here) |

`shaivra/root/v1` from earlier drafts is retired: Shaivra no longer touches the root key.

## Appendix C — Dependency shortlist (as settled in §2)

| Need | Crate | Licence | Assurance | Caveat |
|---|---|---|---|---|
| ML-KEM, ML-DSA | `libcrux-ml-kem`, `libcrux-ml-dsa` | Apache-2.0 | hax/F\* verified | Chosen (D5). Pin exact versions from crates.io |
| McEliece | `classic-mceliece-rust` 3.1.x | MIT | Passes the C reference KATs; no audit found | Audit gap recorded (D3); never `pqcrypto-*` |
| SQIsign | `shaivra-sqisign-sys` (FFI to the-sqisign) | Apache-2.0 | Reference C, round-3 candidate | The only `unsafe` crate |
| SCKA reference | `spqr` | **AGPL-3.0-only** | hax/F\* CI for panic-freedom | Allowed: D2 chose AGPL-3.0 |
| Fountain code | `raptorq` 2.x | Apache-2.0 | RFC 6330 | — |
| KDF, hash, AEAD | `hkdf`, `sha2`, `chacha20poly1305` | MIT/Apache | RustCrypto | `hkdf` is also the extractor (D6) |
| Secret hygiene | `zeroize`, `subtle`, `getrandom` | MIT/Apache | — | Required by `rules/rust.md` |
| Property tests | `proptest` | MIT/Apache | — | dev-dependency only |

## References

Corpus digests are in `research/*/processed/`, cited by arXiv id or slug above.

External sources used for this guide:
- [Cryspen — Helping secure Signal's post-quantum transition](https://cryspen.com/post/signal-spqr-verification/)
- [Signal — SPQR blog](https://signal.org/blog/spqr/)
- [SPQR README (mirror)](https://remotebranch.eu/Stowage/SparsePostQuantumRatchet/raw/branch/main/README.md)
- [Automated formal analysis of Signal's Double Ratchet](https://mrg.cs.ox.ac.uk/publications/automated-formal-analysis-of-signals-double-ratchet-attacks-fixes-and-security-proofs/main.pdf)
- [Tamarin releases](https://www.github.com/tamarin-prover/tamarin-prover/releases)
- [X-Wing hybrid KEM draft](https://datatracker.ietf.org/doc/html/draft-connolly-cfrg-xwing-kem)
- [draft-wang-cfrg-key-combiners](https://www.ietf.org/archive/id/draft-wang-cfrg-key-combiners-01.txt)
- [Hybrid ML-KEM for Wi-Fi (HKDF-concat as a dual-PRF combiner)](https://arxiv.org/pdf/2611.21528)
- [Mitigating LLM inference nondeterminism across GPUs](https://arxiv.org/pdf/2609.25624)
- [SGLang deterministic inference](https://sgl-project.github.io/_sources/advanced_features/deterministic_inference.md)
- [Integer-only LLM inference](https://neurips.cc/virtual/2026/178970)
- [classic-mceliece-rust](https://docs.rs/classic-mceliece-rust) · [RUSTSEC-2026-0167](https://rustsec.org/advisories/RUSTSEC-2026-0167)
- [CVE-2026-24850 (RustCrypto ml-dsa)](https://nvd.nist.gov/vuln/detail/CVE-2026-24850)
- [raptorq](https://docs.rs/crate/raptorq/latest)
- [randextract](https://arxiv.org/pdf/2506.00124)
- [NIST — nine candidates advance to round 3](https://www.nist.gov/news-events/news/2026/05/nine-candidates-advance-third-round-additional-digital-signatures-pqc)
