# Status

- **Phase:** pre-P0 (scaffold; build decisions D1–D7 settled)
- **Branch:** `develop` (working); `main` is the release line
- **Updated:** 2026-12-02

## Done

- [x] Research corpus fetched and indexed (`research/INDEX.md`).
- [x] Avenue scored and design sketch written (`analysis/`).
- [x] `goal.md` states the target, milestones, and kill criteria.
- [x] Rust workspace with the `cli/` crate and a fail-closed `shaivra` binary.
- [x] Mock CLI prints a bordered Metacogna splash with "coming soon"; no-arg run exits 0.
- [x] Acceptance tests in `cli/tests/` written before the splash (TDD red → green).
- [x] `rules/rust.md` review standard for agents.
- [x] `AGENTS.md` limits agent edits to `cli/src/`; everything else is read-only.
- [x] State tracking (`src/state/`).
- [x] Step-by-step build plan with gates (`docs/IMPLEMENTATION.md`).
- [x] Build decisions D1–D7 settled (see `log.md`, 2026-12-02, and `docs/IMPLEMENTATION.md` §2).
- [x] AGPL-3.0 licence added (`LICENSE.md`, verbatim FSF text) (D2).
- [x] Field-guide chapters 01–06 verified against the repository and corrected.

## Next

- [ ] Step 0: freeze the byte-level spec (`docs/spec/shaivra-v1.md`) and the Tamarin lemma set L1–L4.
- [ ] Step 2a: run the determinism and capacity measurement alongside P0 (kill gate).
- [ ] Decide where the strands are mixed: root key or message-key layer (IMPLEMENTATION §3, item 4). libsignal mixes SPQR at the message-key layer. Needed before Gate 0.
- [ ] Create the `crates/` workspace members when P1 starts (D1; needs a `Cargo.toml` edit).
- [ ] Design the structured command palette (commands, key handling, layout) before coding it.
- [ ] Align `cipher::Backend` with the P1 carrier API before either hardens.
- [ ] Add a benchmark harness before any performance claim.

## Open questions

- [ ] Palette implementation: plain REPL, or a TUI crate (`ratatui`/`crossterm`)? Decide with a prototype, not by default.
- [ ] Does the SCKA proof framework extend to two lanes with unrelated epoch clocks? (RQ2)
- [x] ~~Is the CLI a thin front end over a library, or does it own the ratchet session?~~ Settled by D1/D7: the core crates hold the protocol; the CLI owns the session (state file and peer identity) and the backend wiring.
- [x] ~~Entropy seed/salt independence~~ Settled: option (b), extract from state and device share, then key HKDF over the OS randomness (IMPLEMENTATION §8.3).
- [x] ~~Fix `k_cov` at 32 B~~ Settled: every strand is a fixed 32 B with a presence tag (IMPLEMENTATION §3, item 2).
- [ ] When the real backend lands, does `--key-file` stay, or is key material always derived?
- [ ] PUF-free fallback: TEE-sealed secret now, or defer the interface? (YOLO §5)

## Blocked

Nothing. P0 is the next gate.
