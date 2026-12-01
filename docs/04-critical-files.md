# 04 — Critical files

> **Field guide:** [README](README.md) · [01 Repository map](01-repository-map.md) · [02 Learning journey](02-learning-journey.md) · [03 Cryptography primer](03-cryptography-primer.md) · **04 Critical files** · [05 Glossary](05-glossary.md) · [06 Workbook](06-exercises.md)

The files that matter most, and what to notice in each one. Section 1 is the
project's intent, section 2 is the CLI walkthrough, section 3 is the corpus
tooling.

---

## 1. Intent: the four files that define the project

### `goal.md`

The contract. Notice:

- **The milestone table (P0–P5)** pairs every deliverable with a gate. Nothing
  says "build X"; everything says "build X *and* show Y holds".
- **The non-goals.** "Placeholder cryptography that looks like it works" is
  ruled out explicitly, and so is optimising stego capacity before the combiner
  proof exists.
- **The kill criteria.** The project tells you in advance how it fails. This is
  the most unusual thing about it.

### `analysis/YOLO.md`

The design sketch. Notice:

- Every property is tagged **[CLAIM]**. Count them; the build plan must map each
  one to a step that tests it (IMPLEMENTATION, Gate 0).
- §4, the combiner, is the heart of the design. Its monotonicity claim is gate P0.
- §11, "How this dies", lists four ways the design fails. Compare it to the kill
  criteria in `goal.md`.

### `docs/IMPLEMENTATION.md`

The build order. Notice:

- **The capacity measurement is pulled forward** to run alongside P0, because both
  are kill gates and the measurement needs no cryptography.
- **§2, decisions D1–D7**, are settled by the lead. Agents don't revisit them.
- **§8.3** points out a real flaw in YOLO's entropy claim. The guide corrects
  its own source document; that habit matters more than the specific fix.
- **Appendix A** checks every byte count against the local clones' headers.

### `AGENTS.md`

The write boundary. Notice:

- Agents may edit **only `cli/src/`**. `cli/tests/` is the lead's acceptance
  suite: read it, don't change it.
- **Hard stops:** never run the corpus-mutating Bun commands, never add a
  dependency without asking, never write fake cryptography, never log secrets.
- `main` moves only on an explicit promotion.

---

## 2. The CLI walkthrough (`cli/`)

The crate is small: eight source files and two test files. Read them in this
order.

### `cli/src/main.rs` — the entry point (19 lines)

Parses arguments, calls `shaivra_cli::run`, and turns a `CliError` into an exit
code. Notice that **there is no logic here**. `rules/rust.md` requires that:
logic lives in the library so tests can reach it.

### `cli/src/lib.rs` — the router

- `run(cli)` calls `run_with(&cipher::Pending, cli)`. The real backend will
  replace `Pending` here, and nowhere else.
- `run_with` prints the splash when there's no command and dispatches `encrypt`
  or `decrypt` otherwise.
- The test module defines `ReversingBackend`, a fake that reverses bytes. Its doc
  comment says *this is not encryption and must never leave this module*. Test
  fakes are allowed only when they cannot be mistaken for cryptography.
- `pending_backend_fails_before_touching_input_or_output` checks three things:
  the error kind, exit code 3, and that no output file was created.

### `cli/src/cipher.rs` — the seam

The most important file in the crate. Notice:

- **`Backend`** is the trait a real construction implements: `is_available`,
  `encrypt`, `decrypt`.
- **`is_available` is the fail-closed gate.** The CLI checks it *before* reading
  input, so a scaffold run never blocks on stdin and never writes a file.
- **`Request`** may carry key material, so it has no `Clone` and a hand-written
  `Debug` that prints `<redacted>`. That is `rules/rust.md` §Secrets in action.
- **`Pending`** returns `false` and `BackendError::Unavailable`. It never returns
  bytes.
- `CIPHER_ID = "shaivra/quad-ratchet"` names the construction.

### `cli/src/command.rs` — the plumbing

`run` does the work for both commands, in a deliberate order:

