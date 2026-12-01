# Log

Append-only. Newest first. One entry per working session or phase change.

## 2026-12-02 — Build decisions D1–D7

Lead decisions on the open choices in `docs/IMPLEMENTATION.md` §2:

- **D1 — layout:** a `crates/` workspace (`shaivra-core`, `shaivra-stego`,
  `shaivra-sqisign-sys`). `cli/` keeps the backend code: the `Backend` implementation
  and session handling that wire the core into `shaivra`.
- **D2 — licence:** AGPL-3.0. `spqr` and `libsignal` may be linked. Add a `LICENSE`
  file first.
- **D3 — McEliece:** `classic-mceliece-rust` 3.1.x with the audit gap recorded (no
  audit found). Never use `pqcrypto-*` crates (`pqcrypto-classicmceliece` is
  unmaintained, RUSTSEC-2026-0167).
- **D4 — SQIsign:** FFI crate `shaivra-sqisign-sys` over `research/repos/the-sqisign`.
  It is the only crate allowed `unsafe`.
- **D5 — ML-KEM/ML-DSA:** libcrux (`libcrux-ml-kem`, `libcrux-ml-dsa`).
- **D6 — extractor:** HKDF-Extract to start; a Toeplitz extractor is a gated later
  upgrade.
- **D7 — CLI semantics:** a session ratchet with a state file and peer identity.

Also this session: the meta-analysis was corrected after a claim-by-claim check (see
its revision note). `docs/IMPLEMENTATION.md` §2 and Appendix C were updated to match
these decisions, and the guide is now linked from `docs/README.md`.

Still open: entropy seed independence (§8.3) and a fixed 32 B `k_cov` (§4.1).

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
