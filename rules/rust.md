# Rust rules

Strict, idiomatic Rust. These rules are the review standard for every Rust
crate in this repository. An agent that cannot satisfy one must say so instead
of silently deviating.

Write scope for agents is `cli/src/` only; see `AGENTS.md`.

## Toolchain and gates

- Edition 2024, stable toolchain, MSRV declared once in the workspace `Cargo.toml`.
- `Cargo.lock` is committed: this is a binary workspace, not a library.
- Before any Rust change is called done, all three must pass:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

- No new dependency without a stated reason. Crypto primitives come from
  audited crates, never from this repository.

## Non-negotiables

- `unsafe` is denied workspace-wide. A future FFI crate may opt in explicitly,
  keep each block minimal, and carry a `// SAFETY:` comment naming the invariant.
- No `unwrap`, `expect`, `panic!`, `todo!`, `unimplemented!` on paths reachable
  from user input. Tests may unwrap fixtures.
- No `#[allow(...)]` without a comment naming the lint and why it is correct.
- No glob imports (`use foo::*`), except inside `#[cfg(test)]`.
- No `as` casts between integer types. Use `From`/`TryFrom` and handle failure.
- Public items carry doc comments. Crate roots state what the crate is for and
  what it deliberately does not do.
- Start private. Widen to `pub(crate)` or `pub` only when a caller needs it.

## Errors

- Libraries return typed errors: one enum per failure domain, `thiserror`,
  `#[source]` preserved, no `String` errors, no `Box<dyn Error>`.
- The binary flattens errors for display but maps them to documented exit codes.
- Messages are lowercase, name the failing path or parameter, and suggest the fix.
- Fail closed. If a crypto operation cannot complete, return an error. Never fall
  back to plaintext passthrough, a zero key, or a debug mode.

## Secrets

This repository is about keys, so treat every byte as sensitive until proven not.

- Key material lives in `Zeroizing` and is wiped on drop.
- No `Debug`, `Display`, `Clone`, `Serialize` or logging on secret-bearing types.
  If `Debug` is required, implement it manually and redact.
- Never put secrets in error messages, panics, test names, or commit messages.
- Compare secrets with `subtle::ConstantTimeEq`, never `==`.
- Do not branch or index on secret data. If unavoidable, flag it for review.
- Randomness comes from `getrandom`/`OsRng`. No seeded RNG in production paths.
- Domain-separate every derivation and AEAD use with a versioned context string
  (`shaivra/...`). Changing one is a breaking change.

## Idioms

- Newtype domain values (`Epoch(u64)`, `Ciphertext(Vec<u8>)`) once two of them meet.
- Enums instead of booleans for modes; `Option` instead of sentinels; `Result`
  instead of error codes.
- Borrow in signatures: `&[u8]`, `&str`, `&Path`. Return owned values only when
  ownership transfers.
- Use `impl AsRef<Path>` / `impl AsRef<[u8]>` at API boundaries.
- Use iterators; index loops only when the index is the point.
- Prefer `let ... else` and `?` for failure paths.
- Keep functions readable on one screen. Extract a named helper instead of a
  comment explaining a paragraph.
- Constructors are `new`/`try_new`; make invalid states unrepresentable.

## Performance

- Measure before optimising. Attach a benchmark or profile to any performance claim.
- Pass slices, not `Vec`s. Allocate once with `Vec::with_capacity` when the size
  is known.
- Avoid `clone()` in hot paths; justify any that remain in review.
- Stream large I/O; impose and document a limit before reading unbounded input.
- `#[inline]` only with evidence. Never trade constant-time behaviour for speed.

## Layout and tests

- `main.rs` parses arguments and maps errors to exit codes. Logic lives in the
  library so it is testable.
- One module per concern. No `utils.rs` dumping ground.
- Unit tests live beside the code in `#[cfg(test)]` modules. Write the failing
  test first; that is the TDD contract for this repository. Agents keep tests
  inside `cli/src/`; integration tests in `cli/tests/` are curated by the lead.
- Test error paths, not just the happy path: unavailable backend, existing
  output, bad input, closed stdin.
- No real secrets and no network in tests. Tests must pass offline.
- Test-only fakes are `#[cfg(test)]`, named as fakes, and must never look like
  cryptography.
