# Abstract — Novel Encryption Primitives: A Cross-Corpus Meta-Analysis

> Source: [`research/meta-analyses/2026-12-02-novel-encryption-primitives-cross-corpus.md`](../research/meta-analyses/2026-12-02-novel-encryption-primitives-cross-corpus.md)
> Plain-language version: [meta-analysis-feynman.md](meta-analysis-feynman.md)

---

We looked for new encryption primitives by synthesising 99 papers from 2026 across
three areas. The first is mathematics: isogenies, lattices, codes and unusual
algebraic structures. The second is cryptology, including the specifications of
deployed protocols such as Signal, MLS, Matrix and NIST's post-quantum standards.
The third is ancillary work on quantum, physical and LLM-based methods. Ten papers
were excluded, mainly because they offered no security model or no new construction.

Several independent findings line up. Hardness arguments built on a "rank gap" now
link witness encryption, code-based cryptography and MinRank. The best known attack
on isogeny schemes, running in p^{1/3} time, has been proven unconditionally, so
isogeny security estimates need revisiting. Proven bounds on attacks against
lattices' shortest vector problem have tightened. Quantum encryption that cannot be
copied, and deletion that comes with a verifiable certificate, are now efficient and
secure without computational assumptions. At the same time, deployed messengers fail
transcript consistency: a malicious group member can show different messages to
different people. MLS also lacks a post-quantum cipher suite and makes no
deniability claim. Schemes built only on non-standard algebra keep getting broken,
but the same algebra holds up when used as one part inside an already-proven
framework. LLM-based hidden channels are close to undetectable, while LLMs barely
help with breaking symmetric ciphers.

From this we propose six directions, each combining a hardness result, a protocol
pattern and a technique from the ancillary corpus:

1. Code-based witness encryption.
2. Uncloneable MLS epoch keys, where removed members can prove they deleted them.
3. Lattice encryption based on simultaneous-approximation (SA) lattices, with
   certificates a verifier can check without the secret key.
4. Threshold SQIsign signatures.
5. Post-quantum, metadata-private mix-network messaging.
6. Key agreement hidden steganographically in LLM output.

The analysis recommends SA-lattice encryption as the first to build, since it needs
no quantum hardware and rests only on classical assumptions. Threshold isogeny
signatures come second, because they would keep SQIsign's ~190-byte signatures. It
also notes that new primitives are now expected to ship with machine-checked proofs
(Tamarin, ProVerif or Lean).

---

**Caveat.** These are the meta-analysis's own claims and have not been checked
against the underlying papers. The most fragile is the claimed quantum attack on
ML-KEM (2605.17412), which the analysis itself marks as disputed. Verify citations
before quoting this abstract.
