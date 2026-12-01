---
title: "The Magpie and the Sealed Letters"
thesis: "A secure message needs more than secrecy: authenticated encryption must detect tampering, bind the right context, and use a fresh nonce for every key, while replay protection and metadata privacy require separate design decisions."
audiences:
  - "an intelligent five-year-old"
  - "an intelligent ten-year-old"
  - "a postdoctoral researcher"
protocols:
  - "AEAD"
  - "AES-GCM"
  - "ChaCha20-Poly1305"
source_basis:
  - "../first-rodeo/01-threat-models-and-security-goals.md"
  - "../first-rodeo/02-primitives-toolbox.md"
  - "../first-rodeo/04-attack-patterns.md"
  - "../first-rodeo/05-tools-practice-and-ethics.md"
---

# The Magpie and the Sealed Letters

## For an intelligent five-year-old

Ari the rabbit wrote to Bo the badger, “Please bring **three** carrots.”

Postmaster Owl carried the note. Mira the magpie did not open it. She only licked her pencil, changed **three** into **thirty**, and flew away giggling.

Bo arrived with a wheelbarrow.

“I wanted a lock,” said Ari. So the next day she put her note in a little iron box. Mira could not read it—but she turned the box upside down, shook it, and delivered it two days late.

“I want to know if someone meddled,” said Bo.

Their friend Beaver made a clever box. It locked the note **and** pressed a wax seal that only Ari and Bo could make with their shared seal-ring. If Mira changed even one letter, the seal looked wrong. Bo would not open a box with a broken seal.

Beaver also wrote the address on the outside so Owl knew where to go. The address was not hidden, but the seal covered it too. If Mira redirected the box, the seal no longer matched.

“May I use the same ribbon number on every box?” asked Ari. “Red ribbon number seven is pretty.”

“No,” said Beaver. “With the same key, every box needs a new ribbon number. Repeating it gives Mira clues—and with some boxes, it lets her forge seals.”

So Ari used a fresh ribbon each time. Bo kept a list of box numbers so Mira could not deliver an old sealed box again and pretend it was new.

Mira still learned something: Ari sent Bo a large box on Tuesday. The lock never promised to hide **who wrote to whom, when, or how much**.

**Moral:** A good message box hides the note, shows tampering, checks the address, and never reuses its ribbon number. Stopping old messages from being delivered again needs an extra rule.

## For an intelligent ten-year-old

Ari began with an ordinary cipher. Mira could not read the ciphertext, but she discovered that changing some ciphertext symbols changed Bo's decrypted words. Secrecy without integrity was not enough.

Beaver replaced it with an **AEAD box**: authenticated encryption with associated data.

To send a message, Ari supplied four things:

- a secret **key** shared with Bo;
- a **nonce**, a number that must not repeat under that key;
- the secret **plaintext**;
- **associated data**, such as the recipient and message number, which stays visible but must not change.

The box produced ciphertext plus an authentication tag. Bo checked the tag before trusting the plaintext. Mira could look, drop, delay, reorder, or modify messages, but she could not make a valid modified box without the key.

The address on the outside was useful associated data. It was not confidential, but it was authenticated.

Then Ari became careless. She restored an old notebook and reused a nonce with the same key. Mira compared the two ciphertexts and learned relationships between their plaintexts. With some kinds of boxes, especially GCM, repeated nonces can also destroy the authentication mechanism. “Strong encryption” had failed because its operating rules were broken.

There was one more trick. Mira copied a valid box and delivered it again. The tag was genuine, so AEAD alone did not call it a fake. Bo needed authenticated sequence numbers and state to reject the replay.

Finally, Owl posted the box-building instructions on the village noticeboard. Beaver was not worried. Their safety came from the secret key, not from hiding the design.

**Moral:** Use AEAD correctly: unique nonces, authenticated context, replay checks, and public designs with secret keys. Ciphertext can still leak timing, size, and communication patterns.

## For a postdoc

In the Guild of Sealed Letters, three crafts were once confused: concealment, authentication, and freshness. The Concealers made ciphertext. The Sealers made tags. The Archivists remembered which letters had already arrived. Mira prospered whenever a customer hired one craft and assumed it had purchased all three.

Beaver's improved reliquary implemented
\[
(C,T)=\operatorname{AEAD.Enc}(k,N,P,A),
\]
with the receiver accepting only after tag verification. The associated data \(A\) was authenticated but not encrypted; the nonce \(N\) supplied uniqueness, not secrecy.

The Guild's charter was public—Kerckhoffs's principle—but its failures were embarrassingly concrete:

- Reusing \((k,N)\) violated the AEAD security game's preconditions. In CTR-like constructions, \(C_1\oplus C_2=P_1\oplus P_2\); in GCM, nonce repetition can additionally compromise authentication.
- A valid ciphertext could be replayed because ciphertext integrity is not transaction freshness. Freshness required authenticated counters or nonces plus receiver state.
- Headers omitted from \(A\) could be altered even while the plaintext remained protected.
- Standard AES-GCM and ChaCha20-Poly1305 were not thereby key-committing; the Guild did not claim that one ciphertext identifies exactly one possible key.
- The reliquary protected contents, not traffic analysis. Owl still observed endpoints, timing, lengths, and frequency.

The moral was not “AEAD is insufficient.” It was that **a primitive's theorem is conditional**, and protocol security begins by checking those conditions against an explicit adversary model.

**Moral:** The primitive supplies confidentiality and integrity only inside its game; the protocol must supply correct nonces, context binding, freshness, lifecycle discipline, and whatever privacy goals it actually promises.

### Source trail

[`first-rodeo` 01](../first-rodeo/01-threat-models-and-security-goals.md), [02](../first-rodeo/02-primitives-toolbox.md), [04](../first-rodeo/04-attack-patterns.md), and [05](../first-rodeo/05-tools-practice-and-ethics.md).
