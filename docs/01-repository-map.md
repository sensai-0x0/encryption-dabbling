# 01 — Repository map

> **Field guide:** [README](README.md) · **01 Repository map** · [02 Learning journey](02-learning-journey.md) · [03 Cryptography primer](03-cryptography-primer.md) · [04 Critical files](04-critical-files.md) · [05 Glossary](05-glossary.md) · [06 Workbook](06-exercises.md)

This page answers one question: *what is every part of the repository for?* Read
sections 1–3 for orientation. Sections 4–6 are reference.

---

## 1. The shape in one picture

```
enc-shaivra/
├── README.md, goal.md            why the lab exists, and what it is trying to build
├── AGENTS.md, CLAUDE.md          rules for agents (write scope, branching, commands)
│
├── research/                     THE LIBRARY: papers, specs, reference code
│   ├── manifest.json             single source of truth for every source
│   ├── INDEX.md                  generated table of everything (never hand-edit)
│   ├── cryptology/               2026 arXiv: messaging, PQC, metadata privacy, FHE
│   ├── mathematics/              2026 arXiv: isogenies, lattices, codes, exotic algebra
│   ├── ancillary/                2026 arXiv: quantum, LLM steganography, PUFs, ML attacks
│   ├── protocols/                Signal, Matrix and standards documents
│   ├── repos/                    shallow clones of reference implementations (gitignored)
│   └── meta-analyses/            cross-paper syntheses
│
├── decompose/                    THE LIBRARY, read closely: 9 hand-written repo reviews
├── first-rodeo/                  THE SCHOOL: a 5-part beginner course in protocol analysis
├── fables/                       THE SCHOOL, told as stories: 6 fables at 3 reading levels
│
├── analysis/                     THE ARGUMENT: what modern crypto builds, and where to push
├── postulation/                  THE ARGUMENT, earlier draft: a Signal/WireGuard composite
│
├── cli/                          THE MACHINE: the fail-closed `shaivra` Rust binary
├── rules/                        review standards (rust.md)
├── scripts/                      THE MACHINE's support: Bun tooling for the corpus
├── src/state/                    working memory: status snapshot and dated log
│
└── docs/                         this field guide, the build plan, meta-analysis summaries
```

The three layers from the [README](README.md) map onto this tree: **library**
(`research/`, `decompose/`), **argument** (`analysis/`, `goal.md`,
`postulation/`) and **machine** (`cli/`, `scripts/`). The **school**
(`first-rodeo/`, `fables/`) is the on-ramp to all three.

---

## 2. How the pieces depend on each other

```
manifest.json ──bun run fetch──► research/*/raw/ ──bun run decompose──► research/*/processed/
                                                                              │
research/repos/ ──read by hand──► decompose/                                  │
                                      │                                       │
                                      └──────────────┬────────────────────────┘
                                                     ▼
                                    analysis/01 → analysis/02 → analysis/YOLO.md
                                                     │
                                                     ▼
                                     goal.md → docs/IMPLEMENTATION.md → cli/src/cipher.rs
```

Read the arrows as "is built from". Each layer cites the one before it. If a
claim in `analysis/YOLO.md` has no path back to a digest or a repo review, treat
it as unsupported.

---

## 3. Top-level files

| File | What it is for | Who may edit |
|---|---|---|
| `README.md` | The friendly front door: what the lab is and why it exists | Lead |
| `goal.md` | The target (Shaivra), milestones P0–P5, non-goals and kill criteria | Lead |
| `AGENTS.md` | Agent write scope (`cli/src/` only), branching rules, hard stops, verification commands | Lead |
| `CLAUDE.md` | Commands, corpus pipeline, manifest schema and layout notes for Claude Code | Lead |
| `Cargo.toml` | Rust workspace: edition 2024, `unsafe_code = "deny"`, clippy pedantic | Lead |
| `Cargo.lock` | Pinned Rust dependencies; committed because this is a binary workspace | Lead |
| `package.json` | Bun scripts: `fetch`, `fetch:papers`, `fetch:repos`, `index`, `decompose`, `typecheck`, `test` | Lead |
| `bunfig.toml` | Sets the Bun test root to `scripts/`, so cloned repos' tests are not picked up | Lead |
| `tsconfig.json` | Strict TypeScript for the scripts (`noUncheckedIndexedAccess`) | Lead |
| `opencode.json` | Turns on LSP support for agents | Lead |
| `.gitignore` | Keeps out `node_modules/`, `target/`, `research/repos/`, raw PDFs and `.txt` extracts | Lead |

---

## 4. Directory by directory

### `research/` — the library

- **`manifest.json`** is the only file you edit to add or remove a source. It has
  four sections, validated by the zod schema in `scripts/lib/manifest.ts`:
  `arxiv[]`, `documents[]`, `manual[]` (sources that block automated download)
  and `repos[]`.
- **`INDEX.md`** is generated by `bun run index`. Never edit it by hand.
- **`<domain>/raw/`** holds downloaded PDFs and their Markdown conversions. It is
  gitignored, so a fresh clone has none until you fetch.
- **`<domain>/processed/`** holds one digest per source: YAML frontmatter, the
  verbatim abstract, a grounded summary and the extracted references. These are
  the files you actually read.

