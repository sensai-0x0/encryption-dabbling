# Log

Append-only. Newest first. One entry per working session or phase change.

## 2026-12-02 — Mixing point, Cargo licence, spec v1 draft

- **Mixing point (lead decision).** The covert key is mixed at the message-key layer. libsignal derives message keys as `HKDF(salt = k_spqr, ikm = seed, "WhisperMessageKeys")` (`ratchet/keys.rs`, commit `68ba4f5`). Shaivra replaces only that salt, with `HMAC(k_spqr or 0^32, "shaivra/msg-salt/v1" ∥ u64(ep_cov) ∥ k_cov)`, and only while a covert key is active. The root and chain keys are untouched. Trade-off: no healing of the root chain. The label `shaivra/root/v1` is retired.
- **Cargo licence (lead go-ahead).** Added `license = "AGPL-3.0-only"` to `[workspace.package]` and `license.workspace = true` to `cli/Cargo.toml`. fmt, clippy and all 14 tests pass.
- **Spec.** Drafted `docs/spec/shaivra-v1.md` (Step 0). Writing it at byte level exposed three problems in YOLO, recorded as deviations D-1 to D-5:
  - the stego key cannot depend on a *local* PUF, because the peer cannot compute it, so it needs a shared or twin secret;
  - YOLO’s ML-DSA signature on lane keys has no ML-DSA identity to verify against, so v1 inherits the session’s classical authentication;
  - which covert key protects a message must be settled without a visible header field, so v1 uses bounded trial decryption against libsignal’s MAC.
- **Capacity correction.** Real embedded cost per epoch is `2·⌈352/T⌉ × (T + 40)` bytes (about 6.9–10 kbit), not 5,376 bits. Updated IMPLEMENTATION §5.2 and Appendix A.
- **Not changed:** `goal.md` and `analysis/YOLO.md` still describe root-key mixing and a public-seed extractor. The spec states that it supersedes YOLO where they differ.

## 2026-12-02 — Licence, entropy fix, fixed-length strands, docs verification

- **Licence.** Added `LICENSE.md` with the verbatim AGPL-3.0 text from
  gnu.org/licenses/agpl-3.0.txt (SHA-256
  `0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0`).
  `Cargo.toml` has no `license` field yet; adding one needs the lead's go-ahead.
- **Entropy (IMPLEMENTATION §8.3).** Lead chose option (b): an internal key is
  extracted from ratchet state and the device share, then used to key HKDF over
  the OS randomness. The claim to argue: output is pseudorandom if *either* the OS
  RNG is healthy *or* the device share is secret and unseen by the shim.
- **Combiner encoding (§3, item 2).** Lead chose fixed-length strands: every strand
  is `presence_tag ∥ 32 B`, so `ikm` is always 99 B. `k_dr` and `k_spqr` are
  32 B in libsignal (`ratchet.rs`, `ratchet/keys.rs`). Added the label
  `shaivra/cov-key/v1`.
- **New finding.** libsignal mixes SPQR at the message-key layer
  (`HKDF(salt = SPQR key, ikm = DR seed, "WhisperMessageKeys")`), not into the
  root key as YOLO §4 assumes. This is recorded as an open spec decision
  (IMPLEMENTATION §3, item 4).
- **Docs.** Field-guide chapters 01–06 (added in `63acd19`) were checked claim by
  claim against the repo. 01 and 02 were accurate. Corrected:
  - 03: HKDF-Expand formula; PQXDH authentication caveat; Megolm partial FS;
    B1–B5 scope.
  - 04: source-file count; acceptance-test list.
  - 05: definitions of domain separation, leftover hash lemma, PUF and `p^{1/3}`.
  - 06: the magpie's abilities; meta-analysis pointer.

  All docs were updated for option (b) and the 32 B strands.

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
