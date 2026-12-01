# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

A research workspace for exploring novel encryption. Right now it is a curated, reproducible **corpus** of papers, protocol specs and reference implementations, plus the bun tooling that fetches it. No cipher code exists yet. Put new experimental constructions in their own top-level folder, not under `research/`.

## Tooling

Agents have LSP access. `opencode.json` enables it with `"lsp": true`, so diagnostics, go-to-definition, and references are available while working in the repository.

## Branching

`develop` is the default and only working branch. Branch every change from `develop` and merge it back into `develop`.

`main` is the release line: no direct commits, no feature branches, and no merges unless the user explicitly instructs a promotion. Keep it pure.

## Commands

Use bun only. Do not use npm, yarn or pnpm.

```bash
bun install
bun test                       # all unit tests
bun test scripts/lib/paths     # one test file (matched by path substring)
bun test -t "rejects"          # tests whose name matches a pattern
bun run typecheck              # tsc --noEmit (strict, noUncheckedIndexedAccess)

bun run fetch                  # fetch:papers then index
bun run fetch:papers           # download everything in the manifest (resumable; skips existing files)
bun run fetch:papers 2609.11882 signal-pqxdh   # only entries whose id/slug contains a filter
bun run fetch:repos            # shallow-clone clone:true repos into research/repos/ (gitignored)
bun run fetch:repos element-web                # clone a repo that has clone:false
bun run index                  # regenerate research/INDEX.md
bun run decompose              # scaffold processed/<slug>.md for every raw/ source (skips existing)
bun run decompose --check      # list digests with unresolved TODO markers; exit 1 if any
```

Do not run `bun run decompose --force` once summaries exist. It regenerates the scaffolds from scratch and overwrites the summaries that readers wrote by hand.

You need `pdftotext` (poppler) on your PATH for the PDF→Markdown step.

`bunfig.toml` sets the test root to `scripts/`. Without that, `bun test` would also pick up the test suites inside the cloned `research/repos/`.

## Rust CLI

The encryption toolchain is Rust, not TypeScript. The research tooling above stays Bun.

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo run -p shaivra-cli -- --help
```

With no arguments, `shaivra` prints the bordered Metacogna splash ("coming soon") and exits 0. `encrypt` and `decrypt` are fail-closed until a backend is wired into `cli/src/cipher.rs`; they exit 3 and write nothing. Tests live in `cli/tests/` and are written before implementation. Read `rules/rust.md` and `AGENTS.md` before changing Rust.

## Architecture

**`research/manifest.json` is the single source of truth.** Everything else is derived from it, either downloaded or generated. To add or remove sources, edit the manifest and then run `bun run fetch`. Never hand-edit `research/INDEX.md`.

The manifest has four sections, validated by the zod schema in `scripts/lib/manifest.ts`:
- `arxiv[]` has `{id, domain, topic}`. Ids have no version suffix; the latest version comes from the arXiv API. `domain` is a folder under `research/` and `topic` groups entries in the index.
- `documents[]` holds non-arXiv specs (Signal, Matrix/Olm/Megolm, RFCs, NIST FIPS, Noise, PQ3) with an explicit `slug` and `format` (`pdf` or `md`).
- `manual[]` lists sources that block automated clients (IACR ePrint returns 403). Do not work around this. List them so a human can download them.
- `repos[]` lists GitHub reference implementations. `clone:false` marks repos that are too large to clone by default.

Pipeline (`scripts/fetch-papers.ts`):
1. Batch-fetch arXiv metadata and cache it in `research/.meta/arxiv.json`. Cached ids are never refetched.
2. Download each PDF to `research/<domain>/raw/<slug>.pdf`. Writes are atomic (`.part` then rename), and the response must start with the `%PDF-` magic bytes or it is rejected as a paywall or HTML page.
3. Convert each PDF to `<slug>.md` with `pdftotext -layout`.

arXiv slugs are `<id>-<kebab title, ≤8 words>`. The slug must stay identical across `.pdf` and `.md`.

**Respect arXiv rate limits.** Use `export.arxiv.org` and leave ≥3s between requests (`ARXIV_DELAY_MS`). Don't parallelise arXiv downloads.

### Corpus layout

```
research/
  cryptology/raw/      2026 arXiv: secure messaging, PQC, metadata privacy, advanced primitives, FHE
  mathematics/raw/     2026 arXiv: isogenies, lattices/SVP, coding theory, non-standard algebra (braid, tropical, operad, Clifford)
  ancillary/raw/       2026 cross-domain: unclonable/quantum crypto, QKD & randomness, LLM steganography, ML cryptanalysis, PUFs/chaos
  protocols/{signal,matrix,standards}/raw/
  repos/               shallow clones (gitignored)
```

Each `raw/` folder follows the `/download-papers` → `/decompose-research` convention, and its sibling `processed/` folder holds one digest per source. Digests are built in two stages:
1. `scripts/decompose.ts` fills the mechanical parts: YAML frontmatter (from the arXiv cache or the manifest), the verbatim abstract, and verbatim references cut from the text. It also writes reading-order text to `raw/<slug>.txt` (gitignored) and leaves `<!-- TODO(summary|abstract|metadata|citations) -->` markers.
2. A reader (a person or an agent) reads `raw/<slug>.txt`, replaces each marker with grounded content, and must not invent anything. `--check` is the done-gate.

The automatic reference extraction has known failure modes, all caused by PDF layout:
- running page headers and figure captions get captured as entries;
- two-column papers come out with labels like `[26] [1]` separated from their text;
- entries are cut at page breaks.

Two other text modes fix most of these. For two-column papers, use `pdftotext -raw`, which keeps each label with its entry. For label-in-margin bibliographies such as `[AB13]` or `AAA+ 24.`, use the `-layout` `.md` file. A digest whose list was repaired ends with a `(re-extracted …)` or `(auto-cleaned …)` note.

Run `/meta-analysis` over the `processed/` folders for cross-paper synthesis.

### Element / Matrix note
Element clients delegate all E2EE to `matrix-rust-sdk` (`crates/matrix-sdk-crypto`), which builds on `vodozemac` (Olm/Megolm). Read those two repos for Element's crypto. `element-web` is UI code.
