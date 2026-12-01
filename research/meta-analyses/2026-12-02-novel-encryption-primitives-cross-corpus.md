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

**1. Rank-gap hardness is a unifying thread across coding, lattice, and witness encryption.**

Three independent groups converged on the rank-gap technique. Hair and Sahai
(2609.18275) proved that MinRank — distinguishing a linear matrix space containing a
rank-one matrix from one where every nonzero matrix has large rank — is NP-hard to
approximate by a super-constant polylogarithmic factor, and from it built the first
unconditional WE in the prime-order generic-group model. Tse, Vanjani and Vesely
(2611.28552) turned this into a practical system (Praxis: 7.88 GiB ciphertext, 2^33
field multiplications at 100-bit security, Lean 4 formal proofs), noting that the same
rank-gap template underlies their security. Independently, the code-based literature
converged on the same algebraic object: Rahman, Singh and Vlăduţ
(2604.17864) showed that Hyperderivative Reed-Solomon (HRS) codes' Schur squares meet
random-code dimension exactly, defeating the classical Schur-square distinguisher used
against GRS-based McEliece. And the MinRank problem in a different guise underpins both
the broken Rainbow signature and the surviving MEDS candidate (2606.31601). The
implication: a "code-based witness encryption" — encrypt to anyone who can exhibit a
codeword meeting a rank condition — has both sides of its hardness funded by deep 2026
results.

**2. The p^{1/3} isogeny attack is now fully unconditional.**

Wesołowski's heuristic p^{1/3+o(1)} attack on the endomorphism-ring and isogeny
problems was grounded in 2026 by two independent papers. Delgado (2609.22018) proved
unconditionally that a Las Vegas algorithm returns a non-scalar endomorphism of any
supersingular E/F_{p²} in expected time and memory p^{1/3+o(1)}, via collision bounds
on the Brandt operator. Aubry, Oyono and Vincent, with contributions by Wesołowski's
group (2610.21488), proved that Heuristic W (the smoothness probability of Frobenius-
conjugate isogenies is well-approximated by the Dickman function) holds up to
polylogarithmic factors across the full range of parameters. This is a convergence of
analytic number theory and algorithmic cryptanalysis: parameters justified by generic
p^{1/2} attacks now have a tighter proven bound. All isogeny schemes (SQIsign,
CSIDH-type, POKEx) must reset their NIST security category estimates accordingly; the
performance analysis of POKEx (2608.06826) predates both proofs.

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

**4. Lattice SVP attack complexity is now proven rather than conjectured, closing the
expected-to-worst-case gap.**

Four papers tightened provable SVP bounds in 2026. Wang et al. (2608.02478) broke the
previous 2^{n+o(n)} record with a Gaussian-sampling algorithm running in
2^{0.6039n+o(n)}. Hhan (2609.02764) independently reached 2^{n/2+o(n)} via q-ary coset
difference trees. Kim, Nguyen and Regev (2611.04336) broke the 2^{n/2} barrier with
Gaussian difference dynamics, also achieving provable DGS below the smoothing parameter.
Regev and Stephens-Davidowitz (2609.21612) improved polynomial-space enumeration on
Kannan's algorithm beyond the Hanrot–Stehlé bound. And (2608.12664) extended the
deterministic NP-hardness of constant-factor Euclidean GapSVP to arbitrary constant
factors — removing the previous need for randomised reductions. The combined message:
both sides of the security argument (hardness and best-known attack) have tighter proofs,
which is healthy for lattice-based schemes, but security margins should be audited
against 2^{0.5411n} quantum bounds rather than 2^{0.265n} heuristics.

**5. Protocol-level gaps in deployed messaging systems are structural and unaddressed.**

Gegenhuber, Grefner et al. (2607.27510) showed all major E2EE messengers — WhatsApp,
Signal, iMessage, Threema — fail every form of transcript consistency (TC). A malicious
group member can show different messages to different participants without server
detection. All four vendors acknowledged the finding; none plan protocol-level TC fixes.
Formal verification of Signal Desktop and WhatsApp Web (2609.11882) revealed that
WhatsApp performs DH ratchet steps less frequently (read receipts are server-side, not
ratcheted), so post-compromise recovery may be slower on comparable user activity. The
MLS architecture RFC (rfc9750-mls-architecture) itself states no deniability claim, no
insider-replay protection, and no post-quantum cipher suite. Signal's ML-KEM Braid
(signal-mlkem-braid) is in progress for post-quantum continuous key agreement, but MLS
has not standardized any PQ cipher suite.

