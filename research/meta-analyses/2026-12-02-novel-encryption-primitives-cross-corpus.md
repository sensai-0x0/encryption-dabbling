---
research_question: "What novel encryption primitives could combine insights across all three corpus areas?"
corpus:
  - 2601.14926, 2601.20917, 2601.21966, 2602.17307, 2603.00544, 2603.16735, 2603.21694,
    2603.22109, 2605.15774, 2605.17412, 2606.26486, 2607.27510, 2608.13008, 2608.24447,
    2609.01326, 2609.11882, 2609.18275, 2609.35053, 2610.23078, 2610.33185, 2610.37061,
    2611.06124, 2611.16244, 2611.22732, 2611.27909, 2611.28552, 2611.31335, 2611.32024,
    2611.39984
  - 2602.02689, 2602.23163, 2603.04493, 2603.08916, 2603.28085, 2604.16174, 2604.21394,
    2605.04352, 2606.09135, 2606.10692, 2607.01989, 2607.04936, 2607.28561, 2608.05736,
    2608.11187, 2608.17629, 2609.24994, 2609.28900, 2609.40289, 2610.03590, 2611.05985,
    2611.07413, 2611.33270
  - 2601.03465, 2601.05922, 2601.07511, 2601.18287, 2601.20979, 2602.09882, 2602.22414,
    2603.09899, 2604.17864, 2605.17505, 2606.18920, 2606.31601, 2607.14624, 2607.25552,
    2607.26241, 2608.02478, 2608.02494, 2608.03564, 2608.06826, 2608.12664, 2609.02764,
    2609.17732, 2609.21612, 2609.22018, 2610.21488, 2610.30921, 2611.04336, 2611.10134,
    2611.32605, 2611.34835
  - signal-x3dh, signal-pqxdh, signal-double-ratchet, signal-mlkem-braid, signal-sesame,
    signal-xeddsa, matrix-olm, matrix-megolm, arxiv-2408.12743-matrix-reloaded,
    matrix-vodozemac-audit-least-authority, apple-imessage-pq3-formal-analysis,
    nist-fips-203-ml-kem, nist-fips-204-ml-dsa, nist-fips-205-slh-dsa,
    noise-protocol-framework, rfc9420-mls, rfc9750-mls-architecture
excluded:
  - 2601.01916: speculative thermodynamic reservoir computing, no security model
  - 2603.20937: heuristic chaotic cipher, no proofs
  - 2605.21118: data-identified chaotic maps, heuristic cipher
  - 2608.13948: pure AVX-512 implementation optimization
  - 2610.10992: narrow side-channel finding (ML-DSA hint weight)
  - 2610.30383: fault-injection analysis only
  - 2611.36380: usability study, not construction
  - 2609.09553: LLM jailbreak via cipher, not a cryptographic construction
  - 2605.03551: tropical-semiring systems reduce to simpler structure — negative result, not a construction
  - 2608.00636: Clifford algebra "double lock" cipher with no security analysis
depth: "deep"
date: "2026-12-02"
papers_included: 99
papers_excluded: 10
---

# Research Question

What novel encryption primitives could combine insights from the mathematics corpus
(isogenies, lattices, codes, non-standard algebra), the cryptology corpus (protocols,
primitives, formal methods), and the ancillary corpus (quantum, ML/LLM, physical)?

## Corpus

99 papers included, 10 excluded. Full lists in frontmatter; excluded papers stated there
with one-line reasons.

---

## Key Findings

### Converging Evidence

**1. Rank and dimension gaps appear in both witness encryption and code-based cryptography.**

Hair and Sahai (2609.18275) proved that homogeneous MinRank is NP-hard to approximate
within a (log m)^c factor, under randomised reductions. MinRank asks whether a linear
space of matrices contains a rank-one matrix uvᵀ with v ∈ {0,1}^m, or whether every
nonzero matrix in it has large rank. From this gap they built the first unconditional
WE in the prime-order generic-group model, with quasi-polynomial security bounds.
Tse, Vanjani and Vesely (2611.28552) built Praxis *directly* on that rank-gap template,
so it is not an independent result. Praxis has a 7.88 GiB ciphertext, encryption in
2^{34.2} and decryption in 2^{33.0} base-field multiplications at 100-bit security, and
Lean 4 proofs of correctness and extraction at those parameters.

A loosely analogous *dimension* gap appears in code-based cryptography. Gu, Zhu and Zhang
(2604.17864) showed that the Schur squares of Hyperderivative Reed–Solomon (HRS) codes
reach the generic random-code dimension t(t+1)/2, but only in restricted parameter
regimes (for example p ≥ t = 2s and r ≥ t + 1). In those regimes the classical
Schur-square distinguisher used against GRS-based McEliece does not apply.

