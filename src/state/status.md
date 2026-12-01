# Status

- **Phase:** pre-P0 (scaffold)
- **Branch:** `feat/cli-scaffold`
- **Updated:** 2026-12-01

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

## Next

- [ ] Design the structured command palette (commands, key handling, layout) before coding it.
- [ ] Freeze the P0 combiner shape and the Tamarin lemma set.
- [ ] Align `cipher::Backend` with the P1 carrier API before either hardens.
- [ ] Decide where the core crate lives (`crates/` vs top-level) before P1.
- [ ] Add a benchmark harness before any performance claim.

## Open questions

- [ ] Palette implementation: plain REPL, or a TUI crate (`ratatui`/`crossterm`)? Decide with a prototype, not by default.
- [ ] Does the SCKA proof framework extend to two lanes with unrelated epoch clocks? (RQ2)
- [ ] Is the CLI a thin front end over a library, or does it own the ratchet session?
- [ ] When the real backend lands, does `--key-file` stay, or is key material always derived?
- [ ] PUF-free fallback: TEE-sealed secret now, or defer the interface? (YOLO §5)

## Blocked

Nothing. P0 is the next gate.