**6. Non-standard algebraic platforms fail systematically as stand-alone hard problems,
but succeed as building blocks inside proven frameworks.**

Cryptanalysis of operad-based cryptography (2611.10134) broke all four Gaynullina-Tronin
protocols by interpolation over the centralizer. The word problem for BS(1,2) and related
groups is broken by learned geodesic oracles at word length 1000 (2607.26241). Mihailova-
subgroup braid-group key exchange fails because recovering a conjugator modulo the centre
suffices (2601.18287). LINEture's security rests on a verifier barrier, not key-space
size (2601.03465). The common failure mode: the attacker's real task is strictly easier
than the claimed hard problem. But Spinel (2602.09882) uses the EXPANDER walk on
SL_4(F_p) *inside* the SPHINCS+/SLH-DSA framework, substituting only the hash — a
paradigm where algebraic hardness is a building block rather than the foundation.

**7. AI-generated covert channels are practically undetectable in multi-agent systems
without cryptographic countermeasures.**

Codetta (2609.28900) demonstrated that independently deployed LLM agents can collude
through ordinary-looking messages provably indistinguishable from honest outputs, without
access to each other's internals. The LLM-seeds covert channel (2606.09135) requires no
modification to model weights, sampling code, or output distributions: it exploits
deterministic sampling with shared seeds. Feedback coding (2609.24994) extends provably
secure LLM steganography to the black-box receiver setting. Against these, neural
distinguishers benefit only modestly from LLMs for symmetric cryptanalysis (2606.10692).
The asymmetry: LLMs make *steganographic channels* significantly more powerful while
barely improving *symmetric cryptanalysis*. For messaging security this matters: agents
in a MAS can agree on hidden keys through the unencrypted parts of their messages.

---

### Divergences & Contradictions

**Lattice ideal-structure attacks: how much margin remains?**

The ideal-lattice SVP paper (2601.07511) extended Pan et al.'s EUROCRYPT 2021
exponential-time algorithm to 2-power cyclotomic fields, finding the exact shortest
vector length using Pell equations. The structured-lattice survey (2606.18920) reviews
the θ-minimization and LLL geometry that make well-rounded ideal lattices tractable. By
contrast, (2602.22414) proposes SA lattices as a compact family *with* worst-case
reduction. The tension: ML-KEM's cyclotomic ideal structure has known exploitable
properties (ideal-SVP subexponential for certain fields), yet the 2026 Module-Lattice
quantum attack (2605.17412) claims γ ≤ 21 < q/2 = 1664.5 for ML-KEM-1024, implying
key recovery with probability ~1 on a probabilistic polynomial quantum algorithm. This
result is disputed in the 2026 community (the paper is Part IV of a series), and the
mainstream view is that ML-KEM remains secure. Nevertheless, the question of
cyclotomic-ideal exploitability is open. SA lattices avoid this but have not been
concretely instantiated.

**Code-based security: broken families versus surviving ones.**

AG codes on elliptic curves are broken (2609.17732), and linearized Reed-Solomon codes
have polynomial-time full structure recovery (2611.34835). Yet HRS codes resist the
Schur-square distinguisher (2604.17864), restricted-error CROSS signatures have no
known subexponential attack, and the LESS/MEDS code-equivalence signature candidates
(2606.31601) offer post-quantum signatures with 100-byte keys. The divergence is not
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
protocols is nontrivial. One-time programs in the quantum setting have tight impossibility
results for deterministic functionalities (2603.00544). And the structured-quantum-
hardness paper (2611.07413) shows, via oracle separations, that structured quantum hardness
cannot be bootstrapped from generic PKE, iO, or OWFs by black-box means — so any hybrid
protocol that wraps these quantum primitives in a classical shell cannot use black-box
reduction to argue security. The contradiction is that the quantum primitives are
information-theoretically stronger but their composition with classical protocols requires
non-black-box, scheme-specific analysis.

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
isogeny signatures. Given isogeny signatures' bandwidth advantage (SQIsign has ~190-byte
signatures vs ~3.3 KB for ML-DSA-65), this is a high-value gap.