These are related ideas, not the same object. The corpus does not show that a MinRank
gap and a Schur-square dimension gap reduce to each other. Treat a "code-based witness
encryption" combining them as a hypothesis to test (Direction 1), not a consequence of
these results.

**2. The p^{1/3} isogeny attack is now fully unconditional.**

Wesołowski's heuristic p^{1/3+o(1)} attack on the endomorphism-ring and isogeny
problems was made unconditional in 2026 by two independent papers, by different routes.
Delgado (2609.22018) proved that a Las Vegas algorithm returns a non-scalar endomorphism
of any supersingular E/F_{p²} in expected time and memory p^{1/3+o(1)}. The new
ingredient is a collision bound showing that the relevant (d,+1)-structures do not
concentrate on a few curves. Ouyang, Wei and Xu (2610.21488) proved that Heuristic W
holds in the logarithmic sense the attack needs, up to polylogarithmic factors, for u
in a stated range. Heuristic W says the smoothness probability of the least-degree
isogeny to the Frobenius conjugate is approximated by the Dickman function. Their
analysis uses Brandt operators and counts of connection isogenies. The bound
δ_E ≤ ⌊(p/2)^{1/3}⌋ on that least degree comes from Aubry, Oyono and Vincent
(2607.14624).

Parameters justified against generic p^{1/2} attacks should be re-checked against
p^{1/3+o(1)}. The POKEx analysis (2608.06826) discusses the Castryck–Decru line of
attacks but not this bound.

**3. Unclonable quantum encryption for arbitrary classical messages is now statistically
secure and efficient.**

Three 2026 papers form a tight chain. The uncloneable bit exists unconditionally
(2603.08916): Haar-random encoding with advantage ≤ 1/2 + O(d^{−1/8}). Efficient Clifford
encoding extends this optimally to arbitrary messages (2607.28561): the Clifford scheme
achieves cd(Q_{C_n,m}) ≤ 1/2 + 1/(2√{2^{n−m+1}}), matching the lower bound, one-time
and unconditionally. Constant-rate certified deletion (2610.03590) uses BB84-based weak
quantum sources to compile certified deletion into *any* all-or-nothing scheme, achieving
rate 1−ε for messages longer than λ. Together: (i) a ciphertext cannot be simultaneously
decrypted by two parties even after key release, and (ii) a certificate proving it was
deleted is classically verifiable. The classical messaging stack (Signal, MLS) has no
equivalent; both FS and PCS delete key material, but neither provides a verifiable
receipt proving deletion occurred.

**4. Provable SVP bounds moved toward the heuristic ones.**

Several 2026 papers tightened *provable* worst-case SVP algorithms:
- **Hhan (2608.02478):** time 2^{0.6039n+o(n)} classically and 2^{0.5411n+o(n)}
  quantumly, in space 2^{0.5n+o(n)}, improving on the 2^{n+o(n)} discrete Gaussian
  sampling algorithm of Aggarwal–Dadush–Regev–Stephens-Davidowitz.
- **Hhan (2609.02764), the same author:** exact SVP in 2^{n/2+o(n)} time and space,
  via a q-ary coset difference tree.
- **Gao, Han and Hu (2611.04336):** broke the 2^{n/2} barrier with Gaussian difference
  dynamics. Shifted discrete Gaussian sampling at width σ ≥ αη (above the smoothing
  parameter) takes (3/2)^{n/2+o(n)} time on arbitrary lattices, matching the heuristic
  BDGL sieve exponents.
- **Feng, Gao and Liu (2609.21612):** in polynomial space, improved on Kannan's
  n^{n/(2e)+o(n)} (Hanrot–Stehlé analysis) to n^{n/(4e)+o(n)}.

On the hardness side, Wan (2608.12664) proved that Euclidean GapSVP is NP-hard to
approximate within any constant factor under *deterministic* reductions. Earlier
constant-factor results needed randomised reductions.

The combined message: sieve-level costs are increasingly backed by proofs, not only
heuristics. Security margins should be stated against the best provable classical and
quantum bounds, not only heuristic estimates. Seven of these mathematics papers report
using GPT-class tools to find or check results (see Pattern 2).

**5. Protocol-level gaps in deployed messaging systems are structural and unaddressed.**

