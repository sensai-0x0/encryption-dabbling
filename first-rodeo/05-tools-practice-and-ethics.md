# 05 — Tools, Practice and Ethics

Reading teaches you the shapes. **Breaking things yourself** teaches you to see them. This file covers a hands-on starter, a progression of practice platforms and tools, a workflow for analysing a real protocol, and the rules of the road.

---

## Hands-on 1: nonce reuse in 60 seconds

Save this as `nonce-reuse.ts` anywhere *outside* `research/` and run `bun nonce-reuse.ts`:

```ts
import { createCipheriv, randomBytes } from "node:crypto";

const key = randomBytes(32);
const nonce = randomBytes(12); // BUG: the same nonce is used for two messages

const seal = (msg: string): Buffer => {
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  return Buffer.concat([cipher.update(msg, "utf8"), cipher.final()]);
};

const p1 = "attack at dawn!!";
const p2 = "retreat at noon!";
const c1 = seal(p1);
const c2 = seal(p2);

// The attacker sees only c1 and c2, and knows (or guesses) p1 — e.g. a fixed header.
const keystream = c1.map((b, i) => b ^ p1.charCodeAt(i));
const recovered = Buffer.from(c2.map((b, i) => b ^ (keystream[i] ?? 0)));
console.log(recovered.toString("utf8")); // -> "retreat at noon!"
```

The attacker never touched the key. "AES-256-GCM" sounds unbreakable, but one repeated nonce undid it. That's the lesson of file 02 in practice: **the glue broke, not the primitive.**

**Extension.** Make `p1` only partially known, say the first 6 bytes, and recover what you can of `p2`. Then read about "crib dragging".

---

## Practice progression

| Stage | Resource | Why |
|---|---|---|
| 1 | **[Cryptopals](https://cryptopals.com)** sets 1–4 | You implement and break ECB, CBC padding oracles, CTR nonce reuse and MAC length extension yourself. This is the best on-ramp available. |
| 2 | **[CryptoHack](https://cryptohack.org)** | Guided challenges on RSA, DH, elliptic curves, lattices and AES internals, with a community to help. |
| 3 | Cryptopals sets 5–8 | DH and SRP protocol attacks, RSA oracles, DSA nonce attacks, GCM nonce reuse. |
| 4 | Re-derive a published attack | Pick one from file 04 (e.g. Lowe's attack) and reproduce it on paper from the original protocol. |
| 5 | Model a real protocol formally | See the tools below. Start with a toy, then X3DH. |
| 6 | Read a real implementation | e.g. `vodozemac` (Olm/Megolm in Rust) or `libsignal`. Compare the code's checks with the spec's (file 03, artefact d). |

Recommended books: **Aumasson, *Serious Cryptography* (2nd ed.)** for practical primitives; **Boneh & Shoup, *A Graduate Course in Applied Cryptography*** (free online) for the games and proofs; and **Menezes et al., *Handbook of Applied Cryptography*** (free online) as a reference.

---

## Tools

### Formal protocol analysis

These tools encode the protocol and the attacker (Dolev–Yao) and *search for attacks automatically*. They've found real bugs in 5G AKA, TLS 1.3 drafts, PQXDH drafts and more.

| Tool | Style | Beginner notes |
|---|---|---|
| **[ProVerif](https://bblanche.gitlabpages.inria.fr/proverif/)** | Applied pi-calculus, automatic | The easiest start. Its manual includes Needham–Schroeder as a tutorial. |
| **[Tamarin](https://tamarin-prover.com)** | Multiset rewriting, interactive or automatic | Handles DH and state well. It has a good manual and examples, and a steeper curve than ProVerif. |
| **[Verifpal](https://verifpal.com)** | Simplified, readable language | Gentle intro, less rigorous. Fine for building intuition. |
| **CryptoVerif** | Computational proofs | Later. It proves things, rather than finding attacks. |

**A good first formal project:** model the broken toy handshake from file 03 in ProVerif, watch it find the attack, apply the fix, and watch the attack disappear.

### Maths and scripting

- **SageMath** for number theory, elliptic curves, lattices and finite fields. This is essential for anything in `research/mathematics/`.
- **Python `cryptography` / PyCryptodome** or **bun + `node:crypto` / `@noble/*`** for quick experiments.

### Traffic and implementation

- **Wireshark** (with key-log files for TLS) to see what's really on the wire.
- **mitmproxy** to intercept and modify *your own* traffic in a lab.
- **Fuzzers** (cargo-fuzz, AFL++) and **constant-time checkers** (e.g. dudect-style timing tests) for implementation-level work.

---

## A workflow for analysing a real protocol

1. **Threat sheet** (file 01). Write down the claimed goals and the adversary model.
2. **Four artefacts** (file 03): sequence, state machine, key schedule and checks list.
3. **Pattern sweep** (file 04). Run the checklist and write down every "hmm".
4. **Literature check.** Search for prior analyses. The corpus in this repo (`bun run fetch`, then `/decompose-research` on a `raw/` folder) gives you digests to grep. Many "new" findings are known, and that's fine, because rediscovering them is how you learn.
5. **Model it.** Encode the suspicious part in ProVerif or Tamarin.
6. **Confirm in a lab.** Reproduce against *your own* local deployment.
7. **Write it up.** Use the template below.

Keep speculative constructions and theses in `postulation/` and new experimental code in its own top-level folder, per the project `CLAUDE.md`.

### Finding write-up template

```markdown
## Finding: <short name>

**Protocol / version / component:**
**Adversary model required:** (passive / active network / malicious server / ...)
**Goal violated:** (e.g. post-compromise security, identity binding)
**Pattern:** (from 04 — e.g. replay, UKS, downgrade)

### Description
### Attack steps (message sequence)
### Preconditions and limitations
### Evidence (formal model / lab reproduction)
### Suggested fix
### Prior art (have others found this? cite)
```

Be explicit about **preconditions**. "A malicious server can X" is a very different claim from "a passive network observer can X". Overclaiming is the fastest way to lose credibility.

---

## Ethics and the law

- **Only test what you own or are explicitly authorised to test.** Run your own servers and clients in a lab. Never attack other people's accounts, devices or live production services.
- **Responsible disclosure.** If you find a real issue in deployed software, report it privately through the vendor's security policy. Signal, Matrix (matrix.org/security-disclosure-policy) and most major projects publish one. Give them reasonable time, typically 90 days, before publishing.
- **Respect access controls,** including in research tooling. For example, this repo lists IACR ePrint papers as `manual[]` rather than scraping around the 403.
- Laws on computer misuse (e.g. the UK Computer Misuse Act, the US CFAA) apply to hobbyists too. Lab-only work on your own systems keeps you clearly on the right side.

---

## Where to go next

- Finish Cryptopals sets 1–3.
- Produce the four artefacts for **X3DH**, then for **Megolm**, and compare their goals (file 01) side by side.
- Read the 2023 Matrix vulnerabilities paper with the file 04 checklist open, and tag each attack with its pattern.
- Model one Noise pattern in ProVerif and check the spec's claimed properties.

Welcome to the rodeo. 🤠

---

**Previous:** [04 — Attack patterns](04-attack-patterns.md) · **Start:** [01 — Threat models](01-threat-models-and-security-goals.md)