**Gap 3: SA lattice cryptosystems need concrete parameter proposals.**
Simultaneous approximation lattices (2602.22414) have proven worst-case reduction to
general SVP, SIVP and CVP, yet the paper acknowledges "no cryptosystem, average-case
distribution or concrete parameters are given." Combined with the Jordan-decomposition
formulas (2608.03564) for genus certificates, these could yield a compact lattice scheme
with provable security and certifiable genus. No 2026 paper builds it.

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
the architecture RFC (rfc9750-mls-architecture) contains no PQ roadmap. The 2026 ML-KEM
quantum attack controversy (2605.17412) makes this gap more urgent.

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

The 2026 corpus sits at a sharp inflection point in the PQ transition. Prior to 2024,
post-quantum standardization was ongoing (CRYSTALS-Kyber, CRYSTALS-Dilithium,
SPHINCS+ were announced in 2022; FIPS 203/204/205 published August 2024). The 2026
papers arrive after standardization and show the field doing three things simultaneously.

First, **closing open security questions on the new standards**. The ML-DSA and ML-KEM
research is shifting from "is this scheme secure?" to "are specific implementation
choices correct?" The hint-weight paper (2610.10992) finds signing-key side channels.
The fault-analysis paper (2610.30383) bounds twiddle-perturbation attacks. The quantum
attack claim on Module-LWE (2605.17412) keeps the community alert to ideal-structure
exploitation. TALUS (2603.22109) and 2601.20917 deliver threshold signing for the
standardized scheme, filling an immediately useful gap.

Second, **maturing second-wave primitives** that were theoretical in 2024 and are
becoming concrete in 2026. Witness encryption moved from "existence under broken
assumptions" to "first unconditional construction" (2609.18275) to "7.88 GiB practical
implementation with Lean proofs" (2611.28552) in rapid succession. Unclonable encryption
completed its arc from "is a single uncloneable bit possible?" (answered in
2603.08916) to "efficient arbitrary-length one-time encryption" (2607.28561) to
"constant-rate certified deletion for any all-or-nothing scheme" (2610.03590), all in
the same year. FHE reached millisecond bootstrapping latency on a consumer GPU
(2611.31335), clearing the latency barrier that blocked real-time FHE applications.

Third, **the algebraic attack landscape crystallized**. Isogeny parameters are reset by
unconditional p^{1/3} proofs (2609.22018, 2610.21488). AG codes and LRS codes are
broken (2609.17732, 2611.34835). Group-based word-problem crypto is broken by ML
(2607.26241). Operad crypto is broken by interpolation (2611.10134). The corpus shows
this as a year when speculative algebraic proposals encountered rigorous analysis and
mostly failed, with the survivors (HRS codes, SQIsign with level structures, Spinel,
SA lattices) distinguished by either proven hardness equivalences or defense-in-depth
construction strategies.

---

### Methodological Patterns

**Pattern 1: Rank-gap as a universal template.**
Both WE papers (2609.18275, 2611.28552) and the HRS code work (2604.17864) build on
moment-matrix analysis and MinRank gap arguments. The rank-gap heuristic from coding
theory (Schur squares, dimension growth) and from WE (generic-group security) are
formally the same algebraic object. Papers that cross between these areas would find
the technique already proven.

**Pattern 2: AI-assisted mathematical discovery is appearing in the corpus.**
The witness encryption paper (2609.18275) states that its main results "were discovered
by Codex/ChatGPT 6 Astra Ultra." The isogeny Frobenius-conjugate smoothness paper
(2610.21488) says the authors used ChatGPT-5.6 to develop and check arguments. At least
7 of the 32 mathematics-corpus papers acknowledge ChatGPT/GPT-class tools for lemma
generation or checking. This is not academic malpractice as reported by the authors —
each claims human verification — but it signals that the boundary between human and
machine mathematical creativity is dissolving. It also raises questions about whether ML
distinguisher approaches (2606.10692) could be improved by applying stronger models
specifically to cryptographic structures.