Gegenhuber, Grefner et al. (2607.27510) showed all major E2EE messengers — WhatsApp,
Signal, iMessage, Threema — fail every form of transcript consistency (TC). A malicious
group member can show different messages to different participants without server
detection. All four vendors acknowledged the reports. Meta, Apple and Threema announced
no protocol-level TC change. Signal said TC is not currently an explicit security goal,
but that its group-chat redesign may bring it into scope.
Formal verification of Signal Desktop and WhatsApp Web (2609.11882) revealed that
WhatsApp performs DH ratchet steps less frequently (read receipts are server-side, not
ratcheted), so post-compromise recovery may be slower on comparable user activity. The
MLS architecture RFC (rfc9750-mls-architecture) itself states no deniability claim, no
insider-replay protection, and no post-quantum cipher suite. Signal's ML-KEM Braid
(signal-mlkem-braid) is in progress for post-quantum continuous key agreement, but MLS
has not standardized any PQ cipher suite.

**6. Non-standard algebraic platforms fail systematically as stand-alone hard problems,
but succeed as building blocks inside proven frameworks.**

- **Operads.** Bernardelli (2611.10134) reduced all four Gaynullina–Tronin operad
  protocols to interpolation or division problems over the centralizer of the public
  operations, and showed the authentication protocol as stated accepts every prover.
- **Word problem.** Fink (2607.26241) trained a model that recovers the Wagner–Magyarik
  hidden bit with near-100% accuracy for noise words up to length 1000. Its geodesic-length
  prediction on BS(1,2) reaches 80.30% overall accuracy, below the 99% stated in the
  paper's own introduction.
- **Braid groups.** In Lin and Han's Mihailova-subgroup braid-group key exchange
  (2601.18287), recovering a conjugator modulo the centre suffices.
- **LINEture.** Its security turns on a verification barrier in its equations, not on
  key-space size (2601.03465).

The common failure mode: the attacker's real task is easier than the claimed hard
problem. By contrast, Spinel (2602.09882) replaces only the hash inside the
SPHINCS+/SLH-DSA framework with an expander walk on SL_n(F_p), keeping the framework's
proofs. That costs about 1000× in signing cycles. In this pattern algebraic hardness is
a building block, not the foundation.

**7. LLM covert channels are strong and hard to detect; LLMs add little to symmetric
cryptanalysis.**

- **Codetta (2609.28900):** LLM agents can collude through messages argued to be
  indistinguishable from honest outputs, even when the receiver cannot reproduce the
  sender's model or prompt. Its "keyless" claim relies on random-oracle modelling and on
  a common public draft model. Correctness of its key exchange is empirical: bounds over
  100,000 simulated sessions, not a proof.
- **Seed channel (2606.09135):** carries 32 bits per generation by encoding the payload
  as the sampler's PRNG seed, with no change to weights, sampling code or output
  distribution. The authors note the payload must itself look uniform.
- **Feedback coding (2609.24994):** extends provably secure LLM steganography to a
  receiver that sees only text and a shared seed.
- **Neural distinguishers (2606.10692):** LLM-based distinguishers for symmetric ciphers
  are generally no better than ResNet baselines.

The asymmetry is that LLMs strengthen covert channels much more than they strengthen
symmetric cryptanalysis.

---

### Divergences & Contradictions

**Lattice ideal-structure attacks: how much margin remains?**

Cui, Li and Zhuang (2601.07511) extended Pan et al.'s EUROCRYPT 2021 results on exact
shortest-vector lengths in prime ideals of power-of-two cyclotomic rings. Pan et al.
covered p ≡ ±3 (mod 8); this paper adds further residue classes (for example
p ≡ 7, 9 (mod 16)) using generalised Pell equations. 2602.22414 notes that certain ideal
lattices admit exp(Õ(√m))-approximate SVP algorithms, while proposing SA lattices as a
family with worst-case reductions.

The sharpest tension is 2605.17412. This is a single-author preprint, Part IV of a
series, claiming a polynomial-time quantum attack on ML-KEM with γ ≤ 21 (median),
against q/2 = 1664.5 for ML-KEM-1024. The paper itself says "not all results in this
series are unconditional". It relies on Monte-Carlo simulation for tail bounds and
reports no implementation on real instances. The step it would need verified, Module-LWE
key recovery treated as approximate Module-SVP, would contradict the security of the
NIST standards. The corpus contains no independent assessment. Treat it as a flagged,
unverified risk that argues for algebraic agility, not as an established break.

**Code-based security: broken families versus surviving ones.**

AG codes on elliptic curves are broken (2609.17732), and linearized Reed-Solomon codes
have polynomial-time full structure recovery (2611.34835). Yet HRS codes resist the
Schur-square distinguisher in restricted parameter regimes (2604.17864). The survey
2606.31601 covers CROSS (restricted syndrome decoding), LESS (Hamming-metric code
equivalence) and MEDS (rank-metric code equivalence) as NIST additional-signature
candidates. It cautions that the concrete security of their underlying problems still
needs study. The divergence is not
in the security model but in which code families the attacks reach. Code-based schemes
are not uniformly broken; they are separated into vulnerable families (algebraic
structure exploitable by automorphism/filtration/σ-sum attacks) and resistant ones
(HRS, random-like codes with restricted errors). The design principle — mask structure
that breaks both Schur filtration and σ-sum invariants — is stated but not yet fully
implemented.

