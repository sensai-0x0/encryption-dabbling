---
title: "The Sesame Algorithm: Session Management for Asynchronous Message Encryption"
authors: ["Moxie Marlinspike", "Trevor Perrin (editor)"]
year: 2017
source_file: "raw/signal-sesame.pdf"
source_url: "https://signal.org/docs/specifications/sesame/sesame.pdf"
type: "specification"
tags: ["protocols", "signal"]
processed_date: "2026-12-01"
---

## Abstract

**Abstract (synthesized — no explicit abstract in source)**

Sesame is an algorithm for managing message-encryption sessions in an asynchronous, multi-device setting. It was designed to manage Double Ratchet sessions created with X3DH, but is generic to any session-based message encryption algorithm meeting stated conditions. Its central idea is that each device tracks an "active" session per remote device and switches to whichever session last successfully received a message, so that devices converge on a single matching session per peer. The specification (Revision 2, 2017-04-14) defines device state, sending and receiving procedures, optional retry/expiration features and security considerations.

## Summary

**Purpose.** Handle the practical problems of combining asynchronous key agreement and ratcheting across many devices: fan-out to all of a recipient's devices and the sender's own other devices, device addition/removal, simultaneous session initiation, and orphaned sessions after state deletion or backup restore — while messages may be lost, reordered or forged and clocks are unsynchronized.

**Construction.** Assumptions: a server holds user/device records and per-device mailboxes; each device has a stable DeviceID and identity key pair (per-user or per-device identity-key models). Each device stores UserRecords → DeviceRecords, each holding one *active* session plus an ordered list of *inactive* sessions; records can be marked *stale* and deleted after MAXLATENCY. Inserting a session makes it active and pushes the old one onto the inactive list; a "conditional update" on a (UserID, DeviceID, public key) tuple replaces records whose stored identity key differs. *Sending*: for each recipient UserID (including one's own), encrypt with every non-stale device's active session and submit to the server; if the server says the DeviceID list is out of date, mark old devices stale, prep new ones (creating initiating sessions, e.g. fetching X3DH prekey bundles) and retry, with a loop bound. *Receiving*: an initiation message for which no session decrypts creates a new session from its header identity key; otherwise try sessions in the DeviceRecord; on success, activate the decrypting session; any error discards all state changes. Optional features: MessageRecords with unencrypted retry requests and delivery receipts to resend after rollback/deletion; session expiration with MAXSEND/MAXRECV (MAXRECV > MAXSEND + 2·MAXLATENCY). With X3DH/Double Ratchet, the X3DH initial message is attached to every initiation message until a response is received.

**Security properties claimed.** Sesame's resistance to passive decryption is inherited from the underlying session protocols; with X3DH and the Double Ratchet, passive decryption of pre- and post-compromise messages is "tightly bounded" by ephemeral keys, prekeys and ratcheting, with the caveat that simultaneous initiation may take a few messages to converge.

**Known limitations / caveats.** Relies on users authenticating identity keys (fingerprints/QR); identity-key changes may indicate impersonation by a malicious server or hijacked UserID. Device compromise is "catastrophic": impersonation, persistent backdoors, RNG weakening, theft of archived plaintext and MessageRecords. A malicious server can force fresh X3DH sessions without one-time prekeys (forged retry requests, device delete/re-add) to widen the window decryptable on signed-prekey compromise, and can perform key-compromise impersonation with a compromised signed prekey, persisting via attacker-held sessions until expiration. Clock errors can cause premature or never-occurring deletion. Partial delivery to group recipients is possible; bounded loops/storage are needed against malicious servers. Metadata (sender UserID/DeviceID) is visible to the server.

**Why it matters for novel encryption.** Sesame shows that multi-device session management — not the core cryptography — governs real-world forward secrecy and impersonation exposure; a new scheme should treat device fan-out, server-controlled device lists and session convergence as first-class security design.

## Citations

1. [1] M. Marlinspike and T. Perrin, “The X3DH Key Agreement Protocol,” 2016. https://whispersystems.org/docs/specifications/x3dh/
2. [2] T. Perrin and M. Marlinspike, “The Double Ratchet Algorithm,” 2016. https://whispersystems.org/docs/specifications/doubleratchet/
