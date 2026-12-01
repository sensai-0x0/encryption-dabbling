# Abstract — Novel Encryption Primitives: A Cross-Corpus Meta-Analysis

> Source: [`research/meta-analyses/2026-12-02-novel-encryption-primitives-cross-corpus.md`](../research/meta-analyses/2026-12-02-novel-encryption-primitives-cross-corpus.md) (revised edition)
> Plain-language version: [meta-analysis-feynman.md](meta-analysis-feynman.md)

---

We looked for new encryption primitives by synthesising 99 papers from 2026 across
three areas. The first is mathematics: isogenies, lattices, codes and unusual
algebraic structures. The second is cryptology, including the specifications of
deployed protocols such as Signal, MLS, Matrix and NIST's post-quantum standards.
The third is ancillary work on quantum, physical and LLM-based methods. Ten papers
were excluded, mainly because they offered no security model or no new construction.

Several findings stand out:

- **Gap-based hardness.** A rank gap in MinRank underpins the first unconditional
  witness encryption and its practical successor, Praxis. A loosely analogous
  dimension gap lets Hyperderivative Reed–Solomon codes resist the Schur-square
  distinguisher, but only for restricted parameters. The two ideas are related, but no
  paper shows that one reduces to the other.
- **Isogenies.** The p^{1/3} attack on isogeny schemes is now proven unconditionally,
  so parameters chosen against p^{1/2} attacks need re-checking.
- **Lattices.** Proven costs for solving lattices' shortest vector problem moved toward
  the heuristic estimates. Security margins should be stated against the proven bounds,
  not only the heuristic ones.
- **Quantum encryption.** Uncloneable quantum encryption and deletion with a
  verifiable certificate are now efficient and secure without computational
  assumptions. Both need quantum channels.
- **Deployed messengers.** No major messenger provides transcript consistency: a
  malicious group member can show different messages to different people. Only Signal
  has said a redesign may address this. MLS also has no post-quantum cipher suite and
  makes no deniability claim.
- **Exotic algebra.** Schemes built only on non-standard algebra keep getting broken,
  but such algebra survives as one part inside an already-proven framework.
- **LLMs.** LLM-based hidden channels are strong and hard to detect, while LLMs add
  little to breaking symmetric ciphers.

From this we propose six directions, each combining a mathematical result, a
protocol pattern and a technique from the ancillary corpus:

1. Witness encryption to code-based statements (a hypothesis).
2. Uncloneable MLS epoch keys, where removed members can prove they deleted them.
3. An average-case problem based on simultaneous-approximation (SA) lattices (an open
   question; it should not be pitched as giving smaller keys).
4. Threshold SQIsign signatures.
5. Post-quantum, metadata-private mix-network messaging.
6. Covert re-keying of an already-keyed session through LLM-generated text.

None of the six is ready to build. By readiness:

- **Direction 6 first.** It composes only standardised or candidate primitives, and
  measuring carrier capacity and determinism can confirm or kill it cheaply. It is the
  path this repository's design takes.
- **Direction 4 next.** It has the most valuable payoff, keeping SQIsign's ~200-byte
  signatures, but a distributed IdealToIsogeny procedure is still unsolved.
- **Directions 1 and 3** remain open research questions.
- **Directions 2 and 5** need quantum channels or a large integration effort.

Finally, new primitives are now expected to ship with machine-checked proofs (Tamarin,
ProVerif or Lean).

---

**Caveat.** The revised meta-analysis was checked claim by claim against the
repository's paper digests, not against the full papers. A single-author preprint
claiming a polynomial-time quantum attack on ML-KEM (2605.17412) is unverified and
has no independent assessment in the corpus. Treat it as a flagged risk, not an
established break.