**Quantum advantages: information-theoretic primitives versus classical-assumption
composition.**

The unclonable-encryption line (2603.08916, 2607.28561, 2610.03590) achieves
information-theoretic security for copy-resistance and certified deletion. Quantum key
exchange from quantum money (2611.05985) achieves everlasting security from an assumption
weaker than OWFs. Yet bridging these quantum primitives to classical cryptographic
protocols is nontrivial. Quantum one-time programs for deterministic functionalities are
impossible because of gentle-measurement attacks (prior work cited in 2603.00544, which
studies the best possible achievable notions). 2611.07413 shows there is no fully
black-box reduction from post-quantum iO plus injective OWFs (and hence from PKE, OT and
similar primitives) to quantum-hard NP ∩ coNP problems. That result concerns *where
structured hardness can come from*. It does not by itself rule out black-box security
proofs for hybrid protocols. The practical tension is narrower: the quantum primitives
give information-theoretic guarantees, but they need quantum channels and storage that
classical messaging stacks do not have.

**Steganography: covert channels as a security threat versus as an encryption primitive.**

The empirical literature (2606.09135, 2609.28900, 2609.24994) treats LLM-based covert
channels as a security threat to multi-agent systems. The cryptographic literature
(2604.21394, 2602.23163) treats them as a novel encryption mechanism: provably secure
steganography via list decoding (2604.21394) achieves computational indistinguishability
against chosen-hiddentext attacks, and 2602.23163 provides a decision-theoretic
framework for detecting when model outputs are steganographic. These are
simultaneously opposite views of the same phenomenon. The constructive interpretation
enables covert key agreement; the defensive interpretation demands steganalysis.

---

### Research Gaps

**Gap 1: No PQ, transcript-consistent, deniable group messaging standard.**
MLS (rfc9420-mls) has no PQ cipher suite, no deniability claim, and no insider-replay
protection (rfc9750-mls-architecture). Signal's ML-KEM Braid addresses pairwise PQ
ratcheting, but transcript consistency for groups (2607.27510) remains an explicitly
unresolved design challenge. Building a group protocol that achieves TC + deniability +
PQ is a named open problem after the Send-and-Pretend results.

**Gap 2: Threshold isogeny signatures are unexplored.**
TALUS (2603.22109) and 2601.20917 achieved threshold ML-DSA; SEC (2611.16244) gives
everywhere-short secret sharing for lattices. SQInstructor (2603.09899) generalised
SQIsign with level structures, and the (3,3)-isogeny efficiency work (2601.05922) makes
higher-dimensional isogenies more practical. No paper in the corpus proposes threshold
isogeny signatures. That is a notable gap given SQIsign's size advantage. The repo's
SQIsign build (`research/repos/the-sqisign`, `p324_3`) has 200 B signatures and 83 B
public keys, against 3,309 B ML-DSA-65 signatures (nist-fips-204-ml-dsa).

**Gap 3: SA lattices have no cryptosystem yet, and may not give smaller keys.**
Simultaneous-approximation lattices (2602.22414) have worst-case reductions from general
SVP, SIVP and CVP, but the paper gives no cryptosystem, average-case distribution or
concrete parameters. Its own optimality result shows the integer inflation of the
reduction cannot be reduced much without implying subexponential approximation
algorithms. The entries it produces have bit-length on the order of n² log n, and the
author notes the result does *not* guarantee smaller keys than general lattices at equal
security. The open question is whether a useful *average-case* SA distribution exists.
Note: the genus formulas of 2608.03564 apply to CM ideal lattices and do not transfer to
SA lattices.

**Gap 4: Efficient unclonable encryption for classical messages needs bridging.**
The unclonable one-time Clifford scheme (2607.28561) encodes classical messages in
quantum states. For use in classical messaging (Signal, MLS) the quantum states must
be transmitted over a quantum channel and stored until decryption, which is not currently
deployed. The bridge to purely classical protocols would require either bounded quantum
storage or hardware PUFs (as 2608.11187 did for bit commitment), adding a physical
assumption.

