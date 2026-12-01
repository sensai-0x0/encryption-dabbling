# 02 — Learning journey

> **Field guide:** [README](README.md) · [01 Repository map](01-repository-map.md) · **02 Learning journey** · [03 Cryptography primer](03-cryptography-primer.md) · [04 Critical files](04-critical-files.md) · [05 Glossary](05-glossary.md) · [06 Workbook](06-exercises.md)

Eight stages, six weeks, about five hours a week. Each stage says what to read,
what to produce, and how to check that it stuck. The order follows the
repository's own layers: first the attacker, then the tools, then real protocols,
then the argument for something new.

You do not need a maths background. You need patience with feeling lost for a
while, which is the normal state of learning cryptography.

---

## How each stage works

Every stage has the same four parts:

1. **Read** — the files, in order.
2. **Make** — one artefact you write yourself. Keep them in a personal notes
   folder outside the repository.
3. **Check** — the matching section of [06 — Workbook](06-exercises.md). Do it
   with the documents closed.
4. **Revisit** — the spacing checkpoint, described at the end of this page.

If the check goes badly, that is information, not failure. Re-read only the part
you missed, then try again the next day.

---

## Stage 1 — Who is the attacker? (week 1)

**Read**
- `first-rodeo/01-threat-models-and-security-goals.md`
- `fables/01-the-magpie-and-the-sealed-letters.md`, the five-year-old and
  ten-year-old tellings

**Make** a threat sheet for a group chat you actually use, using the template at
the end of first-rodeo 01. Name the attacker, what they can do, and three things
that must stay true.

**Check** Workbook §1.

**You're ready to move on when** you can explain, without notes, why "the
attacker knows the algorithm" (Kerckhoffs's principle) is the starting
assumption, not a weakness.

## Stage 2 — The toolbox (week 1)

**Read**
- `first-rodeo/02-primitives-toolbox.md`
- [03 — Cryptography primer](03-cryptography-primer.md), §1–§3

**Make** a one-page table with a row per primitive (hash, MAC, AEAD, HKDF,
Diffie–Hellman, signature, KEM): what goes in, what comes out, and what it
promises.

**Check** Workbook §2.

## Stage 3 — Reading a real protocol (week 2)

**Read**
- `first-rodeo/03-reading-a-protocol.md`
- `fables/02-the-sleeping-badgers-key-cupboard.md` (all three tellings)
- `research/protocols/signal/processed/` — the X3DH and PQXDH digests

**Make** the four artefacts first-rodeo 03 asks for, for X3DH: a message
sequence diagram, a state machine per role, the key schedule and a checks list.

**Check** Workbook §3.

## Stage 4 — Ratchets and healing (week 3)

**Read**
- `fables/03-the-mill-that-forgot-old-keys.md`
- [03 — Cryptography primer](03-cryptography-primer.md), §4–§5
- `decompose/03-signal-libsignal.md`, sections 3–4

**Make** a timeline sketch. Mark a moment when a phone is compromised. Shade
which past messages stay safe (forward secrecy) and when future messages become
safe again (post-compromise security).

**Check** Workbook §4.

## Stage 5 — Groups and the quantum question (week 3–4)

**Read**
- `fables/04-the-village-of-a-thousand-doors.md`
- `fables/05-the-bridge-of-two-riddles.md`
- `decompose/04-matrix-stack.md` §1 and `decompose/05-mls-implementations.md`
  (skim)
- [03 — Cryptography primer](03-cryptography-primer.md), §6–§7

**Make** a three-column comparison: Signal Sender Keys, Megolm, MLS. Rows: who
can read old messages, how removal works, whether everyone sees the same
transcript.

**Check** Workbook §5.

## Stage 6 — How things break (week 4)

**Read**
- `first-rodeo/04-attack-patterns.md`
- `fables/06-the-imp-who-wore-yesterdays-mask.md`
- `decompose/02-shared-assumptions.md`

**Make** run the checklist at the end of first-rodeo 04 over your Stage 3 X3DH
artefacts. Record at least one attack the protocol prevents and the exact check
that prevents it.

**Check** Workbook §6.

## Stage 7 — The argument for something new (week 5)

**Read**
- `analysis/01-core-of-modern-encryption.md`
- `analysis/02-avenue.md`
- `analysis/YOLO.md`
- [03 — Cryptography primer](03-cryptography-primer.md), §8
- [Meta-analysis abstract](meta-analysis-abstract.md)

**Make** a one-page steelman *and* a one-page attack on Shaivra. The attack
page should name which kill criterion in `goal.md` you think fails first, and
why.

**Check** Workbook §7.

## Stage 8 — Teach-back capstone (week 6)

**Read**
- `docs/IMPLEMENTATION.md` §1–§5
- `cli/src/cipher.rs` and `cli/src/lib.rs`
- [04 — Critical files](04-critical-files.md)

**Make** three explanations of the Quad Ratchet, each on its own page:
1. For a curious child (no jargon, one picture).
2. For a smart teenager (the lanes, the combiner, why it might fail).
3. For a skeptical postdoc (the threat model A1–A4, gate P0, and the open
   entropy-independence flaw in IMPLEMENTATION §8.3).

**Check** Workbook §8, then ask someone to read your postdoc page and find a
hole. If they can't find one, ask someone harder.

---

## Weekly schedule

| Week | Stages | Rough split |
|---|---|---|
| 1 | 1, 2 | 2 h reading, 2 h making, 1 h checking |
| 2 | 3 | 2 h reading, 2.5 h artefacts, 0.5 h check |
| 3 | 4, start 5 | Interleave: a fable, then a decompose section, then the primer |
| 4 | finish 5, 6 | Attack patterns are dense; read in two sittings |
| 5 | 7 | Read YOLO twice: once generously, once hostilely |
| 6 | 8 | Mostly writing. Revisit any stage that felt shaky |

## Spacing checkpoints

After finishing a stage, put four dates in a calendar: **day 1, day 3, day 7
and day 21**. On each date, spend ten minutes:

1. Close everything.
2. Write the stage's key idea from memory in three sentences.
3. Open the Workbook section and answer two questions you haven't answered yet.
4. Note anything you got wrong. That's what you revisit next time.

## Interleaving rule

Never do the same kind of reading for more than an hour. Rotate between a
**story** (`fables/`), a **specification** (`research/protocols/`), an
**implementation review** (`decompose/`) and **code** (`cli/`, `research/repos/`).
Switching feels slower. It is the point: it forces you to rebuild the idea
in a new frame each time.

## If you get stuck

- Unknown term: [05 — Glossary](05-glossary.md).
- Lost in the tree: [01 — Repository map](01-repository-map.md).
- The idea won't land: read the five-year-old telling of the nearest fable, then
  come back.
- Still stuck after two days: write down the exact sentence that stops you. That
  sentence is your next research question.
