# Goal

Build **Shaivra**: a messaging ratchet whose fourth strand is hidden,
device-anchored, and entropy-hedged — then try to break it.

## The system

Signal's Triple Ratchet stays unchanged on the visible channel. Beside it runs a
covert sparse-continuous-key-agreement lane carrying Classic McEliece ciphertexts
and SQIsign signatures inside ordinary LLM-generated text. A leftover-hash
extractor over hedged entropy folds that lane, and optionally a PUF share, into
the root key. Cross-lane commitments make a silently cloned device diverge.

`analysis/YOLO.md` is the design sketch. `analysis/01-core-of-modern-encryption.md`
and `analysis/02-avenue.md` carry the case and the kill criteria. Every property
in the sketch is a **[CLAIM]** until it has a reduction.

## Milestones

| Phase | Deliverable | Gate |
|---|---|---|
| P0 | Combiner monotonicity model (Tamarin) | A malicious covert key cannot weaken the visible lane; otherwise stop |
| P1 | SCKA state machine over an abstract carrier | Correct under loss and reorder |
| P2 | Stego codec and capacity benchmark | Bits per token beats the capacity kill criterion |
| P3 | Hedged-entropy extractor | Keys stay uniform when any one source fails |
| P4 | Quad combiner and clone tripwire | Injection detected within one covert epoch |
| P5 | Auditor harness | Stego gap ≤ ε |

## Current scaffold

- `cli/` — Rust crate (edition 2024). With no arguments the mock `shaivra` binary
  prints a bordered Metacogna splash ("coming soon", command palette pending).
  `encrypt` and `decrypt` are fail-closed: no backend, no bytes written.
  `cli/src/cipher.rs` is the seam the system plugs into.
- `cli/tests/` — acceptance tests written before the code they exercise (TDD).
- `rules/rust.md` — the strict Rust standard every crate is reviewed against.
- `AGENTS.md` — agents may edit `cli/src/` only; everything else is read-only.
- `src/state/` — build status and dated log. Not Rust source.
- No cipher code exists yet. Primitives will be bound from audited crates, never
  re-implemented.

## Non-goals

- New primitives without reductions.
- Placeholder cryptography that looks like it works.
- Optimising stego capacity before the combiner proof exists.
- Reimplementing McEliece, SQIsign, ML-KEM, or ML-DSA.

## Kill criteria

Stop or shrink if the combiner proof fails, measured capacity falls below roughly
336 B per covert epoch per week, an off-the-shelf LLM auditor detects the carrier,
or the PUF-free variant adds no post-compromise security over SPQR alone.