**Pattern 3: Tamarin/ProVerif formal verification is becoming a quality baseline.**
Signal Desktop and WhatsApp Web are runtime-monitored against their Tamarin models
(2609.11882). The Matrix cryptographic suite receives a mechanized ProVerif analysis
(arxiv-2408.12743-matrix-reloaded). The PQ3 iMessage design is fully Tamarin-verified
(apple-imessage-pq3-formal-analysis). The ZK-argument papers (2602.17307, 2610.33185,
2611.06124) all frame security in QROM. The pattern: 2026 papers building new protocols
provide machine-checkable proofs or face the implicit expectation of formal verification.
This means novel primitives need to come with a Tamarin/ProVerif model or a Lean proof.

**Pattern 4: Physical assumptions are re-entering classical cryptography.**
The PUF-based bit commitment paper (2608.11187) constructs statistically secure
commitment from an asymmetric hybrid locked PUF — circumventing Mayers-Lo-Chau using a
physical assumption rather than QMA-hardness or a quantum channel. The twin-PUF paper
(2607.04936) achieves key agreement from co-fabricated optical fingerprints. The
reservoir-computing paper (2601.01916, excluded on heuristic grounds) explores ASICs
as physical entropy sources. Physical assumptions are second-class citizens in classical
crypto but first-class in quantum crypto; the 2026 papers suggest a bridge direction.

---

## Synthesis

### Six Novel Primitive Directions Supported by Cross-Corpus Evidence

**Direction 1: Code-based witness encryption (Rank-gap + MinRank + HRS codes).**
The rank-gap WE result (2609.18275) requires a MinRank NP-hardness gap; Praxis
(2611.28552) instantiates it. Code-based cryptography already uses MinRank (MEDS
signature) and the Schur-square resistance of HRS codes (2604.17864) is precisely
a rank-gap property. The cross-domain synthesis: encrypt to any party who can exhibit
a codeword in a specified HRS code satisfying a rank bound. The statement is a
Boolean quadratic system over F_q (the form Praxis already handles), and security
derives from both MinRank NP-hardness and the HRS code's resistance to Schur-square
distinguishers. Encryption would inherit Praxis's Lean-provable security. Decryption
requires a witnessed codeword — naturally fitting threshold or committee-based access
control. This direction is fully enabled by 2026 results.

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

**Direction 3: SA lattice encryption with LIP genus certificates.**
SA lattices (2602.22414) have proven worst-case reduction from general SVP/SIVP/CVP,
compact representation (n+1 integers), and provably NP-hard problems in every norm.
The Jordan-decomposition formulas for CM ideal lattices (2608.03564) give cheap, exact
local invariants (genus certificates) that an auditor can check without the secret,
confirming that two SA lattice keys lie in the same genus without learning the secret
key. Combining: an SA lattice encryption scheme where the public key comes with a
local-invariant certificate, so a verifier can confirm the secret key was sampled from
a genuinely hard instance. The optimality theorem in (2602.22414) warns that integer
size cannot be compacted further without subexponential algorithms, but n+1 integers
already gives a factor-of-n reduction over general lattices, comparable in key size to
some ideal-lattice schemes but with provable hardness.

**Direction 4: Threshold isogeny signatures (SQInstructor + SEC + Deuring correspondence).**
SQInstructor (2603.09899) generalised SQIsign with arbitrary level structures and
sublattice constraints on the response isogeny, without changing the Deuring-correspondence
verification. SEC (2611.16244) gives an everywhere-short expander-code-based secret
sharing that is closed under Lagrange reconstruction. TALUS (2603.22109) established that
threshold Fiat–Shamir-with-aborts signatures can be FIPS-compatible by clearing boundary
conditions. Combining: a t-of-n threshold signing protocol for SQIsign where:
(i) each signer holds an SEC share of the ideal representation of the signing key;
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
mix node's quantum-safe key rather than relying on classical DH. The POTP layer removes
the need for a separate payload cipher. OmniSphinx's information-flow analysis ensures
the program composition does not create linkability. The result is the first PQ-secure,
receiver-anonymous, metadata-hiding asynchronous messaging channel with formal
information-flow guarantees. The 60% increase in Sphinx header size for OmniSphinx
emulation of Sphinx is the main bandwidth cost.