1. Refuse if the backend is unavailable.
2. Refuse if both the input and `--key-file` point at stdin (exit 2).
3. Read input, then key material.
4. Call the backend.
5. Write output.

Notice that **every failure happens before anything is written**.

### `cli/src/io.rs` — files and streams

- Inputs come back as `Zeroizing<Vec<u8>>`, so plaintext and key material are
  wiped from memory on drop.
- Output files are created with mode `0600` (owner-only) on Unix.
- Existing files are never overwritten without `--force`; this uses
  `create_new`, so the check and the create are one atomic step.
- Its tests cover refusing to clobber, overwriting with `--force`, and the file
  mode.

### `cli/src/error.rs` — failures and exit codes

| Exit code | Meaning | Variants |
|---|---|---|
| 0 | Success | — |
| 1 | Failure | `OutputExists`, `Read`, `Write`, `Stdin`, `Stdout` |
| 2 | Usage error | `ConflictingStdin` (and clap's own parse errors) |
| 3 | Backend unavailable | `BackendUnavailable`, `Backend(_)` |

Messages are lowercase, name the failing path and suggest a fix ("pass
--force"), as `rules/rust.md` §Errors requires.

### `cli/src/cli.rs` — the grammar

The clap definitions: an optional subcommand, and shared `IoArgs` (`INPUT`,
`--out`, `--key-file`, `--force`). `-` means stdin or stdout.

### `cli/src/banner.rs` — the splash

A compile-time constant, so the splash cannot drift from its tests. Every line is
the same width and fits in 80 columns.

### `cli/tests/` — the acceptance suite (lead-owned)

| File | Asserts |
|---|---|
| `cli.rs` | `--version` and `--help` work; `encrypt --help` lists the I/O flags; `encrypt` and `decrypt` exit 3, print nothing to stdout and say "not implemented"; `encrypt` creates no output file; an unknown subcommand exits 2 |
| `splash.rs` | No arguments prints a bordered splash on stdout with "Metacogna", "coming soon" and "command palette", exits 0, fits 80 columns; `--version` stays free of the splash |

These were written **before** the code they test (`src/state/log.md`,
2026-12-01). That's the TDD contract.

### Where the real construction plugs in

Per IMPLEMENTATION Step 8 and decisions D1/D7:

1. The protocol logic goes into new `crates/` (`shaivra-core`, `shaivra-stego`,
   `shaivra-sqisign-sys`).
2. A new module under `cli/src/` implements `Backend` for a session type that
   owns a state file and a peer identity.
3. `lib.rs::run` switches from `Pending` to that backend.
4. `is_available` returns `true` only when every component initialised. There
   is never a fallback to plaintext or a debug key.

---

## 3. Corpus tooling (`scripts/` and `research/manifest.json`)

### `research/manifest.json`

The single source of truth. To add a paper, add it here and run `bun run fetch`.
Notice the `manual[]` section: sources that block automated clients (IACR ePrint
returns 403) are listed for a human to download, not worked around.

### `scripts/lib/manifest.ts`

The zod schema that validates the manifest. If the manifest is malformed, every
script fails fast here.

### `scripts/fetch-papers.ts` and `scripts/lib/download.ts`

Notice the defensive download: writes go to a `.part` file and are renamed only
on success, and a response that doesn't start with `%PDF-` is rejected as a
paywall or HTML page. arXiv requests are sequential with at least 3 s between
them.

### `scripts/decompose.ts` and `scripts/lib/decompose.ts`

Builds each digest's mechanical parts (frontmatter, verbatim abstract, extracted
references) and leaves `TODO(...)` markers for a reader to fill in. `--check` is
the done-gate. **`--force` overwrites hand-written summaries; never run it once
summaries exist.**

---

## 4. Checks before you call anything done

```bash
# Rust
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace

# TypeScript tooling
bun test
bun run typecheck
```

If a Rust check fails for a reason outside `cli/src/`, report it rather than
editing outside the write boundary (`AGENTS.md`).
