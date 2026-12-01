# 06 — Workbook

> **Field guide:** [README](README.md) · [01 Repository map](01-repository-map.md) · [02 Learning journey](02-learning-journey.md) · [03 Cryptography primer](03-cryptography-primer.md) · [04 Critical files](04-critical-files.md) · [05 Glossary](05-glossary.md) · **06 Workbook**

Exercises for each stage of the [learning journey](02-learning-journey.md). Do
them **with every document closed**. Answering from memory is what makes it
stick; looking it up first only feels like learning.

Each section has three kinds of question:

- **Recall** — can you retrieve the idea?
- **Apply** — can you use it on something new?
- **Stretch** — can you find where it breaks?

Every question ends with a pointer (→) to where the answer lives. Check yourself
*after* writing your answer, and mark what you got wrong. Those are the
questions to revisit on your spacing days.

---

## §1 Threat models (Stage 1)

**Recall**
1. State Kerckhoffs's principle in one sentence. Why is it the starting
   assumption rather than a pessimistic one? → `first-rodeo/01-threat-models-and-security-goals.md` §1
2. Name three different attackers a messaging app should consider, and one thing
   each can do. → `first-rodeo/01-threat-models-and-security-goals.md` §2
3. What is the difference between a *security goal* and a *threat model*? →
   `first-rodeo/01-threat-models-and-security-goals.md` §2–§3

**Apply**
4. In the magpie fable, Mira can look at, drop, delay, reorder or modify
   messages, and copy one to deliver it again. Map each ability to a real network
   attacker capability. → `fables/01-the-magpie-and-the-sealed-letters.md` (postdoc telling)
5. Write the threat sheet for your own group chat. Which of its goals would you
   most like to drop if you had to, and what would you lose? → `first-rodeo/01-threat-models-and-security-goals.md` §5

**Stretch**
6. A protocol promises confidentiality against a network attacker. Describe an
   attacker it never promised to handle, and explain why that is not a "break".

## §2 The toolbox (Stage 2)

**Recall**
1. What two properties does an AEAD give, and what does associated data add? →
   Primer §1
2. What does HKDF's *info* string do, and why does Shaivra version its labels? →
   Primer §3; `rules/rust.md` §Secrets
3. What is the practical difference between Diffie–Hellman and a KEM? → Primer §4

**Apply**
4. Classic McEliece 348864 has a 261,120 B public key and a 96 B ciphertext. If
   you had a channel that carries a few hundred bytes a week, which part would
   you send over it, and which over a normal channel? → Primer §9
5. Why is reusing an AEAD nonce worse than reusing a hash input? →
   `first-rodeo/04-attack-patterns.md` §6

**Stretch**
6. A colleague proposes deriving the encryption key and the MAC key with the
   same HKDF info string "keys". What goes wrong?

## §3 Reading a protocol (Stage 3)

**Recall**
1. Name the four artefacts first-rodeo 03 asks you to produce for any protocol.
   → `first-rodeo/03-reading-a-protocol.md` §2
2. In X3DH, what does Bob upload in advance, and why? → Primer §5
3. What does PQXDH add to X3DH, and what is the "concatenation combiner"? →
   Primer §5

**Apply**
4. Draw the X3DH message sequence from memory. Mark which DH outputs
   authenticate Alice, which authenticate Bob, and which give freshness. →
   `research/protocols/signal/processed/signal-x3dh.md`
5. Explain why the PQXDH output stays secret if a quantum computer breaks X25519
   but not ML-KEM. Then explain the reverse case.

**Stretch**
6. The one-time prekeys run out and Bob's bundle has none left. What property
   weakens, and why? → `decompose/03-signal-libsignal.md` §2

## §4 Ratchets (Stage 4)

**Recall**
1. Define forward secrecy and post-compromise security in one sentence each. →
   Primer §6
2. Which half of the Double Ratchet gives which property? → Primer §6
3. Why does Megolm have no PCS? → Primer §6, §8

**Apply**
4. An attacker copies Alice's phone state at noon and then only listens. Using
   your Stage 4 timeline, say which messages they can read and when they lose
   access. → Primer §6
5. Now the attacker stays *active*, sending forged ratchet messages. Does PCS
   still save Alice? What does Shaivra's clone tripwire try to add here? →
   Primer §9; `analysis/YOLO.md` §6

**Stretch**
6. Why must a receiver keep "skipped message keys", and what attack does keeping
   them too long enable? → `fables/03-the-mill-that-forgot-old-keys.md`; `first-rodeo/04-attack-patterns.md` §13

## §5 Groups and post-quantum (Stage 5)

