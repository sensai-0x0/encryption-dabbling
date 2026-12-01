---
title: "Fables of the Sealed Valley"
thesis: "Encryption protocols become understandable when their security goals, moving keys, and possible attackers are made visible as characters and consequences; every fable is told at three depths without changing the underlying protocol truth."
audiences:
  - "an intelligent five-year-old"
  - "an intelligent ten-year-old"
  - "a postdoctoral researcher"
source_basis:
  - "../first-rodeo/"
  - "../research/protocols/"
  - "../research/cryptology/processed/"
  - "../research/mathematics/processed/"
  - "../research/ancillary/processed/"
  - "../analysis/01-core-of-modern-encryption.md"
---

# Fables of the Sealed Valley

A small cycle of stories about locks, letters, keys, groups, and the creatures who try to misuse them.

Ari the rabbit and Bo the badger want to talk privately. Mira the magpie can carry, copy, delay, drop, or alter their messages. Postmaster Owl runs the delivery service: useful, but not automatically trusted with secrets.

Each fable has **three independent tellings**. Start with the reader's age, not with the mathematics. The postdoc tellings retain the story but add protocol names, security properties, equations, and caveats.

## The fables

| Fable | Protocol lesson |
|---|---|
| [The Magpie and the Sealed Letters](01-the-magpie-and-the-sealed-letters.md) | AEAD, nonces, associated data, replay, metadata, and Kerckhoffs's principle |
| [The Sleeping Badger's Key Cupboard](02-the-sleeping-badgers-key-cupboard.md) | X3DH, asynchronous prekeys, identity binding, forward secrecy, and deniability |
| [The Mill That Forgot Old Keys](03-the-mill-that-forgot-old-keys.md) | Double Ratchet chains, forward secrecy, post-compromise security, deletion, and skipped-message keys |
| [The Village of a Thousand Doors](04-the-village-of-a-thousand-doors.md) | Megolm, Sender Keys, MLS/TreeKEM, membership, history, and transcript consistency |
| [The Bridge of Two Riddles](05-the-bridge-of-two-riddles.md) | ML-KEM, hybrid key establishment, PQXDH, PQ3, SPQR, and the Triple Ratchet |
| [The Imp Who Wore Yesterday's Mask](06-the-imp-who-wore-yesterdays-mask.md) | Replay, unknown key share, downgrade, oracles, rollback, weak entropy, and protocol verification |

## A rule for reading

The stories are analogies, not proofs. A locked box does not become Diffie–Hellman merely because it is locked, and a wax seal is not automatically a MAC. The moral beneath each telling identifies the real security property; the postdoc notes state where the metaphor stops.

The conceptual foundation is the [`first-rodeo`](../first-rodeo/) sequence. The protocol details come from the repository's processed Signal, Matrix, NIST, MLS, and research corpus. In particular, Element's cryptography belongs to **matrix-rust-sdk and vodozemac**, not to the Element user interface itself.
