---
title: "The Village of a Thousand Doors"
thesis: "Group encryption is a deliberate trade among efficiency, history sharing, membership change, transcript consistency, and recovery from compromise: sender-key ratchets scale by sharing forward-windable state, while MLS uses epoch-based tree rekeying to make group evolution and healing first-class protocol concerns."
audiences:
  - "an intelligent five-year-old"
  - "an intelligent ten-year-old"
  - "a postdoctoral researcher"
protocols:
  - "Matrix Olm"
  - "Megolm"
  - "Sender Keys"
  - "MLS"
  - "TreeKEM"
source_basis:
  - "../research/protocols/matrix/processed/matrix-olm.md"
  - "../research/protocols/matrix/processed/matrix-megolm.md"
  - "../research/protocols/matrix/processed/arxiv-2408.12743-matrix-reloaded.md"
  - "../research/cryptology/processed/2607.27510-send-and-pretend-exploiting-transcript-consistency-issues-in.md"
  - "../analysis/01-core-of-modern-encryption.md"
---

# The Village of a Thousand Doors

## For an intelligent five-year-old

Ari and Bo's little mill worked beautifully for two friends. Then they invited the whole village to story hour.

Giving every listener a different copy of every story took far too long.

So each storyteller received a **story-key ladder**. After each story, the storyteller climbed one rung and used a new key. Trusted friends received a starting rung through private Olm deliveries. They could climb forward to hear later stories, but could not climb backward to hear earlier ones.

Mira stole a storyteller's current rung.

“Can she read the next stories?” asked Bo.

“Yes, until the storyteller begins a new ladder,” said Beaver. “A ladder is good at going forward. It does not grow a brand-new secret by itself.”

There was another problem. Mira told Ari that the ending was “The fox apologised,” but told Bo it was “The fox ate the cake.” Both children had validly encrypted stories. The old ladder did not promise that everyone had heard the same conversation.

Then Cedar the architect built a **key tree** for the village. Whenever members joined or left, a chosen member renewed secrets along a branch up to the treetop. Everyone remaining derived the new chapter key together. A removed member did not receive the new chapter. Renewing the branch also helped after some key thefts.

Cedar kept careful chapter records so the village could agree on membership and compare what had been agreed. But records did not magically make every poll, edit, or screen identical; the applications still had to use them correctly.

**Moral:** Group encryption must decide more than “who can read.” It must also decide what happens when people join or leave, whether a stolen key heals, and how everyone knows they are sharing the same story.

## For an intelligent ten-year-old

The village used two designs.

### The storyteller's ladder: Megolm and Sender Keys

Each sender created an outbound session containing a ratchet and signing key. The sender distributed session state to recipients over secure pairwise channels—Olm for Matrix, or Signal sessions for Sender Keys.

Every group message used a key derived from the current ratchet position, and the ratchet moved forward. A signature helped recipients authenticate the sender. The server could store ciphertext and history without receiving plaintext.

This was efficient, especially when many people received the same message. It also made history sharing easy: give someone a later ratchet value and they could decrypt from that point onward, not earlier history.

The trade-offs were explicit:

- A copied ratchet value could be advanced by an attacker, so there was **no post-compromise healing within that session**. Rotation was needed.
- Retained ratchet values could expose history from their starting point onward, so forward secrecy was partial.
- A valid message could be replayed unless the application tracked indices.
- The scheme did not itself guarantee that all recipients saw the same transcript.
- Weaknesses in the pairwise channel distributing session state could affect the whole group session.

### Cedar's tree: MLS

Messaging Layer Security arranged members in a ratchet tree. A **commit** moved the group to a new **epoch**, refreshing keys on a path from the committer to the root. Members derived a shared epoch secret. This made membership updates and fresh group keying part of the protocol rather than an informal session-sharing policy.

Tree-based updates could rekey with work growing roughly like the logarithm of the group size, rather than requiring a private rekey message to every member.

Cedar still did not claim perfection. Servers could deny service, applications could present events differently, and cryptographic epoch agreement did not automatically settle every poll result or user-interface inconsistency.

**Moral:** Sender-key systems trade in-session healing and transcript consistency for simplicity and history access. MLS spends more protocol machinery on epochs, membership, and group rekeying. The right question is not “which lock is strongest?” but “which group promises do I need?”

## For a postdoc

Two architects addressed the Guild. Megolm's advocate said, “A group is a set of independent outbound sender ratchets, bootstrapped over authenticated pairwise channels.” Cedar answered, “A group is a sequence of epochs induced by authenticated commits over a ratchet tree.”

The distinction was not a UI preference. In Megolm, possession of \(R_i\) permitted derivation of later ratchet states and therefore later message keys. The same forward-windability that supported efficient out-of-order decryption and selective history sharing defeated in-session PCS. The design also documented replay risk, partial forward secrecy, and lack of transcript consistency. Ed25519 signatures supplied sender authentication, with the corresponding implications for deniability.

Cedar's TreeKEM construction rekeyed a committer-to-root path, allowing \(O(\log n)\)-style group update complexity and a common epoch secret. It provided a cryptographic hook for consistent group state and fresh key material after membership changes or compromise. It did not thereby prove that a heterogeneous messaging application presented one consistent poll, quote, edit, or moderation history to every device.

Mira exploited exactly that gap between channel security and shared-application meaning. The 2026 *Send and Pretend* study described malicious-participant equivocation across major E2EE group chats: selectively omitted, reordered, or altered content could be shown to different recipients without a warning. “Every ciphertext authenticated” was compatible with “the group disagrees about what happened.”

The Matrix formal-analysis literature added a composition warning. Olm and Megolm could not be assessed as isolated beautiful objects: unsigned prekeys or identity-misbinding in the pairwise layer could compromise session material distributed into the group layer. Conversely, a group-native tree could reduce dependence on long-lived sender sessions without removing server, membership, or application threats.

Element entered the story only as the village's painted doorway. Its cryptographic machinery lived in matrix-rust-sdk and vodozemac; auditing the UI alone would miss the mill and the ladders.

**Moral:** State the group's adversary, membership model, history policy, compromise-recovery expectation, and transcript-consistency goal before comparing protocols. Pairwise E2EE, sender-key encryption, and epoch-based CGKA are different compositions with non-interchangeable guarantees.

### Source trail

[Megolm digest](../research/protocols/matrix/processed/matrix-megolm.md), [Matrix formal-analysis digest](../research/protocols/matrix/processed/arxiv-2408.12743-matrix-reloaded.md), [*Send and Pretend* abstract](../research/cryptology/processed/2607.27510-send-and-pretend-exploiting-transcript-consistency-issues-in.md), and the [implementation synthesis](../analysis/01-core-of-modern-encryption.md).