**Recall**
1. Why can't SPQR attach a full ML-KEM exchange to every message? → Primer §7
2. What is an SCKA, and what does "sparse" mean? → Primer §7; Glossary
3. What does *Send and Pretend* (2607.27510) show about group chats? → Primer §8

**Apply**
4. Fill in from memory: for Sender Keys, Megolm and MLS, who can read old
   messages, how removal works, and whether everyone sees one transcript. →
   Primer §8
5. To break the Triple Ratchet, what must an attacker break? Compare that with
   PQXDH alone. → Primer §5, §7

**Stretch**
6. MLS has a transcript-consistency hook. Signal groups don't. Name one thing
   that makes adding it to Signal groups hard. → `decompose/05-mls-implementations.md`;
   `research/meta-analyses/2026-12-02-novel-encryption-primitives-cross-corpus.md`,
   Converging Evidence 5

## §6 Attacks (Stage 6)

**Recall**
1. List the five message-level attacks in first-rodeo 04 §A. →
   `first-rodeo/04-attack-patterns.md` §A
2. What is an unknown-key-share attack? → `first-rodeo/04-attack-patterns.md` §3
3. What did the APQKE-DR paper (2611.32024) find about Hamming-weight checks on
   keys? → IMPLEMENTATION §8.4

**Apply**
4. Run the first-rodeo 04 checklist over your X3DH artefacts. Name one check
   that blocks a replay. → `first-rodeo/04-attack-patterns.md` closing checklist
5. Explain *ambiguous encoding* and point to the line in IMPLEMENTATION Step 0
   that defends Shaivra's combiner against it. → `first-rodeo/04-attack-patterns.md` §10;
   IMPLEMENTATION §3 item 2

**Stretch**
6. Pick one assumption from `decompose/02-shared-assumptions.md` that you think
   is weakest in practice. Design a lab experiment (on systems you own) that
   would test it. Read `first-rodeo/05-tools-practice-and-ethics.md` §Ethics first.

## §7 The argument (Stage 7)

**Recall**
1. State observation B6 in your own words. Why does it point toward
   steganography? → `analysis/01-core-of-modern-encryption.md` §6; Primer §9
2. What are Shaivra's four kill criteria in `goal.md`? → `goal.md`
3. What does the covert lane *not* buy, by design? → IMPLEMENTATION §1.1

**Apply**
4. Add up the 336 B covert payload from its parts without looking. What does it
   become after rate-½ fountain coding? → IMPLEMENTATION Appendix A
5. If measured capacity comes in at 200 B a week, what does the build plan say
   to do? → IMPLEMENTATION §5.2, §12

**Stretch**
6. IMPLEMENTATION §8.3 says YOLO's "any one source" entropy claim is false with
   a public seed. Explain the attack in two sentences. The lead chose fix (b):
   say what it protects against, and the one case it does not cover.
7. The [meta-analysis](meta-analysis-abstract.md) ranks this direction first
   because it is cheap to test, not because it is likely to work. Is that a good
   reason to pursue it? Argue both sides.

## §8 Capstone (Stage 8)

**Recall**
1. Which method in `cli/src/cipher.rs` is the fail-closed gate, and when does the
   CLI check it? → [04](04-critical-files.md) §2
2. Why does `Request` have a hand-written `Debug`? → `cli/src/cipher.rs`
3. Map each exit code (0–3) to its meaning. → [04](04-critical-files.md) §2

**Apply**
4. Run these and predict each exit code and output *before* pressing enter:

   ```bash
   cargo run -p shaivra-cli
   cargo run -p shaivra-cli -- --version
   cargo run -p shaivra-cli -- encrypt --out /tmp/x.bin
   cargo run -p shaivra-cli -- frobnicate
   ```

   Then check whether `/tmp/x.bin` exists, and explain why. → `cli/tests/cli.rs`
5. List, in order, the four changes Step 8 makes to wire a real backend in. →
   [04](04-critical-files.md) §2

**Stretch**
6. Write the three teach-back pages described in Stage 8. Give the postdoc page
   to the most skeptical reader you know.

---

## Scoring yourself

Don't grade for points. After each session, sort your answers into three piles:

| Pile | Meaning | Next step |
|---|---|---|
| **Solid** | Right, from memory, quickly | Revisit at day 21 only |
| **Shaky** | Right, but slow or partly looked up | Revisit at day 3 and day 7 |
| **Missed** | Wrong or blank | Re-read the pointer today, retry tomorrow |

A good session has a few in every pile. All solid means the questions are too
easy for you now: jump to the Stretch questions.
