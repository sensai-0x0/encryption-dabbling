---
title: "The Mill That Forgot Old Keys"
thesis: "A long-lived encrypted conversation needs an evolving key schedule: symmetric ratchets provide per-message keys and forward secrecy, fresh Diffie–Hellman inputs can restore future secrecy after limited compromise, and neither property survives careless key retention, active interference, or broken randomness."
audiences:
  - "an intelligent five-year-old"
  - "an intelligent ten-year-old"
  - "a postdoctoral researcher"
protocols:
  - "Signal Double Ratchet"
  - "Matrix Olm"
  - "forward secrecy"
  - "post-compromise security"
source_basis:
  - "../research/protocols/signal/processed/signal-double-ratchet.md"
  - "../research/protocols/matrix/processed/matrix-olm.md"
  - "../research/cryptology/processed/2611.32024-apqke-dr-entropy-failure-analysis-of-a-post.md"
  - "../first-rodeo/01-threat-models-and-security-goals.md"
---

# The Mill That Forgot Old Keys

## For an intelligent five-year-old

Ari and Bo kept their message keys in a watermill.

At first, they used one big golden key for every letter. Then Mira stole a copy.

“Now she can read everything!” cried Ari. “Every old letter and every new one!”

Beaver rebuilt the mill with **two wheels**.

The little wheel turned after every message. It produced a fresh message key and a fresh starter for the next turn. The old message key was destroyed. Mira could copy today's starter, but she could not turn it backward to recover yesterday's keys.

The big wheel turned when Ari and Bo exchanged fresh public key pieces and mixed in a new shared secret. If Mira had copied the mill's notebook but then stopped meddling, this new secret could make future keys unknown to her again.

Sometimes letters arrived out of order. Beaver kept a small, limited drawer of skipped-message keys so Bo could open them. “Not an endless drawer,” Beaver warned. “A thief would like that drawer, and so would anyone trying to fill your mill with rubbish.”

One night Mira stole the notebook **and** kept pulling the mill's levers, swapping every new public piece for her own. The big wheel could not heal while she controlled the machinery. Another night she replaced the random dice with dice that always rolled the same way. The mill failed again.

“So the mill is not magic,” said Bo.

“No,” said Beaver. “It forgets old keys, and it can heal after some thefts—but only when honest fresh material gets through and the old secrets really are gone.”

**Moral:** Use a new key for each message. One-way forgetting protects the past; fresh shared secrets can protect the future after some compromises. A thief still inside the mill is a different problem.

## For an intelligent ten-year-old

The little wheel was the **symmetric-key ratchet**. From a chain key it produced two things: a message key used once, and the next chain key. Because the derivation was one-way, having a later chain key did not reveal earlier message keys.

This gave **forward secrecy**: stealing today's key material should not expose past messages, provided old keys were actually deleted.

The big wheel was the **Diffie–Hellman ratchet**. Message headers carried the sender's current ratchet public key. When Bo saw a new one, he mixed a new DH result into the root key, creating new sending and receiving chains. Ari and Bo took turns refreshing their ratchet keys.

This could give **post-compromise security**: after an attacker stole session state, later messages could become secret again once fresh, uncompromised DH material entered and the attacker stopped actively interfering.

The two properties were not the same:

- “The thief cannot read my **past**” is forward secrecy.
- “The thief eventually cannot read my **future**” is post-compromise security.

Out-of-order messages complicated the story. Bo could store keys for skipped messages, but that storage had to be bounded and eventually cleared. Restoring an old device backup could also restore old chains and nonces, undoing the mill's careful forgetting.

Mira's active attacks mattered. If she stole state and continued substituting ratchet keys, she could maintain a man-in-the-middle position. If she controlled the random-number generator, “fresh” keys might not be fresh at all.

**Moral:** The Double Ratchet is two key-evolution mechanisms working together. Its security depends on deletion, fresh randomness, state management, and an attacker eventually losing active control—not just on the strength of its cipher.

## For a postdoc

The mill's accountants distinguished three ledgers: a root chain, a sending chain, and a receiving chain. The symmetric step was schematically
\[
KDF_{CK}(CK_i)\mapsto(CK_{i+1},MK_i),
\]
with \(MK_i\) used once. A DH step was schematically
\[
KDF_{RK}(RK,DH(DH_s,DH_r))\mapsto(RK',CK'),
\]
with ping-pong replacement of ratchet public keys. Immediate decryption required retaining selected skipped keys; finite memory required evicting them. Security and availability met in that cache policy.

Mira forced the Guild to write its claims precisely. Forward secrecy was not “a hash ratchet exists”; it required erasure and a stated compromise event. Break-in recovery was not “a DH header exists”; it required fresh, uncompromised key material and a passive phase after compromise. Continuous active key substitution, endpoint compromise, and RNG subversion defeated the cheerful version of the story.

The backup imp was particularly instructive. Secure deletion in the current process did not erase VM snapshots, synchronized device state, or archived session keys. A rollback could resurrect nonce state and chain state simultaneously. The protocol's key schedule therefore had to be audited together with the implementation's storage lifecycle.

Olm's mill shared the Double Ratchet's basic architecture but differed in setup, encoding, MAC truncation, and application responsibilities. These were not cosmetic distinctions: prekey signing and identity binding affected the guarantees inherited by protocols layered above it.

The 2026 APQKE-DR study supplied the final footnote. A ProVerif model could verify secrecy and authentication under fresh randomness and ideal primitives while an entropy-path attack recovered root keys from public transcripts. The theorem was not wrong; the mill's input assumption was false.

**Moral:** FS and PCS are lifecycle properties of a stateful system, not adjectives earned by calling HKDF. Model compromise precisely, delete state operationally, bound recovery caches, and treat entropy as part of the protocol.

### Source trail

[Signal Double Ratchet digest](../research/protocols/signal/processed/signal-double-ratchet.md), [Olm digest](../research/protocols/matrix/processed/matrix-olm.md), and [APQKE-DR digest](../research/cryptology/processed/2611.32024-apqke-dr-entropy-failure-analysis-of-a-post.md).
