# The Shaivra Field Guide

> A research lab for novel encryption — and a guided way through it.

`enc-shaivra` is three things at once:

| Layer | What it is | Where it lives |
|---|---|---|
| **A library** | A curated corpus of papers, protocol specifications and reference implementations, plus one-page digests | `research/`, `decompose/` |
| **An argument** | A scored research avenue, a design sketch for a new ratchet, and pre-registered reasons the idea might die | `analysis/`, `goal.md`, `postulation/` |
| **A machine** | A fail-closed Rust CLI scaffold and the Bun tooling that keeps the corpus reproducible | `cli/`, `scripts/` |

The repository is deliberately honest about the boundary between those layers. The
corpus is real. The analysis is reasoned. The CLI is a scaffold. **No cipher code
exists yet**, and nothing in the repository may pretend that it does.

---

## Shaivra in one paragraph

**Shaivra** is a proposed messaging ratchet. It keeps Signal's Triple Ratchet
unchanged on the visible channel, and runs a second, hidden lane beside it: a
sparse continuous key agreement (SCKA) whose Classic McEliece ciphertexts and
SQIsign signatures travel inside ordinary LLM-generated text. A leftover-hash
extractor over hedged entropy — OS randomness, ratchet state, and optionally a
device-bound PUF share — folds that lane into the root key as a fourth ratchet
strand. Cross-lane transcript commitments make a silently cloned device diverge
from the honest one.

Every property of that construction is a **[CLAIM]** until it has a reduction.
The first gate, P0, is a Tamarin proof that a malicious covert key cannot weaken
the visible lane. If that proof fails, the project stops. See `goal.md` and
`analysis/YOLO.md`.

---

## What is real right now

| Thing | Status |
|---|---|
| Research corpus | 92 arXiv papers, 17 protocol/standard documents, 12 reference repositories listed, 2 manual-download entries |
| Per-paper digests | 109 processed files; a handful still carry `TODO(summary)` markers |
| Deep repository reviews | 9 hand-written analyses in `decompose/` |
| Research avenue | Scored and written in `analysis/01-core-of-modern-encryption.md` and `analysis/02-avenue.md` |
| Construction sketch | Written in `analysis/YOLO.md`, explicitly unproven |
| Rust CLI | Splash screen and fail-closed `encrypt`/`decrypt`; no backend |
| Tests | 14 Rust tests covering the scaffold's observable behaviour |
| Formal proofs | None yet |
| Production readiness | None; this is a laboratory |

---

## The documents

| Document | The question it answers |
|---|---|
| [01 — Repository map](01-repository-map.md) | What is every top-level section, directory and critical file for? |
| [02 — Learning journey](02-learning-journey.md) | In what order do I learn this, and how do I make it stick? |
| [03 — Cryptography primer](03-cryptography-primer.md) | How does the cryptography stack actually work, from AEAD to the fourth strand? |
| [04 — Critical files](04-critical-files.md) | Which files matter most, and what should I notice in each one? |
| [05 — Glossary](05-glossary.md) | What does that term or symbol mean? |
| [06 — Workbook](06-exercises.md) | Can I retrieve and use what I think I learned? |
| [Implementation guide](IMPLEMENTATION.md) | In what order is Shaivra built, what gates each step, and what was decided? |
| [Meta-analysis abstract](meta-analysis-abstract.md) | What did the cross-corpus meta-analysis conclude, in one page? |
| [Meta-analysis, Feynman-style](meta-analysis-feynman.md) | Can someone with no background understand those findings? |

---

## Three ways to use this guide

### The 30-minute tourist

1. Read this page.
2. Read [`01 — Repository map`](01-repository-map.md), sections 1–3.
3. Run the scaffold:

   ```bash
   cargo run -p shaivra-cli -- --help
   cargo run -p shaivra-cli
   cargo run -p shaivra-cli -- encrypt
   ```

   The last command exits `3` and writes nothing. That is the point.

4. Read `goal.md`.
5. Stop. You now know what the lab is for.

### The six-week student

Follow [`02 — Learning journey`](02-learning-journey.md). It sequences the
repository into eight stages, from threat models to a teach-back capstone, with a
weekly schedule and spaced-repetition checkpoints.

### The builder

Read, in this order:

1. [`Implementation guide`](IMPLEMENTATION.md) — the step-by-step build plan, its
   gates, and the settled decisions D1–D7.
2. [`04 — Critical files`](04-critical-files.md), especially the CLI walkthrough.
3. `cli/src/cipher.rs` — the seam a real construction plugs into.
4. `rules/rust.md` — the review gate.
5. `AGENTS.md` — the write boundary.
6. `src/state/status.md` — what is actually next.

---

## The learning loop

The curriculum is built on five effects that reliably make learning effortful
and durable:

1. **Retrieval** — close the document and reconstruct the idea from memory.
2. **Elaboration** — connect it to something you already know, and to another
   file in the repository.
3. **Interleaving** — mix protocol reading, paper reading and code reading
   instead of doing one kind for weeks.
4. **Spacing** — revisit at day 1, day 3, day 7 and day 21.
5. **Teach-back** — explain it at three depths: a curious child, a smart
   teenager, a skeptical postdoc.

> Neuroplasticity is not a muscle you exhaust with volume. It responds to
> novelty, difficulty, feedback and consolidation. If a session feels smooth and
> familiar, it is probably not changing much. If it feels slightly too hard, you
> are in the right place.

---

## Ground rules

1. **The corpus is read-mostly.** Do not run `bun run fetch`, `bun run
   fetch:papers`, `bun run fetch:repos`, or `bun run decompose --force` unless
   you intend to mutate the curated corpus. `--force` can overwrite hand-written
   summaries.
2. **A claim is not a proof.** Anything marked **[CLAIM]** in `analysis/YOLO.md`
   is a design bet. Treat it as a hypothesis with a named test, not as a result.
3. **No placeholder cryptography.** The CLI fails closed on purpose. Do not add
   fake ciphertext, test-only "encryption" outside a `#[cfg(test)]` fake, or
   output that could be mistaken for a working construction.
4. **Stay inside the write boundary when editing code.** `AGENTS.md` limits agent
   edits to `cli/src/`. `cli/tests/` is the lead-owned acceptance suite. If a
   task needs an edit elsewhere, stop and ask.
5. **Branch from `develop`.** `develop` is the working branch; `main` is the
   release line and moves only on an explicit promotion.
6. **Lab only.** Read `first-rodeo/05-tools-practice-and-ethics.md` before doing
   any offensive work. Test only systems you own or are authorised to test.

---

## A note on the name

The project is named after **Shaivra**, the construction described in
`analysis/YOLO.md`. The crate and binary are `shaivra-cli` and `shaivra`. The
Metacogna splash is the lab's wordmark; it is not a claim about the cipher.

Start with the [repository map](01-repository-map.md), or jump straight to the
[learning journey](02-learning-journey.md).
