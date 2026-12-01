# YOLO — the Shaivra Quad Ratchet

_Take the Triple Ratchet, add a fourth strand that is unseen, device-anchored and entropy-hedged, and see what breaks. This is a design sketch, not a proof. Everything marked **[CLAIM]** needs a reduction before anyone trusts it. Basically, this is what Claude Opus 5.5 designates as a hail mary of encryption based on the 110 papers digested and direction from other repositories.

Take all of this lightly. We will end up with a cli tool for encrypting data in a novel way. The same thing we do every day pinky - try and take over the world 😝

---

## 0. One sentence

**Shaivra** runs Signal's Triple Ratchet unchanged on the visible channel. Next to it runs a **covert SCKA lane**: Classic McEliece ciphertexts and SQIsign signatures, erasure-coded and hidden in LLM-generated cover text. Its secrets are extracted with a leftover-hash extractor over hedged entropy plus a PUF share, and then folded into the root key as a **fourth ratchet strand**. Cross-lane transcript commitments turn silent state cloning into detectable divergence.

```
 visible lane  ─ DR (X25519) ─┐
                ─ SPQR (ML-KEM braid) ─┼─► HKDF combiner ─► root ─► chain ─► AEAD
 covert  lane  ─ McEliece SCKA (stego) ┘        ▲
                                                │
          hedged entropy:  Ext_seed( OS_RNG ∥ ratchet_state ∥ PUF(c) )
```

## 1. Threat model, upgraded

The adversary can do everything the Signal model allows (an active network, plus full state compromise at chosen times), **and also**:

- **A1 Entropy-failing endpoints**, as in APQKE-DR: low-entropy boot, subverted RNG path.
- **A2 Correlated hybrid failure**: one event (e.g. an implementation bug class) breaks X25519 *and* ML-KEM together.
- **A3 Censor / auditor**: wants to know *whether* key agreement is happening, not just what the key is.
- **A4 Silent cloner**: copies device state and then stays active without being noticed.

It **cannot**:
- clone the PUF,
- watch *every* carrier platform, *and* hold the PUF share at the same time.

## 2. Components and where each one comes from

| Strand / part | Source in corpus | Role |
|---|---|---|
| S1 DR | libsignal `double_ratchet.rs`, vodozemac `olm` | Classical PCS every round trip |
| S2 SPQR | `signal-mlkem-braid.md`, `spqr` crate | PQ PCS every epoch, visible |
| **S3 Covert SCKA** | braid state machine + McEliece (libcrux-psq, PQClean `mceliece348864`) | PQ PCS on a separate, independent clock, hidden carrier |
| Stego codec | list-decoding PSS 2604.21394 (white-box); feedback coding 2609.24994 (black-box fallback) | Hide chunks in text |
| Lane signature | SQIsign (the-sqisign `p324_3`: 83 B public key / 200 B signature) | Authenticate covert epochs within the capacity budget |
| Extractor | tightened leftover hash lemma 2603.04493 / 2611.33270 | Provable min-entropy → key |
| Device anchor | twin optical PUF key agreement 2607.04936 (secure sketch + privacy amplification) | A share that cannot be cloned in software |
| Undetectability metric | steganographic gap 2602.23163 | Falsifiable "unseen" |
| Quantum upgrade slot | certified deletion 2610.03590, unclonable encryption 2607.28561 / 2608.17629 | Replace the PUF anchor when hardware exists |

## 3. The covert lane (S3) in detail

### 3.1 Key material

- **Visible setup, once per rotation period (weeks).** Bob publishes a McEliece-348864 public key (261 120 B) over the *visible* Triple Ratchet channel, authenticated with ML-DSA. The visible lane is high-bandwidth, so this cost is fine there.
- **Covert epoch.** Alice encapsulates to Bob's key, producing a 96 B ciphertext and a 32 B secret, and signs `(epoch ∥ ct ∥ H(visible_transcript_tip))` with SQIsign (200 B).
- **Payload per covert epoch:** 96 + 200 + 8 (epoch) + 32 (cross-commit) = **336 B ≈ 2 688 bits** before erasure coding. With rate-½ fountain coding that is about **5.4 kbit of cover-text capacity**.

### 3.2 Stego carrier

- Chunks are embedded with a **keyed** list-decoding PSS. The stego key is `K_stego = HKDF(root_k ∥ PUF_share, "shaivra/stego/v1" ∥ epoch)`.
- Cover text comes from the user's real, ordinary generated content: drafted replies, summaries, commit messages, posted on any channel the peer reads. No special-purpose cover traffic is generated.
- **Capacity bet [CLAIM]:** at ~1–3 bits per token for high-entropy prompts, one covert epoch needs ~2–5 k tokens. That is a few days of normal assistant-mediated writing. The covert lane heals on a scale of *days*, by design.

### 3.3 State machine

S3 reuses the SCKA interface from the braid spec unchanged:

```
Send(state)       → (chunk, sending_epoch, output_key?)
Receive(state, c) → (receiving_epoch, output_key?)
```

There is one addition. Each epoch carries `xc = H(visible_tip ∥ covert_tip)`, and each side checks the peer's `xc` against its own view.

## 4. The combiner (where the Quad Ratchet happens)

At every visible root step:

```
k_dr   = DR output                     (per round trip)
k_spqr = latest SPQR epoch key          (or ⊥)
k_cov  = latest covert epoch key        (or ⊥)
rk'    = HKDF( salt = rk,
               ikm  = k_dr ∥ k_spqr ∥ k_cov ∥ len-prefixes,
               info = "shaivra/root/v1" ∥ ep_spqr ∥ ep_cov )
```

