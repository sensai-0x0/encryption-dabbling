# Agent rules

This repository is a curated research lab. Treat it as read-mostly.

## Write scope

**Edit files only under `cli/src/` and anything explicitly outlined to create.** Everything else is read-only, including:

`research/`, `analysis/`, `fables/`, `first-rodeo/`, `postulation/`, `scripts/`,
`rules/`, `src/state/`, `cli/tests/`, `goal.md`, `README.md`, `CLAUDE.md`,
`Cargo.toml`, `Cargo.lock`, `cli/Cargo.toml`, and `AGENTS.md` itself.

Build artifacts under `target/` are exempt; they are generated.

If a task seems to require an edit outside `cli/src/`, stop and ask. Do not
"helpfully" update docs, manifests, generated indexes, state files, tests, or
dependency manifests on your own.

## Branching

`develop` is the default and only working branch. Create every branch from
`develop` and merge it back into `develop`.

Never commit, push, or merge into `main`. It is the release line and moves only
when the user explicitly instructs a promotion.

## TDD contract

- Write the failing test first, inside a `#[cfg(test)]` module in `cli/src/`.
- Then write the smallest implementation that makes it pass.
- `cli/tests/` is the lead-owned acceptance suite. Read it to learn the expected
  behaviour, but do not edit it.

## Read first

- `goal.md` — what the project is trying to achieve.
- `rules/rust.md` — strict idiomatic Rust; a review gate, not advice.
- `cli/src/cipher.rs` — the fail-closed seam you build against.
- `cli/tests/splash.rs` — the current mock behaviour.

## Hard stops

- Never run `bun run fetch`, `bun run fetch:papers`, `bun run fetch:repos`, or
  `bun run decompose --force`. They mutate the curated corpus and can overwrite
  hand-written summaries.
- Never add a dependency by editing `Cargo.toml`; ask first.
- Never write placeholder cryptography, fake ciphertext, or output that could be
  mistaken for working encryption.
- Never log, print, or commit keys, seeds, or plaintext.

## Verification

Before reporting a Rust change complete:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

If a check fails for a reason outside `cli/src/`, report it instead of editing
outside your scope.
