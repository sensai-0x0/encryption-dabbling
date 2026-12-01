---
title: "The X3DH Key Agreement Protocol"
authors: ["Moxie Marlinspike", "Trevor Perrin (editor)"]
year: 2016
source_file: "raw/signal-x3dh.pdf"
source_url: "https://signal.org/docs/specifications/x3dh/x3dh.pdf"
type: "specification"
tags: ["protocols", "signal"]
processed_date: "2026-12-01"
---

## Abstract

**Abstract (synthesized — no explicit abstract in source)**

X3DH ("Extended Triple Diffie-Hellman") is a key agreement protocol that establishes a shared 32-byte secret key between two parties who mutually authenticate each other based on public keys. It is designed for asynchronous settings in which the recipient (Bob) is offline but has published an identity key and prekeys to a server, which the initiator (Alice) uses to send encrypted data and establish a key for future communication. The protocol provides forward secrecy and cryptographic deniability. The specification (Revision 1, 2016-11-04) defines parameters, the three protocol phases, and an extensive set of security considerations.

## Summary

**Purpose.** Establish a mutually authenticated shared secret SK between Alice and an offline Bob, via an untrusted-for-confidentiality server that stores Bob's prekeys and relays messages. SK is intended to seed a post-X3DH protocol such as the Double Ratchet.

**Construction.** Parameters: curve (X25519 or X448), hash (256- or 512-bit, e.g. SHA-256/SHA-512), and an ASCII `info` string; plus an `Encode(PK)` function. KDF(KM) is 32 bytes of HKDF with IKM = F || KM (F = 32 0xFF bytes for X25519, 57 for X448, for domain separation from XEdDSA), zero-filled salt, and `info`. Bob publishes his identity key IK_B, a signed prekey SPK_B with Sig(IK_B, Encode(SPK_B)) (XEdDSA), and a set of one-time prekeys OPK_B; SPK_B is replaced periodically (e.g. weekly/monthly). Alice fetches a prekey bundle (the server hands out and deletes one OPK_B if available), verifies the signature, generates ephemeral EK_A, and computes DH1 = DH(IK_A, SPK_B), DH2 = DH(EK_A, IK_B), DH3 = DH(EK_A, SPK_B), optionally DH4 = DH(EK_A, OPK_B), and SK = KDF(DH1 || DH2 || DH3 [|| DH4]). DH1 and DH2 provide mutual authentication; DH3 and DH4 provide forward secrecy. Alice deletes her ephemeral private key and DH outputs, sets AD = Encode(IK_A) || Encode(IK_B) (optionally extended), and sends IK_A, EK_A, prekey identifiers and an initial AEAD ciphertext under SK (or a PRF of SK). Bob recomputes SK, decrypts, aborts and deletes SK on failure, and deletes the used OPK private key.

**Security properties claimed.** Mutual authentication (given out-of-band comparison of identity keys, e.g. fingerprints/QR codes), forward secrecy, and cryptographic deniability: neither party obtains a publishable proof of message contents or of the fact of communication. The prekey signature prevents a "weak forward secrecy" attack by a malicious server forging prekeys.

**Known limitations / caveats.** Without authentication of identity keys there is no cryptographic guarantee about the peer. If no one-time prekey is used, the initial message can be replayed and Bob will derive the same SK, so any post-X3DH protocol MUST randomize the encryption key before Bob sends ("catastrophic key reuse" otherwise). "Online" deniability is lost if a party collaborates with a third party during execution, a limitation that "appears to be intrinsic to the asynchronous setting". Identity-key compromise allows impersonation; prekey compromise may enable passive computation of future SKs and key-compromise impersonation until prekeys are replaced. Without one-time prekeys, compromise of IK_B and SPK_B compromises earlier SKs; a malicious server (or someone draining OPKs, hence rate limits) can reduce initial forward secrecy to the signed prekey's lifetime. Identity misbinding / unknown key share attacks are not reliably prevented. The protocol is purely elliptic-curve (X25519/X448).

**Why it matters for novel encryption.** X3DH is the canonical asynchronous, deniable authenticated key exchange whose weaknesses (one-time prekey exhaustion, replay without OPK, classical-only DH, misbinding) define the baseline that PQXDH and later handshakes extend; a new scheme must match its offline-recipient workflow and deniability while closing those gaps.

## Citations

1. [1] A. Langley, M. Hamburg, and S. Turner, “Elliptic Curves for Security.” Internet Engineering Task Force; RFC 7748 (Informational); IETF, Jan-2016. http://www.ietf.org/rfc/rfc7748.txt
2. [2] T. Perrin, “The XEdDSA and VXEdDSA Signature Schemes,” 2016. https: //whispersystems.org/docs/specifications/xeddsa/
3. [3] H. Krawczyk and P. Eronen, “HMAC-based Extract-and-Expand Key Derivation Function (HKDF).” Internet Engineering Task Force; RFC 5869 (Informational); IETF, May-2010. http://www.ietf.org/rfc/rfc5869.txt
4. [4] P. Rogaway, “Authenticated-encryption with Associated-data,” in Proceedings of the 9th ACM Conference on Computer and Communications Security, 2002. http://web.cs.ucdavis.edu/~rogaway/papers/ad.pdf
5. [5] T. Perrin, “The Double Ratchet Algorithm (work in progress),” 2016.
6. [6] N. Borisov, I. Goldberg, and E. Brewer, “Off-the-record Communication, or, Why Not to Use PGP,” in Proceedings of the 2004 acm workshop on privacy in the electronic society, 2004. http://doi.acm.org/10.1145/1029179.1029200
7. [7] N. Unger and I. Goldberg, “Deniable Key Exchanges for Secure Messaging,” in Proceedings of the 22Nd acm sigsac conference on computer and communications security, 2015. http://doi.acm.org/10.1145/2810103.2813616
8. [8] C. Kudla and K. G. Paterson, “Modular Security Proofs for Key Agreement Protocols,” in Advances in Cryptology - ASIACRYPT 2005: 11th International Conference on the Theory and Application of Cryptology and Information Security, 2005. http://www.isg.rhul.ac.uk/~kp/ModularProofs.pdf
9. [9] S. Blake-Wilson, D. Johnson, and A. Menezes, “Key agreement protocols and their security analysis,” in Crytography and Coding: 6th IMA International Conference Cirencester, UK, December 17–19, 1997 Proceedings, 1997. http: //citeseerx.ist.psu.edu/viewdoc/summary?doi=10.1.1.25.387
10. [10] C. Cremers and M. Feltz, “One-round Strongly Secure Key Exchange with Perfect Forward Secrecy and Deniability.” Cryptology ePrint Archive, Report 2011/300, 2011. http://eprint.iacr.org/2011/300
11. [11] J. P. Degabriele, A. Lehmann, K. G. Paterson, N. P. Smart, and M. Strefler, “On the Joint Security of Encryption and Signature in EMV.” Cryptology ePrint Archive, Report 2011/615, 2011. http://eprint.iacr.org/2011/615