- `⊥` is encoded as a fixed-length zero string with its own length tag. That way a missing strand can never be confused with a present one.
- **[CLAIM] Monotonicity:** if k_cov is adversarial (fully controlled), rk' is no weaker than the plain Triple Ratchet. This is the dual-PRF / concat-KDF argument Signal uses for PQXDH, extended to one more input. **Prove this first. If it fails, stop.**
- The covert epoch counter is *bound into the info string*, so a replayed or rolled-back covert key changes the derivation visibly.

## 5. Hedged entropy (answering B1/B2)

Every random draw in all three strands goes through:

```
r = Ext_s( OS_RNG(λ) ∥ HKDF(state, "shaivra/hedge") ∥ PUF_response(c_epoch) )
```

- `Ext_s` is a seeded universal hash (Toeplitz), chosen because the leftover-hash bounds in 2603.04493 / 2611.33270 apply to universal families directly. The seed `s` is public and fixed per installation.
- **Entropy budget [CLAIM]:** the output is ε-close to uniform as long as *any one* source holds ≥ λ + 2 log(1/ε) bits of min-entropy against the adversary. This turns A1 from "fatal" into "fine unless every source fails at the same time". A2 now needs a correlated failure across RNG, state *and* physics.
- Without a PUF (most phones today), the PUF slot is replaced by a TEE-sealed counter-mode secret. That is weaker (it can be cloned with TEE compromise) but the interface stays the same.

## 6. Clone tripwire (answering B3/A4)

Classical state can always be copied. What can be made detectable is a clone *acting*.

- The visible lane commits to covert tips, and the covert lane commits to visible tips.
- A cloner who injects on the visible lane, using stolen DR/SPQR state, produces a visible tip that the true device never saw. The next covert `xc` from the honest device mismatches, and both peers raise **CLONE_SUSPECTED** and force full re-initialisation.
- Escaping detection requires the cloner to also suppress or forge covert epochs. Forging needs the SQIsign key (in state, so obtainable) **and** `K_stego` (needs the PUF share, so not obtainable) **and** the ability to see and suppress the carrier platform.
- **Quantum upgrade slot:** when practical, replace the PUF share with a certified-deletion or unclonable-encryption wrapper on `K_stego`'s seed (2610.03590, 2607.28561). B3 then becomes an information-theoretic guarantee instead of a hardware assumption. The interface is defined now so the swap is local.

## 7. Group extension (answering B5)

For groups, each member's covert lane carries `H(MLS epoch_authenticator)`, or for sender-key groups `H(sorted message-id set for poll/decision)`. Diverging views (*Send and Pretend*) become detectable out of band within one covert epoch. Polls and decisions can be marked "covert-confirmed" only after every member's commitment matches.

## 8. Attack harness (the ML-cryptanalysis cluster, aimed inward)

| Attack | Tool | Pass condition |
|---|---|---|
| Stego detection | Frontier LLM auditor + paraphraser, scored with the steganographic gap (2602.23163) | Gap ≤ ε at N = 10⁴ samples |
| Black-box carrier statistics | Neural distinguisher (2606.10692 recipe) on cover text versus normal text | AUC ≤ 0.5 + δ |
| Cipher-in-the-model leakage | Arbitrary-cipher jailbreak probes (2609.09553) on the generating model | The model does not learn or reproduce the stego mapping from context |
| Entropy failure | APQKE-DR Entropy Attack Suite (2611.32024) applied to all three strands | No key collision or predictability while ≥ 1 source is healthy |
| Combiner | Tamarin/ProVerif model of §4 with an adversarial `k_cov` | Triple-Ratchet secrecy and PCS lemmas still hold |

## 9. Explicitly rejected

- **Chaos maps and reservoir computing as primitives** (2603.20937, 2605.21118, 2601.01916). They have no hardness reduction. They could at most serve as a *cover-text source*, never as a key source.
- **Exotic algebra as a KEM** (braid, operad, Clifford, tropical). The corpus records them being broken (2611.10134, 2609.17732). Revisit only when a reduction exists.
- **QKD in the critical path.** The MDI-QKD insecurity result (2607.01989) and the correlated-failure model say to keep it as an optional extra strand, if at all.

## 10. Build plan (bun, top-level `shaivra/`, not under `research/`)

| Phase | Deliverable | Gate |
|---|---|---|
| P0 | Formal model of the §4 combiner (Tamarin) | Monotonicity lemma proven, or the project stops |
| P1 | `shaivra/lane/`: SCKA state machine over an abstract `Carrier` interface, with in-memory carrier and property tests (epoch agreement, uniqueness, ordering) | 100% of SCKA correctness properties pass under random loss and reorder |
| P2 | `shaivra/stego/`: list-decoding PSS codec against a local open-weights model, plus a capacity benchmark | Measured bits/token; kill criterion from file 02 §4 |
| P3 | `shaivra/hedge/`: Toeplitz extractor + entropy-source plumbing + APQKE-DR fault injection | Keys stay uniform under single-source failure |
| P4 | Quad combiner wired to libsignal via FFI (or a TS port for research only) + clone tripwire | Clone injection detected within 1 covert epoch in simulation |
| P5 | Auditor harness (§8) | Stego gap ≤ ε |

Primitives (McEliece, SQIsign, ML-KEM, ML-DSA) come from the vendored libraries (libcrux, PQClean, the-sqisign) through bindings. **None are re-implemented.**

## 11. How this dies

1. The combiner monotonicity proof fails, meaning a malicious covert key *can* hurt the visible lane.
2. Real carrier capacity is below ~336 B per week.
3. LLM auditors detect the carrier.
4. Without a PUF, the stolen-state attacker trial-decodes everything, and the result is "SPQR with extra steps".

If all four survive, the result is a messaging ratchet with **three independent PCS clocks, entropy-failure tolerance with a number attached, detectable cloning, and an existence-deniable PQ healing path**. No repo in the corpus has any two of those together.