| Folder | Digests | Contents |
|---|---:|---|
| `cryptology/processed/` | 33 | Secure messaging, PQC, metadata privacy, advanced primitives, FHE |
| `mathematics/processed/` | 32 | Isogenies, lattices and SVP, coding theory, non-standard algebra |
| `ancillary/processed/` | 27 | Unclonable/quantum crypto, QKD, LLM steganography, ML cryptanalysis, PUFs |
| `protocols/signal/processed/` | 6 | X3DH, PQXDH, Double Ratchet, ML-KEM Braid, Sesame, XEdDSA |
| `protocols/matrix/processed/` | 4 | Olm, Megolm, Matrix Reloaded, the vodozemac audit |
| `protocols/standards/processed/` | 7 | FIPS 203/204/205, Noise, RFC 9420/9750 (MLS), PQ3 analysis |

- **`repos/`** holds shallow clones (libsignal, vodozemac, matrix-rust-sdk,
  matrix-spec, openmls, mls-rs, libcrux, liboqs, PQClean, tfhe-rs, the-sqisign).
  It is gitignored; run `bun run fetch:repos` to populate it.
- **`.meta/arxiv.json`** caches arXiv metadata so ids are never refetched.
- **`meta-analyses/`** holds cross-paper syntheses. The current one is summarised
  in [the abstract](meta-analysis-abstract.md) and
  [the Feynman explainer](meta-analysis-feynman.md).

### `decompose/` — repository reviews

Nine hand-written, source-level reviews of the cloned repos, plus a README with a
reading order and the exact commits reviewed. They are architectural analysis,
not audits.

| File | Subject |
|---|---|
| `01-base-protocol-anatomy.md` | A 15-step reference pipeline every messaging protocol follows |
| `02-shared-assumptions.md` | What every stack quietly assumes, and a checklist for new constructions |
| `03-signal-libsignal.md` | PQXDH, Double Ratchet, SPQR, Triple Ratchet, Sender Keys, Sealed Sender |
| `04-matrix-stack.md` | Olm, Megolm, and matrix-rust-sdk's device trust |
| `05-mls-implementations.md` | RFC 9420 in OpenMLS and mls-rs |
| `06-pq-primitive-libraries.md` | liboqs, PQClean and libcrux |
| `07-tfhe-rs.md` | Encrypted computation, the odd one out |
| `08-the-sqisign.md` | Isogeny signatures |
| `09-cross-stack-comparison.md` | What is shared, what differs, and why it matters |

### `first-rodeo/` — the beginner course

Five chapters: threat models and goals, the primitives toolbox, reading a
protocol, attack patterns, and tools/practice/ethics. Each ends with something to
produce (a threat sheet, a finding write-up). Start here if the word "nonce" is
unfamiliar.

### `fables/` — the story course

Six fables about Ari the rabbit, Bo the badger, Mira the magpie and Postmaster
Owl. Each fable is told three times: for a five-year-old, a ten-year-old and a
postdoc. They cover AEAD, X3DH, the Double Ratchet, group messaging, PQ hybrids
and protocol attacks.

### `analysis/` — the argument

| File | Role |
|---|---|
| `01-core-of-modern-encryption.md` | What eleven codebases actually build, and six shared blind spots (B1–B6) |
| `02-avenue.md` | Scores the ancillary research clusters against B1–B6 and picks an avenue, with kill criteria |
| `YOLO.md` | The Shaivra Quad Ratchet design sketch. Every property is a **[CLAIM]** |

### `postulation/`

`signal-wireguard-composite.md` is an earlier, broader set of research theses (for
example, hybrid key establishment by default). It predates the Shaivra avenue and
is kept as context.

### `cli/` — the machine

The `shaivra-cli` crate, which builds the `shaivra` binary. With no arguments it
prints the Metacogna splash. `encrypt` and `decrypt` fail closed with exit code 3
and write nothing. See [04 — Critical files](04-critical-files.md) for a
file-by-file walkthrough.

### `rules/`

`rust.md` is the review gate for all Rust: no `unsafe`, no `unwrap` on input
paths, typed errors, `Zeroizing` secrets, constant-time comparison, and
versioned `shaivra/...` domain-separation labels.

### `scripts/` — corpus tooling (Bun + TypeScript)

| Script | Does |
|---|---|
| `fetch-papers.ts` | Fetches arXiv metadata, downloads PDFs atomically, converts them with `pdftotext` |
| `fetch-repos.ts` | Shallow-clones or fast-forwards the reference repos |
| `build-index.ts` | Regenerates `research/INDEX.md` from the manifest |
| `decompose.ts` | Scaffolds `processed/` digests and checks for leftover `TODO` markers |
| `lib/*.ts` | Shared helpers (arXiv, download, manifest schema, paths), each with a `.test.ts` |

### `src/state/`

Documentation, not source code. `status.md` is the current snapshot (phase, next
steps, open questions). `log.md` is an append-only dated diary.

### `docs/`

This field guide, plus `IMPLEMENTATION.md` (the step-by-step build plan with
gates and decisions D1–D7) and the two meta-analysis summaries.

---

## 5. Generated versus hand-written

| Generated (do not edit) | Hand-written (edit with care) |
|---|---|
| `research/INDEX.md` | `research/*/processed/*.md` summaries (the scaffold is generated, the summary is not) |
| `research/.meta/arxiv.json` | Everything in `decompose/`, `analysis/`, `first-rodeo/`, `fables/` |
| `research/*/raw/` (gitignored) | `research/manifest.json` |
| `research/repos/` (gitignored) | `cli/`, `scripts/`, `docs/` |
| `target/`, `node_modules/` | |

`bun run decompose --force` regenerates digest scaffolds **and overwrites the
hand-written summaries**. Never run it once summaries exist.

---

## 6. Where to go next

- New to cryptography: [02 — Learning journey](02-learning-journey.md), stage 1.
- Want the ideas without the files: [03 — Cryptography primer](03-cryptography-primer.md).
- Want to change code: [04 — Critical files](04-critical-files.md).
