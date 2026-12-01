---
title: "Megolm Group Ratchet"
authors: []
year: unknown
source_file: "raw/matrix-megolm.md"
source_url: "https://gitlab.matrix.org/matrix-org/olm/-/raw/master/docs/megolm.md"
type: "specification"
tags: ["protocols", "matrix"]
processed_date: "2026-12-01"
---

## Abstract

**Abstract (synthesized — no explicit abstract in source)**

Megolm is an AES-based cryptographic ratchet intended for group communications where the number of recipients per message precludes peer-to-peer encryption such as Olm. Each participant has its own outbound session consisting of a hash ratchet, which provides secrecy and can be wound forwards but not backwards, and an Ed25519 key pair, which provides authenticity. Session state is shared with other participants over a secure peer-to-peer channel, and the design allows ciphertext to be stored on an untrusted server and decrypted multiple times. The document specifies the ratchet, protocol, data formats and an explicit list of limitations; it states no authors or date.

## Summary

**Purpose.** Scalable sender-keyed group encryption for Matrix rooms, supporting server-side history storage and sharing decryption ability "from a point in the conversation onwards".

**Construction.** *Ratchet*: R_i consists of four 256-bit parts R_{i,0..3}, initialised with 1024 bits of secure randomness, advanced with H_j(A) = HMAC-SHA-256(A, "\x0j"). Every iteration R_{i,3} = H_3(R_{i-1,3}); every 2^8 iterations R_{i,3} is reseeded from R_{i,2}; every 2^16 iterations R_{i,2}, R_{i,3} from R_{i,1}; every 2^24 iterations R_{i,1..3} from R_{i,0}. This lets the ratchet advance arbitrarily far with at most 1020 hash computations. *Session*: a 32-bit counter i, an Ed25519 key pair K (whose public part identifies the session), and the ratchet. *Sharing*: session-sharing format V=0x02 || i (big-endian 32-bit) || R_{i,0..3} || K_pub || Ed25519 signature, sent via Olm; recipients check the signature and store counter, ratchet and public key. A session export format (V=0x01) drops the signature so a ratcheted-forward copy can be stored. *Encryption*: AES_KEY || HMAC_KEY || AES_IV = HKDF-SHA-256(0, R_i, "MEGOLM_KEYS", 80); AES-256-CBC/PKCS#7; HMAC-SHA-256 over the message truncated to 8 bytes; then the whole message is Ed25519-signed (64 bytes). Message payload: Message-Index (0x08) and Cipher-Text (0x12) in protobuf-style encoding. The ratchet is advanced after each message.

**Security properties claimed.** Secrecy via a one-way ratchet giving distinct per-message keys; authenticity via Ed25519 signatures. "Provided that peer-to-peer channel provides authenticity of the messages to the participants and deniability of the messages to third parties, the Megolm session will inherit those properties." Clients cannot decrypt history before the earliest ratchet value they hold without reversing the hash.

**Known limitations / caveats.** (Stated in the document's Limitations section.) *Message replays*: a message decrypts multiple times; applications should track and reject seen ratchet indices. *Lack of transcript consistency*: no guarantee that all recipients received the same messages; "remains the subject of future research". *Lack of backward secrecy (PCS)*: once a session key is compromised the attacker can decrypt all messages from the compromised and subsequent ratchet values; mitigate by periodically starting new sessions (with no recommended lifetime given — left as a TODO in the source). *Partial forward secrecy*: stored ratchet values let a compromiser decrypt past messages from that point on; mitigate by winding forward or discarding sessions. *Dependency on the secure channel*: unknown key-share or replay vulnerabilities in the peer-to-peer channel are amplified to entire Megolm sessions. The MAC is truncated to 64 bits and the construction is purely classical.

**Why it matters for novel encryption.** Megolm is the clearest documented example of trading PCS and transcript consistency for scalability and history access. A novel group scheme can target exactly these explicit gaps — in-session healing, consistent transcripts, and history sharing that does not equal long-lived decryption capability.

## Citations

The document has no numbered reference section; it cites sources via Markdown link references (copied verbatim, re-extracted manually):

1. [Ed25519]: http://ed25519.cr.yp.to/
2. [HMAC-based key derivation function]: https://tools.ietf.org/html/rfc5869
3. [HKDF-SHA-256]: https://tools.ietf.org/html/rfc5869
4. [HMAC-SHA-256]: https://tools.ietf.org/html/rfc2104
5. [SHA-256]: https://tools.ietf.org/html/rfc6234
6. [AES-256]: http://csrc.nist.gov/publications/fips/fips197/fips-197.pdf
7. [CBC]: http://csrc.nist.gov/publications/nistpubs/800-38a/sp800-38a.pdf
8. [PKCS#7]: https://tools.ietf.org/html/rfc2315
9. [Olm]: https://gitlab.matrix.org/matrix-org/olm/blob/master/docs/olm.md
10. [Protocol Buffers encoding]: https://developers.google.com/protocol-buffers/docs/encoding
11. Backward/forward secrecy (inline): https://intensecrypto.org/public/lec_08_hash_functions_part2.html#sec-forward-and-backward-secrecy