**Direction 6: Keyless steganographic key establishment (LLM seeds + privacy
amplification + steganalysis-resistant channels).**
Two parties sharing a large language model and a seed can establish a steganographic
channel with no detectable modification to outputs (2606.09135). Provably secure
steganography via list decoding (2604.21394) gives computational indistinguishability
under chosen-hiddentext attack. Privacy amplification with tight quantum bounds
(2603.04493, 2611.33270) extracts a uniform secret key from a partially correlated
source. The synthesis: a key agreement protocol where both parties run the same LLM
with an agreed seed, embed a Diffie–Hellman exchange in the generated tokens using the
provably-secure list-decoding scheme, and apply privacy amplification to derive a
session key. The resulting protocol is deniable by construction (the conversation
looks like normal LLM output), post-quantum once a PQ DH variant (ML-KEM ciphertext
steganographically embedded) replaces the classical DH, and provably secure under the
same computational assumptions as the PQXDH/X3DH session key derivation. The major
open problem is quantifying the channel capacity: the list-decoding capacity in
(2604.21394) is O(H_min(distribution) − H_min(language_model)), which is small for
modern LLMs; PQ DH requires embedding ~1 KB, so messages must be long enough to
carry this payload within the capacity bound.

### Cross-Cutting Conclusions

The six directions share a structural feature: they all combine a **mathematical hardness
result** (rank-gap, SA lattice, isogeny p^{1/3} bound, information-theoretic
privacy amplification), a **protocol pattern** from the deployed messaging corpus
(MLS epoch secrets, SQIsign response generation, mix programs, session key derivation),
and an **ancillary technique** (quantum encoding, optical PUFs, LLM covert channels,
quantum money). None of them reduces to a single-domain result.

The cross-corpus synthesis also reveals a negative signal: the same year that attestable
quantum primitives matured (certified deletion, unclonable encryption), deployed
protocols got weaker relative to their own models (WhatsApp's reduced ratcheting rate in
2609.11882, the transcript consistency failure in 2607.27510). Novel encryption must
close the gap between the theoretical model and the deployed system, not just improve
the model in isolation. The formal-verification toolchain — Tamarin, ProVerif, Lean —
is now mature enough to serve as a constraint on design, as apple-imessage-pq3-formal-
analysis demonstrated.

The clearest single primitive to build first is **SA lattice encryption with
genus certificates**, because it has the least dependence on quantum hardware, requires
only well-studied classical cryptographic assumptions, and closes a gap that existing
ideal-lattice schemes — ML-KEM, ML-DSA — leave open. The second priority is **threshold
isogeny signatures**, because SQIsign's bandwidth advantage (190-byte signatures) is a
compelling differentiator for bandwidth-constrained protocols that the threshold
construction would inherit.

---

## Suggested Next Steps

1. **Instantiate SA lattice encryption.** Draft concrete parameters for an SA lattice
   KEM using the reduction in (2602.22414) and genus-certificate generation using
   (2608.03564). Benchmark against ML-KEM-768 and validate against the 2026 SVP attack
   bounds from (2608.02478, 2609.02764, 2611.04336). Implement in the `libcrux` or
   `PQClean` codebases available in `research/repos/`.

2. **Model transcript consistency for MLS in Tamarin.** The gap identified in
   (2607.27510) and acknowledged in (rfc9750-mls-architecture) has no machine-checked
   model. Building an MLS TC model in Tamarin (following the Signal verification method
   of 2609.11882) would produce: (a) a verified impossibility result showing TC is
   unachievable in the current Sender Key protocol without the Send-and-Pretend mitigations,
   and (b) a minimal change specification that achieves STC. Seed the model from the
   `matrix-spec` repo in `research/repos/matrix-spec`.

3. **Prototype rank-gap witness encryption for code-based commitments.** Use the
   Praxis codebase (once open-sourced, or implement from (2611.28552)) with an HRS
   code (2604.17864) instead of the Groth16 BQS encoding. The goal is a ciphertext
   decryptable by anyone holding a codeword with a rank bound — target ciphertext
   size ≪ 7.88 GiB by exploiting the structure-resistant HRS parameters. This is
   the most mathematically tractable of the six directions.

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
   This directly informs whether the keyless steganographic key establishment direction
   (Direction 6) is deployable or whether it leaks to a polynomial-time monitor.

---

meta-analysis complete: research/meta-analyses/2026-12-02-novel-encryption-primitives-cross-corpus.md
