# Log

Append-only. Newest first. One entry per working session or phase change.

## 2026-12-01 — TDD splash, agent scope

- Wrote `cli/tests/splash.rs` first and watched it fail: no-arg run exited 2 with
  clap usage instead of showing the mock.
- Implemented `cli/src/banner.rs`: bordered Metacogna wordmark, "coming soon",
  command-palette notice. No-arg run now exits 0; scripted commands stay clean.
- Kept `encrypt`/`decrypt` as fail-closed placeholders behind the splash.
- Added `AGENTS.md`: agent edits limited to `cli/src/`; `cli/tests/` is the
  lead-owned acceptance suite. TDD inside `cli/src/` uses `#[cfg(test)]` modules.
- Gates: fmt, clippy `-D warnings`, all 14 tests green.

## 2026-12-01 — scaffold, Rust pivot

- Branched `feat/cli-scaffold` off `main` (`4dbafac`).
- Chose Rust (edition 2024) over TypeScript for the CLI and future construction:
  predictable performance, no GC in the hot path, and audited crypto crates we do
  not have to reimplement.
- Created a Cargo workspace with the `cli/` crate. The `shaivra` binary exposes
  `encrypt`/`decrypt`, refuses to run without a backend (exit 3), and writes
  nothing in that state.
- Added `rules/rust.md` as the strict review standard for agents.
- Added `AGENTS.md`: agents may edit only `cli/src/`; all else is read-only.
- Added `goal.md` and this state folder.
- Checks: `cargo fmt`, `cargo clippy -D warnings`, `cargo test`.