**Gap 5: MLS cipher-suite roadmap for post-quantum is absent from the standard.**
FIPS 203 (nist-fips-203-ml-kem) is standardized. Hybrid PQXDH for two-party Signal is
deployed. But rfc9420-mls lists only classical cipher suites (X25519, P-256, etc.) and
the architecture RFC (rfc9750-mls-architecture) contains no PQ roadmap. The unverified
ML-KEM quantum-attack claim (2605.17412) is a further argument for algorithm agility in
any PQ suite.

**Gap 6: Programmable mix networks with PQ security and hidden services.**
OmniSphinx (2608.13008) made mix packet formats programmable. NymHS (2609.01326)
added bidirectional receiver anonymity via POTP and replier-anonymous SURBs.
Signal's ML-KEM Braid (signal-mlkem-braid) added PQ ratcheting. No paper in the corpus
integrates all three into a PQ-secure, metadata-private, bidirectionally anonymous
messaging architecture. This is a composition gap rather than a theoretical one.

**Gap 7: Privacy amplification with tight bounds lacks efficient constant-time
implementations.**
The sharp one-shot bounds (2611.33270) proved the quantum leftover hash lemma tight to
a constant factor under 4-universal hashing. The companion paper (2603.04493) provided
improved smooth-entropy bounds. Both are purely information-theoretic. No paper in the
corpus discusses implementations of privacy amplification that are (a) constant-time
against side-channel attacks and (b) parameterized at the new tighter bounds. This is
relevant for any QKD or PUF-based key agreement (2607.04936, 2603.28085).

---

### Chronological Arc

The 2026 corpus arrives after FIPS 203, 204 and 205 were published in August 2024
(nist-fips-203-ml-kem, nist-fips-204-ml-dsa, nist-fips-205-slh-dsa). It shows the field
doing three things at once.

First, **building on and probing the new standards**. TALUS (2603.22109) and 2601.20917
deliver threshold signing that outputs standard FIPS 204 signatures. The unverified
quantum-attack claim on Module-LWE (2605.17412) keeps ideal-structure exploitation on
the agenda. Implementation-level papers on ML-DSA hint weight and NTT fault attacks
exist in the corpus but were excluded from this synthesis as out of scope.

Second, **maturing second-wave primitives** that were theoretical in 2024 and are
becoming concrete in 2026. Witness encryption moved from "existence under broken
assumptions" to "first unconditional construction" (2609.18275) to "7.88 GiB practical
implementation with Lean proofs" (2611.28552) in rapid succession. Unclonable encryption
completed its arc from "is a single uncloneable bit possible?" (answered in
2603.08916) to "efficient arbitrary-length one-time encryption" (2607.28561) to
"constant-rate certified deletion for any all-or-nothing scheme" (2610.03590), all in
the same year. CKKS functional bootstrapping reached millisecond latency on GPUs
(2611.31335). Discrete-CKKS on a consumer RTX 4090 took 2.30 ms for 64 Boolean values.
Regular bootstrapping of 16,384 slots took 4.82 ms on a workstation RTX PRO 6000. This
narrows the latency gap with CGGI-style schemes.

Third, **the algebraic attack landscape sharpened**:
- The p^{1/3} isogeny attack became unconditional (2609.22018, 2610.21488).
- McEliece on elliptic AG codes and linearized Reed–Solomon codes received
  polynomial-time structural attacks (2609.17732, 2611.34835).
- The Wagner–Magyarik word-problem cryptosystem fell to a learned model (2607.26241).
- Operad cryptography reduced to interpolation (2611.10134).

The designs that look healthier rest on proven reductions or proven frameworks: HRS codes
in their stated regimes, SQIsign with level structures, and Spinel's hash-in-SPHINCS+.
SA lattices were not attacked, but they have no instantiation to attack yet.

---

### Methodological Patterns

**Pattern 1: Gap arguments as a template.**
The WE papers (2609.18275, 2611.28552) use a MinRank rank gap built with moment-matrix
techniques. The HRS work (2604.17864) computes a Schur-square dimension. Both use
"structured instances look generic" gap arguments, but they are different techniques on
different objects. The corpus does not show them to be the same.

**Pattern 2: AI-assisted mathematical work is appearing in the corpus.**
The witness-encryption paper (2609.18275) states that its main results "were discovered
by Codex / ChatGPT 6 Astra Ultra". The Frobenius-conjugate smoothness paper (2610.21488)
says the authors used "ChatGPT-5.6 Sol" to help develop arguments, which they then
verified. In all, seven mathematics papers report GPT-class assistance: 2608.02478,
2608.12664, 2609.02764, 2609.21612, 2610.21488, 2611.04336 and 2611.32605. In
cryptology, 2611.06124 reports that ChatGPT combined two author drafts into one proof.
Each paper states the results were human-verified. The pattern raises the bar for
independent checking of new results.

