# 02 — Proposed avenue: use the ancillary corpus as a sidechain into the ratchet

_Builds on `01-core-of-modern-encryption.md`. The ancillary papers are weighted heavily on purpose. The core cryptology corpus describes where the field already is; the ancillary corpus describes adjacent fields whose tools no one has wired into the ratchet yet._

## 1. Scoring the ancillary clusters

Each cluster is scored against the blind spots B1–B6 from file 01. **Fit** asks whether it attacks a blind spot. **Deployability** asks whether it can run on a phone today. **Novelty** asks whether anyone in the corpus has already combined it with a messaging ratchet.

| Cluster (papers) | Blind spots hit | Fit | Deployable | Novelty | Verdict |
|---|---|:-:|:-:|:-:|---|
| **LLM steganography**: list-decoding PSS 2604.21394, seed stego 2606.09135, feedback coding 2609.24994, Codetta 2609.28900, decision-theoretic stego 2602.23163 | B4, B6 | ★★★ | ★★★ | ★★★ | **Primary avenue** |
| **Privacy amplification / smooth entropies**: 2603.04493, 2611.33270 | B1, B2 | ★★★ | ★★★ | ★★ | **Primary avenue (supporting)** |
| **Twin optical PUFs / HLPUFs**: 2607.04936, 2608.11187 | B1, B3 | ★★ | ★ (needs hardware) | ★★★ | Secondary: device-bound key share |
| **Unclonable encryption / certified deletion**: 2603.08916, 2607.28561, 2608.17629, 2610.03590, 2611.05985 | B3 | ★★★ | ✗ (needs quantum hardware) | ★★★ | Long-horizon: define the *interface* now |
| **QKD (DI, MDI, all-photonic)**: 2603.28085, 2607.01989, 2604.16174 | B2 | ★ | ✗ | ★ | Mainly a cautionary tale. The MDI-QKD break shows that "untrusted relay" assumptions leak. |
| **ML cryptanalysis**: neural distinguishers 2606.10692, NN extraction 2608.05736, cipher jailbreaks 2609.09553, trapdoor benchmarks 2605.04352, Eidolon 2602.02689 | evaluation | ★★ | ★★★ | ★ | Use as the **attack harness**, not as a primitive |
| **Chaos / reservoir**: cubic flux cipher 2603.20937, SINDy-PI maps 2605.21118, SHA-ASIC reservoir 2601.01916 | none credibly | ✗ | — | — | **Reject as primitives.** These have no reductions. The mathematics corpus shows how exotic-algebra schemes die (operad cryptanalysis 2611.10134, elliptic-code McEliece break 2609.17732). |

## 2. The avenue

> **A Sparse Continuous Key Agreement lane whose chunks travel steganographically inside innocuous generated text. Its keying is hedged by a privacy-amplification extractor and, optionally, by a device-bound PUF share. The lane is mixed into the Triple Ratchet as a fourth input.**

### Why these pieces fit

1. **SPQR already solved the hard part of carrying key agreement over a bad channel.** It handles out-of-order delivery, erasure-coded chunks, epoch ordering, and a long gap between start and key output. Its designers built this for bandwidth limits. A steganographic channel has exactly those properties, only more extreme: bits per *token* instead of kilobytes per *message*.
2. **Provably secure LLM steganography has its main weakness, capacity, where SPQR is strongest.** SPQR does not need high capacity. It needs *eventual* delivery of a few hundred bytes to a few kilobytes per epoch.
3. **Size asymmetry decides the KEM.** Classic McEliece has a 96 B ciphertext and a 261 KB public key. Send the big public key once over the ordinary high-bandwidth encrypted channel, and send the tiny ciphertexts over the covert lane. libcrux-psq already uses McEliece this way for PSK registration. For authentication in the covert lane, **SQIsign** (200 B signature, 83 B public key in this repo's build) is far better than ML-DSA (2 420 B).
4. **B1 and B2 come in through the same door.** The randomness that drives LLM sampling and encapsulation is exactly what APQKE-DR shows to be fragile. The tightened leftover-hash bounds (2603.04493, 2611.33270) give a *quantitative* way to state how much min-entropy each epoch needs, and how much a PUF share or ratchet state contributes, before failure.
5. **Measuring undetectability is now possible.** Classical stego security needs a known cover distribution, which no one has for LLM text. The decision-theoretic "steganographic gap" (2602.23163) defines undetectability *operationally* against an auditor model. That gives a falsifiable metric.

### What the lane actually buys (stated carefully)

| Property | Gained? | Condition |
|---|---|---|
| Undetectability to censors and non-compromised observers | **Yes** | Under the stego scheme's indistinguishability, measured by the stego gap |
| PCS against an attacker who stole *software* state | **Only if** the stego or extractor key includes material the attacker lacks: a PUF share, or a carrier platform the attacker does not watch | Otherwise the stolen state lets them trial-decode the lane |
| Detection of silent cloning (B3, classical approximation) | **Partially** | The visible and covert lanes commit to each other's transcripts. A clone that injects on one lane diverges on the other. |
| Transcript consistency for groups (B5) | **Yes**, if covert-lane commitments include a group transcript hash | It costs capacity |
| Faster PCS than SPQR | **No** | The covert lane is *slower*. It is a second, independent healing path, not a faster one. |

## 3. Research questions, in order

1. **Capacity budget.** For the target carriers (chat replies, commit messages, forum posts) and the list-decoding / feedback-coded schemes, how many bytes per day can one move at stego gap ≤ ε? This decides everything else. If the answer is "less than 200 bytes per day", the McEliece + SQIsign epoch does not fit and the avenue shrinks to "covert PSK refresh".
2. **Combiner soundness.** Mixing a fourth, asynchronously-epoched secret into the Triple Ratchet: does the existing SCKA proof framework (the reference [3] in the braid spec) extend to two independent SCKA lanes with unrelated epoch clocks?
3. **Entropy accounting.** Using measured smooth entropies, how much fresh entropy per epoch must come from each source (OS RNG, PUF response, ratchet state) so that one failing source does not break the epoch key? This is B1 and B2 made quantitative.
4. **Clone tripwire.** What is the smallest cross-lane commitment that detects a state clone with probability ≥ 1 − δ within k epochs?
5. **Adversarial evaluation.** Run the ML-cryptanalysis cluster against the covert lane: LLM auditors as stego detectors, and neural distinguishers on the carrier text.

## 4. Kill criteria

Abandon or shrink the avenue if:
- Measured capacity is below one McEliece ciphertext plus one SQIsign signature (~300 B) per week on a realistic carrier.
- No combiner proof exists that a broken covert lane *cannot reduce* the security of the visible Triple Ratchet. This one is non-negotiable.
- An off-the-shelf LLM auditor reaches a stego gap > ε with < 10⁴ samples on the chosen scheme.
- The PUF-free variant gives no PCS benefit over SPQR alone *and* undetectability is not a requirement for the use case.

The next file, `YOLO.md`, ignores most of this caution and specifies the construction as though it will work.
