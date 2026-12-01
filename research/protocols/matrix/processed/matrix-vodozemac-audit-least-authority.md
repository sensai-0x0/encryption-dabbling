---
title: "Least Authority: Matrix vodozemac Final Audit Report"
authors: ["Least Authority TFA GmbH"]
year: 2022
source_file: "raw/matrix-vodozemac-audit-least-authority.pdf"
source_url: "https://matrix.org/media/Least%20Authority%20-%20Matrix%20vodozemac%20Final%20Audit%20Report.pdf"
type: "specification"
tags: ["protocols", "matrix"]
processed_date: "2026-12-01"
---

## Abstract

**Abstract (synthesized — no explicit abstract in source)**

This is Least Authority's final security audit report (30 March 2022) of vodozemac, the Rust implementation of the libolm cryptographic library that implements the Olm double ratchet and the Megolm group ratchet for Matrix. The review team (Anna Kaplan, Ann-Christine Kycler, Denis Kolegov, Jan Winkelmann, Rai Yang) reviewed code from 20 December to 25 January, with verification on 28–29 March. The report finds that the design and implementation consider security, and lists ten issues (A–J) and eight suggestions, of which Issue I (keys in memory exposed to swap and side channels), Issue J (MAC truncated to 64 bits) and Suggestion 8 remained unresolved at verification. The cryptographic design of Olm and Megolm itself was out of scope.

## Summary

**Purpose.** Assess correctness and implementation security of vodozemac (initial revision 7c11a501…, verification revision 57d8d87a…), covering cryptographic constructions, key storage and lifecycle (ratchet, root, chain, message keys), session management, partial forward secrecy in Megolm, DoS resistance and input validation. Bindings, dependencies and the interaction with Matrix applications were out of scope.

**Construction (as reviewed).** Olm is described as a double ratchet for peer-to-peer E2EE providing forward secrecy and post-compromise security; Megolm as a single ratchet securing group channels. To handle out-of-order messages, Olm keeps at most 5 previous receiving chains and 40 message keys per receiving chain as a DoS limit. Olm/Megolm messages use HMAC-SHA256 tags truncated to 8 bytes; Megolm inbound sessions retain an `initial_ratchet` value from which all later keys derive.

**Security properties claimed.** The auditors state that "the vodozemac system design and implementation considers security", the code "generally adheres to Rust development best practices", and documentation was accurate. No formal security claims are made; the audit "makes no statements or warranties".

**Known limitations / caveats (findings).**
- *Issue G (resolved)*: an attacker could use a victim's one-time key to create an invalid inbound Olm session, removing the key and preventing others from establishing sessions; fixed by decrypting the pre-key message before removing the one-time key.
- *Issue H (resolved)*: compromise of a Megolm inbound session's `initial_ratchet` exposes all messages from that and subsequent ratchets; fixed by allowing the initial ratchet to be advanced to a more recent value.
- *Issue I (unresolved)*: cleartext keys are exposed to swap access and side-channel attacks, which "could consequently undermine the confidentiality and authenticity properties of Olm and Megolm"; Matrix deferred mitigation.
- *Issue J (unresolved)*: HMAC-SHA256 truncated to 64 bits, below the 128-bit minimum; forgery probability 2^-64 per guess; home servers can mount the precondition (impersonating a sender); fixing requires a Matrix-wide protocol change.
- Issues A–F (resolved): ineffective zeroization, weak input validation, pickle `key_id` error, integer overflow/underflow in one-time-key IDs and Megolm `advance`/`advance_to`.
- Suggestion 5 (resolved): use strict Ed25519 verification to prevent malleability. Suggestion 8 (unresolved): make retained chain/message-key limits configurable.
- Design concerns: stored skipped keys can decrypt past messages if compromised ("functionality over security"); if a party's ratchet does not advance, receiving chain keys become predictable after compromise and out-of-order messages "can be decrypted indefinitely" — the auditors recommend further research on securing chain keys.

**Why it matters for novel encryption.** The audit shows that implementation-level protections (memory hygiene, tag length, one-time-key consumption) and the stall of ratchets in silent conversations are where real deployments lose guarantees; a new scheme should specify full-length tags, key consumption only after authentication, and healing that does not depend on the peer replying.

## Citations

none found (the report has no reference section; its "Supporting Documentation" lists the vodozemac README, Megolm and Olm specifications, the Matrix SAS specification, rendered crate docs, and the Signal Double Ratchet specification as links)