**Pattern 3: Tamarin/ProVerif formal verification is becoming a quality baseline.**
Signal Desktop and WhatsApp Web are runtime-monitored against their Tamarin models
(2609.11882). The Matrix cryptographic suite receives a mechanized ProVerif analysis
(arxiv-2408.12743-matrix-reloaded). The PQ3 iMessage design is fully Tamarin-verified
(apple-imessage-pq3-formal-analysis). On the theory side, the post-quantum proof papers
pay explicit attention to the quantum adversary model. 2602.17307 analyses the Fischlin
transform in the QROM. 2610.33185 and 2611.06124 replace classical rewinding with
quantum rewinding to get plain-model results from one-way permutations. The pattern: 2026 papers building new protocols
provide machine-checkable proofs or face the implicit expectation of formal verification.
This means novel primitives need to come with a Tamarin/ProVerif model or a Lean proof.

**Pattern 4: Physical assumptions are re-entering classical cryptography.**
The PUF-based bit commitment paper (2608.11187) constructs statistically secure
commitment and strong coin flipping from an asymmetric hybrid locked PUF. The protocol
still exchanges BB84-encoded quantum states; the PUF supplies the extra physical
assumption that sidesteps Mayers–Lo–Chau. Its unforgeability is assumed from prior work,
not re-proved. The twin-PUF paper
(2607.04936) analyses key agreement from co-fabricated optical fingerprints, in
simulation and against a passive adversary only. The
reservoir-computing paper (2601.01916, excluded on heuristic grounds) explores ASICs
as physical entropy sources. Physical assumptions are second-class citizens in classical
crypto but first-class in quantum crypto; the 2026 papers suggest a bridge direction.

---

## Synthesis

### Six Novel Primitive Directions Supported by Cross-Corpus Evidence

