# State

Working memory for the build. This folder is documentation, not Rust source:
the crate lives in `cli/`, and Cargo never reads anything here.

- `status.md` — current snapshot. Rewrite in place when the phase changes.
- `log.md` — append-only dated entries. Never rewrite history.

Keep it factual and short. Findings that deserve to survive belong in
`analysis/`; this folder is for picking the work back up after a gap.
