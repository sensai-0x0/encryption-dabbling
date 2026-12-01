---
title: "The Imp Who Wore Yesterday's Mask"
thesis: "Most protocol breaks exploit composition rather than a fallen mathematical primitive: replay, identity misbinding, downgrade, nonce reuse, oracles, state rollback, and weak entropy must be hunted with an explicit threat model, precise state machine, authenticated transcript, and evidence that implementations honour the design."
audiences:
  - "an intelligent five-year-old"
  - "an intelligent ten-year-old"
  - "a postdoctoral researcher"
protocols:
  - "protocol state machines"
  - "transcript binding"
  - "Dolev–Yao analysis"
  - "formal verification"
source_basis:
  - "../first-rodeo/01-threat-models-and-security-goals.md"
  - "../first-rodeo/03-reading-a-protocol.md"
  - "../first-rodeo/04-attack-patterns.md"
  - "../first-rodeo/05-tools-practice-and-ethics.md"
  - "../research/cryptology/processed/2609.11882-from-specs-to-apps-verifying-and-monitoring-models.md"
  - "../research/cryptology/processed/2611.32024-apqke-dr-entropy-failure-analysis-of-a-post.md"
---

# The Imp Who Wore Yesterday's Mask

## For an intelligent five-year-old

There was a little imp who could not open Beaver's strongest lock. So he did not try.

On Monday, he found last week's party invitation and delivered it again. Ari prepared two parties. “A real invitation can still be an **old** invitation,” Beaver explained. “Write a fresh number on it and keep track.”

On Tuesday, the imp swapped name tags. Ari thought she shared a secret with Bo; Bo thought he shared one with the imp. “Put both names inside the sealed agreement,” said Beaver, “and check the names before you trust them.”

On Wednesday, the imp suggested, “Why use your strong new lock? Your grandfather's rusty lock is friendlier.” “Remember and seal the whole choice,” said Beaver, “not just the final key.”

On Thursday, he asked Bo hundreds of odd questions: “Was that seal almost right? What about this one?” Bo's different answers became clues. “Check the seal first, and do not give useful secret-dependent answers.”

On Friday, he restored Ari's old notebook from a backup. She accidentally reused a ribbon number. Then he exchanged her unpredictable dice for dice that always rolled three.

“I give up,” said the imp on Saturday. “Your locks are strong, but your routines were much easier to pick.”

Beaver wrote a rulebook: fresh invitations, names in seals, whole agreements remembered, no clue-giving answers, careful backups, and good dice.

He also tested the rulebook in his own workshop, never by sneaking into somebody else's house.

**Moral:** A strong lock can still be used badly. Ask what an attacker can repeat, rename, swap, replay, restore, or predict.

## For an intelligent ten-year-old

The imp used a small bag of tricks, but each attacked a different protocol assumption.

**Replay.** He sent an old valid message again. The fix was not a stronger cipher; it was an authenticated nonce, counter, or timestamp plus a receiver that checked state. Some protocols intentionally permit replay for speed. TLS 1.3 0-RTT early data is an example, so applications must not treat it as automatically replay-safe.

**Unknown key share and man-in-the-middle.** He made Ari and Bo disagree about who shared a key. Both identities and the session's important values needed to be bound into the signed or MACed transcript and derived key. Checking that a signature is valid was not enough if it signed the wrong context.

**Downgrade.** He changed negotiation so the parties chose a weaker option. Authenticating only the finished key did not stop this; the negotiated choices and transcript had to be authenticated too.

**Nonce and state attacks.** He restored a snapshot or replayed a setup message until a key was reinstalled and counters reset. A nonce rule written on paper did not help if the implementation rolled back.

**Oracles.** He used different errors, timings, or behaviours to learn whether secret checks passed. The receiver needed to authenticate before revealing useful secret-dependent differences, and implementations needed constant-time behaviour where required.

**Encoding and cross-context tricks.** He found two structured messages that serialised to the same bytes, or reused a key from one protocol in another. Canonical, unambiguous encoding and domain-separated keys stopped whole families of confusion.

**Bad randomness.** He predicted keys instead of solving hard mathematics. Good key generation and a trustworthy entropy path were part of the protocol in practice.

Beaver drew every message in order, every state transition, every key derivation, and every receiver check. Then he asked what happened if each message arrived twice, early, late, in the wrong state, or not at all.

**Moral:** Analyse the whole system: messages, states, keys, checks, storage, errors, and randomness. Most interesting attacks live in the glue.

## For a postdoc

The imp's curriculum vitae was a taxonomy of composition failures.

For replay, the question was not merely whether \(N\) or a counter appeared on the wire, but whether it was authenticated and whether acceptance state advanced monotonically. TLS 1.3 0-RTT supplied the important counterexample to “standard means replay-safe”: early data is replayable by design. KRACK supplied a different lesson—replaying handshake message 3 induced key reinstallation and nonce reset.

For unknown key share, Mira asked for an agreement of the form “Alice believes \(k\) is shared with Bob while Bob believes it is shared with Alice,” not merely two indistinguishable random strings. Lowe's Needham–Schroeder attack and the toy handshake in `first-rodeo` show why signatures must cover the peer's ephemeral value, identities, and session context. Transcript and KDF binding are related but not interchangeable checks.

For downgrade and cross-protocol attacks, the imp targeted negotiation and key reuse. FREAK, Logjam, POODLE, and DROWN were variations on context escaping the authenticated key schedule. Domain separation, canonical encoding, and full-transcript authentication were protocol mechanisms, not primitive upgrades.

For decryption and padding oracles, observable behaviour before integrity verification became an adversarial interface. Lucky Thirteen reminded the Guild that “no explicit error” did not mean “no oracle”; timing is output.

For state compromise, snapshots and multi-device synchronization violated assumptions that state was monotonic and old keys were absent. For side channels and entropy, APQKE-DR made the boundary explicit: ProVerif could establish properties in a Dolev–Yao model with ideal primitives and fresh randomness while an implementation-level RNG attack recovered the root key. Formal success did not refute the attack because the attack falsified a model assumption.

Beaver therefore demanded four artefacts before celebration: a complete message sequence, per-role state machines, a labelled key schedule, and receiver checks. He then asked of every field: who chooses it, what authenticates it, what binds it into the key, and what happens if it is repeated, omitted, reordered, or restored?

ProVerif and Tamarin searched symbolic adversary behaviours; computational proofs addressed different guarantees. Runtime conformance work such as SpecMon addressed yet another gap: whether observed application behaviour conformed to the verified model, relative to instrumentation and abstraction. None of these alone certified the physical mill.

Finally, Beaver tested only systems he owned or was authorised to examine and disclosed real vulnerabilities privately. An attack narrative without preconditions was just another fable—and not a rigorous one.

**Moral:** Security claims are conditional statements about a model. Enumerate the attacker's capabilities, prove the protocol inside that model, test the implementation against it, and state non-goals before the imp states them for you.

### Source trail

[`first-rodeo` 03](../first-rodeo/03-reading-a-protocol.md), [04](../first-rodeo/04-attack-patterns.md), and [05](../first-rodeo/05-tools-practice-and-ethics.md); [*From Specs to Apps* abstract](../research/cryptology/processed/2609.11882-from-specs-to-apps-verifying-and-monitoring-models.md); and [APQKE-DR digest](../research/cryptology/processed/2611.32024-apqke-dr-entropy-failure-analysis-of-a-post.md).