**Direction 1: Witness encryption to code-based statements (hypothesis).**
Praxis (2611.28552) encrypts to any NP statement written as a Boolean quadratic system
over F_q. In its instantiation that statement is a Groth16 verifier, which fixes the
cost (N ≈ 2^{18.6} unknowns, 7.88 GiB). A code-based statement ("I know a low-weight
codeword in this HRS code") is also NP. It might give a much smaller system than a
universal verifier.

Open points the corpus does not settle:
- whether such a system is smaller in practice;
- whether HRS structure (2604.17864, Schur-square resistance only in restricted regimes)
  leaks anything to a WE adversary;
- re-doing Praxis's Lean proofs, which cover its specific parameters only, for the new
  instance.

This is a research hypothesis, not a direction the 2026 results already enable.

**Direction 2: Unclonable epoch keys for group messaging (Unclonable encryption + MLS
key schedule + certified deletion).**
MLS (rfc9420-mls) derives epoch secrets that govern an entire epoch's encryption. The
unclonable one-time Clifford scheme (2607.28561) encodes a classical message so two
parties cannot both recover it even after key release. Constant-rate certified deletion
(2610.03590) lets a party publish a classical certificate proving it destroyed its copy.
The design: wrap each MLS epoch secret in an uncloneable quantum encoding before
distributing it. A departing member that provides a valid deletion certificate is
verifiably removed — not just trusted to delete. This converts MLS's "applications
SHOULD evict offline members" (a policy) into "departed members CAN prove deletion"
(a cryptographic guarantee). The gap is a quantum channel for the epoch-key distribution
step, but that channel need not carry the bulk message traffic — only the epoch-key
handshake (a brief interactive step at Commit time).

**Direction 3: An average-case SA lattice problem (open question).**
SA lattices (2602.22414) are described by n+1 integers and have deterministic,
dimension- and gap-preserving worst-case reductions from SVP, SIVP and CVP. But the
reductions inflate integers to bit-length on the order of n² log n, and the author's
optimality result says this cannot be improved much without subexponential
approximation algorithms. The paper explicitly does not claim smaller keys than general
lattices.

The direction is therefore a question, not a construction: is there an average-case SA
distribution (an LWE- or SIS-style problem) with a worst-case connection and keys
competitive with ML-KEM? Separately, the genus formulas of 2608.03564 help a designer
check *CM ideal-lattice* LIP instances, for example in Hawk-style schemes. They do not
apply to SA lattices.

**Direction 4: Threshold isogeny signatures (SQInstructor + SEC + Deuring correspondence).**
SQInstructor (2603.09899) generalised SQIsign with arbitrary level structures and
sublattice constraints on the response isogeny, without changing the Deuring-correspondence
verification. SEC (2611.16244) gives everywhere-short ramp secret sharing over
Z-modules: bounded secrets give bounded shares, with exact integer reconstruction and
publicly computable coefficient bounds. Its privacy is not information-theoretic.
TALUS (2603.22109) showed threshold ML-DSA can emit stock FIPS 204 signatures, reducing
for a bounded number of signatures per key to ML-DSA's own assumptions. Combining, as a
conjecture: a t-of-n threshold signing protocol for SQIsign where:
(i) each signer holds a share of the secret quaternion-ideal data (whether SEC-style
Z-module sharing applies to it is unexamined);
(ii) a committee generates the response isogeny jointly via a distributed version
of the IdealToIsogeny procedure; and (iii) the resulting signature is a valid stock
SQIsign signature, verifiable without knowledge of the threshold. The main open problem
is a distributed IdealToIsogeny, which requires distributing the quaternion side of
the computation — a research gap within reach given the TALUS blueprint.

**Direction 5: Programmable PQ anonymous messaging (OmniSphinx + NymHS + ML-KEM
Braid).**
OmniSphinx (2608.13008) embeds per-hop mix programs in Sphinx headers, so a single mix
network supports all existing and future mix formats. NymHS (2609.01326) adds
bidirectional anonymity via POTP payload encryption and replier-anonymous SURBs,
eliminating the two single-mixnode-attack vulnerabilities. Signal's ML-KEM Braid
(signal-mlkem-braid) adds post-quantum ratcheting that remains bandwidth-feasible through
incremental KEM usage. Combining: a mix packet format where each hop's program includes
an ML-KEM decapsulation step, so the ratchet key material is onion-encrypted to each
mix node's quantum-safe key rather than relying on classical DH. NymHS's POTP is the
length-preserving payload encryption (x ⊕ PRG(k)) the reply path already uses.
OmniSphinx's information-flow analysis is a method for checking that a composed program
does not create linkability; it has only been demonstrated on the Sphinx emulation. If
built and checked, the result would be a PQ, receiver-anonymous, metadata-hiding
asynchronous channel. Costs to expect:
- OmniSphinx emulation of Sphinx adds 33% header size and about 90 µs per hop.
- If one header size must fit every format (β = 1545 B), worst-case packet growth is 61%
  on a 2 KiB payload.
- ML-KEM ciphertexts (1,088 B for ML-KEM-768) per hop add more.

**Direction 6: Covert re-keying over LLM text (stego carrier + SCKA + privacy
amplification).**
This is the direction `goal.md` and `docs/IMPLEMENTATION.md` pursue. It is *not*
keyless key establishment. The provably secure schemes need a shared stego key:
list-decoding PSS (2604.21394) uses a shared PRG key, and feedback coding (2609.24994)
a shared 128-bit seed. The seed channel (2606.09135) carries only 32 bits per
generation. What the corpus does support is *re-keying* an already-keyed session
through cover text:
- Embed KEM ciphertexts with a keyed PSS scheme.
- Mix the result into a ratchet.
- Use leftover-hash privacy amplification (2603.04493, 2611.33270) to account for
  entropy.

Constraints from the papers:
- **Capacity.** The list-decoding scheme's per-token lower bound is
  (1 − K/|m*|)(H − √(λ/2N)/ln 2), approaching the mean token entropy H. Feedback coding
  moves 8 bits in about 50 tokens.
- **Payload size.** An ML-KEM-768 ciphertext is 1,088 B, versus 96 B for Classic
  McEliece 348864. That is why the repo's design sends McEliece ciphertexts covertly.
- **Synchronisation.** White-box schemes require identical model distributions on both
  sides; numerical mismatches break decoding.
- **Detectability.** Undetectability must be measured, for example with the
  steganographic gap (2602.23163), not assumed. No security claim beyond the underlying
  stego scheme's indistinguishability and the KEM's security follows from the corpus.

### Cross-Cutting Conclusions

The six directions share a structural feature: they all combine a **mathematical
result** (rank gap, SA-lattice reductions, isogeny p^{1/3} bound, information-theoretic
privacy amplification), a **protocol pattern** from the deployed messaging corpus
(MLS epoch secrets, SQIsign response generation, mix programs, session key derivation),
and an **ancillary technique** (quantum encoding, optical PUFs, LLM covert channels,
quantum money). None of them reduces to a single-domain result.

The cross-corpus synthesis also shows a gap between models and deployments. In the same
year that quantum primitives with attestable properties matured (certified deletion,
unclonable encryption), studies of deployed protocols found behaviour their models do
not describe:
- WhatsApp Web ratchets DH less often than Signal Desktop (2609.11882). The authors show
  no attack from this.
- No major messenger provides transcript consistency (2607.27510).

Novel encryption must
close the gap between the theoretical model and the deployed system, not just improve
the model in isolation. The formal-verification toolchain — Tamarin, ProVerif, Lean —
is now mature enough to serve as a constraint on design, as apple-imessage-pq3-formal-
analysis demonstrated.

None of the six is ready to build as a primitive. By readiness:

1. **Direction 6 (covert re-keying)** composes only standardised or candidate primitives
   with published stego schemes. It can be killed or confirmed cheaply by measuring
   carrier capacity and determinism. This is the path `goal.md` takes.
2. **Threshold isogeny signatures (Direction 4)** have the most valuable payoff: 200 B
   signatures in the repo's SQIsign build. Their main obstacle, a distributed
   IdealToIsogeny, is unsolved.
3. **Directions 1 and 3** are open research questions. The SA-lattice direction in
   particular should not be presented as a key-size win (2602.22414).
4. **Directions 2 and 5** depend on quantum channels or on a large integration effort.

---

## Suggested Next Steps

1. **Measure covert-lane capacity and determinism (Direction 6).** Follow Steps 1–2 of
   `docs/IMPLEMENTATION.md`:
   - check that two machines produce bit-identical next-token distributions, which
     white-box schemes require (2604.21394);
   - measure per-token entropy on a realistic carrier;
   - compare against the 336 B-per-week kill criterion in `goal.md`.

   In parallel, investigate whether SA lattices (2602.22414) admit an average-case
   problem with competitive key sizes. That is a theory question, not a build task.

2. **Model transcript consistency for MLS in Tamarin.** The gap identified in
   (2607.27510) and acknowledged in (rfc9750-mls-architecture) has no machine-checked
   model. Building an MLS TC model in Tamarin (following the Signal verification method
   of 2609.11882) would produce: (a) a verified impossibility result showing TC is
   unachievable in the current Sender Key protocol without the Send-and-Pretend mitigations,
   and (b) a minimal change specification that achieves STC. Seed the model from the
   `matrix-spec` repo in `research/repos/matrix-spec`.

3. **Test the code-based WE hypothesis on paper first.** Write a code-based NP
   statement (a low-weight codeword in an HRS code, 2604.17864) as a Boolean quadratic
   system and count its unknowns N. Compare with Praxis's universal Groth16 verifier
   (N ≈ 2^{18.6}, 2611.28552). Praxis's ciphertext size grows with N, so a much smaller
   N is the first sign the idea is worth pursuing.

4. **Re-evaluate isogeny scheme parameters against p^{1/3}.** The unconditional
   p^{1/3+o(1)} bounds from (2609.22018, 2610.21488) must be applied to SQIsign
   parameter sets at NIST levels I, III and V. The SQInstructor's level-structure
   generalizations (2603.09899) may admit parameters that push the constant in p^{1/3}
   higher; the goal is to quantify the gap between p^{1/3} and p^{1/2} at the actual
   recommended parameters, and determine whether level structures restore security margin.

5. **Build a threat model for multi-agent AI systems using the steganalysis framework.**
   The decision-theoretic steganography framework (2602.23163) defines formally when an
   LLM output can be detected as steganographic. Apply this to the attack scenarios
   in (2609.28900) and (2609.24994) to produce a threshold: beyond what statistical
   test sensitivity level are the Codetta and feedback-coding covert channels detectable?
   This directly informs whether the covert re-keying direction (Direction 6) is
   deployable, or whether a capable auditor model detects it.

---

## Revision note (2026-12-02)

Corrected after a claim-by-claim check against the digests in `research/*/processed/`:
- **Author attributions** fixed for 2604.17864, 2608.02478, 2609.21612, 2610.21488 and
  2611.04336. 2608.02478 and 2609.02764 are by the same author, so they are not
  independent.
- **Numbers** fixed: Praxis costs, the OmniSphinx overhead (33%, not 60%), SQIsign size
  (200 B, from the local build) and ML-DSA-65 size (3,309 B).
- **Technical claims** fixed:
  - Delgado's method, and the direction of the DGS width condition.
  - The word-problem result, MEDS/MinRank, and the PUF commitment (it uses quantum
    states).
  - The scope of 2611.07413, and the CKKS hardware.
  - SEC's reconstruction property, and the QROM claim.
- **Unsourced statements** removed: the community reception of 2605.17412, the
  "100-byte keys" figure, and the 2^{0.265n} heuristic.
- **Excluded papers** are no longer cited as evidence.
- **Directions 1, 3 and 6** rewritten. The SA-lattice/genus-certificate combination does
  not hold, and the covert channel is re-keying, not keyless.
- **Final recommendation** revised to match.

meta-analysis complete: research/meta-analyses/2026-12-02-novel-encryption-primitives-cross-corpus.md
