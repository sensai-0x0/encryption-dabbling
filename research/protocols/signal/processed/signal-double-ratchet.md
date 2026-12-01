---
title: "The Double Ratchet Algorithm"
authors: ["Trevor Perrin (editor)", "Moxie Marlinspike", "Rolfe Schmidt (revision 3+)"]
year: 2025
source_file: "raw/signal-double-ratchet.pdf"
source_url: "https://signal.org/docs/specifications/doubleratchet/doubleratchet.pdf"
type: "specification"
tags: ["protocols", "signal"]
processed_date: "2026-12-01"
---

## Abstract

**Abstract (synthesized — no explicit abstract in source)**

The Double Ratchet algorithm is used by two parties to exchange encrypted messages based on a shared secret key, typically agreed via a protocol such as PQXDH. The parties derive new keys for every message so that earlier keys cannot be calculated from later ones, and mix Diffie-Hellman outputs into derived keys so that later keys cannot be calculated from earlier ones. Revision 4 (2025-11-04) additionally specifies a header-encryption variant, the Sparse Post-Quantum Ratchet (SPQR) built on a Sparse Continuous Key Agreement (SCKA) protocol, and the Triple Ratchet, which combines the Double Ratchet and SPQR for hybrid security.

## Summary

**Purpose.** Provide per-message keys with forward security and break-in recovery for a long-lived two-party session, tolerating lost and out-of-order messages ("immediate decryption"), and (since revision 4) post-quantum hybrid security.

**Construction.** A *KDF chain* feeds part of each KDF output back as the next key; it provides resilience, forward security and break-in recovery (given fresh-entropy inputs). Each party keeps a root chain, sending chain and receiving chain. *Symmetric-key ratchet*: KDF_CK(ck) → (next chain key, message key), with constant inputs (recommended HMAC-SHA-256/512 with 0x01 for the message key, 0x02 for the chain key); message keys are used once and may be stored for skipped messages. *DH ratchet*: every header carries the sender's current ratchet public key (plus PN and N); on receiving a new one, the party performs a DH ratchet step: KDF_RK(rk, DH(DHs, DHr)) → (new RK, new chain key) — recommended HKDF with rk as salt — then generates a new ratchet key pair, producing "ping-pong" replacement. State: DHs, DHr, RK, CKs, CKr, Ns, Nr, PN, MKSKIPPED (bounded by MAX_SKIP). Initialization takes SK and Bob's ratchet public key (with PQXDH, Bob's SPK_B). ENCRYPT is an AEAD, recommended AES-256-CBC + HMAC with keys/IV from HKDF(mk) (80 bytes), or SIV. *Header encryption* adds header keys/next-header keys derived from the root KDF to hide session/ordering metadata. *SPQR* replaces per-message DH keys with SCKA messages (recommended: the ML-KEM Braid); whenever SCKA emits an epoch key, KDF_SCKA_RK mixes it into the root key and creates new send/receive chains for that epoch; only two epochs of chain state are kept. *Triple Ratchet* runs a Double Ratchet and SPQR in parallel and derives each AEAD key as KDF_HYBRID(ec_mk, pq_mk) (HKDF, salt = scka_mk, ikm = ec_mk); PQXDH's SK is expanded into SKec and SKscka.

**Security properties claimed.** Forward security of message keys; recovery against a passive eavesdropper after compromise once uncompromised ratchet keys are used (post-compromise security). The Triple Ratchet, proven in [17], provides hybrid security — an attacker must break both the elliptic-curve and post-quantum assumptions — without weakening the Double Ratchet's guarantees; the ML-KEM Braid provides FS and Module-LWE-based PCS healing after two SCKA output keys are mixed in.

**Known limitations / caveats.** The classical Double Ratchet gives no protection against quantum adversaries; against harvest-now-decrypt-later, "classical Double Ratchet healing provides no protection". Security relies on secure deletion. Compromise of keys or device integrity is "devastating" for future communications: impersonation, continuous active MITM substituting ratchet keys, or RNG tampering defeat healing. Stored skipped message keys enable storage DoS and later retrieval of keys for recorded lost messages (limit e.g. 1000, delete on timer/event). SPQR needs more messages to attain PCS, and dropped messages may degrade its PCS (unlike the classical ratchet); clearing old epochs limits decrypting far-out-of-order messages. HMAC tags must not be truncated below 64 bits; implementations may be fingerprintable in anonymous settings. The SCKA choice affects the "Vulnerable Message set".

**Why it matters for novel encryption.** The Double Ratchet/Triple Ratchet is the reference design for continuous key evolution; its explicit trade-offs — bandwidth vs. PQ PCS latency, active-MITM after compromise, skipped-key storage — mark where a new scheme could improve healing speed and PQ efficiency.

## Citations

(re-extracted manually)

1. [1] E. Kret and R. Schmidt, “The PQXDH key agreement protocol,” 2023. https://signal.org/docs/specifications/pqxdh/
2. [2] H. Krawczyk, M. Bellare, and R. Canetti, “HMAC: Keyed-Hashing for Message Authentication.” Internet Engineering Task Force; RFC 2104 (Informational); IETF, Feb-1997. http://www.ietf.org/rfc/rfc2104.txt
3. [3] H. Krawczyk and P. Eronen, “HMAC-based Extract-and-Expand Key Derivation Function (HKDF).” Internet Engineering Task Force; RFC 5869 (Informational); IETF, May-2010. http://www.ietf.org/rfc/rfc5869.txt
4. [4] B. Barak and S. Halevi, “A model and architecture for pseudo-random generation with applications to /dev/random.” Cryptology ePrint Archive, Report 2005/029, 2005. http://eprint.iacr.org/2005/029
5. [5] P. Rogaway, “Authenticated-encryption with Associated-data,” in Proceedings of the 9th ACM Conference on Computer and Communications Security, 2002. http://web.cs.ucdavis.edu/~rogaway/papers/ad.pdf
6. [6] A. Langley, “Pond,” 2012. https://github.com/agl/pond
7. [7] J. Alwen, S. Coretti, and Y. Dodis, “The double ratchet: Security notions, proofs, and modularization for the signal protocol,” in Advances in cryptology - EUROCRYPT 2019 - 38th annual international conference on the theory and applications of cryptographic techniques, darmstadt, germany, may 19-23, 2019, proceedings, part I, 2019, vol. 11476. https://doi.org/10.1007/978-3-030-17653-2/_5
8. [8] B. Auerbach, Y. Dodis, D. Jost, S. Katsumata, and R. Schmidt, “How to compare two-party secure messaging protocols: A quest for a more efficient and secure post-quantum protocol,” 2025.
9. [9] S. Research, “The ML-KEM braid protocol,” 2025. https://signal.org/docs/specifications/mlkembraid/
10. [10] K. Cohn-Gordon, C. Cremers, B. Dowling, L. Garratt, and D. Stebila, “A Formal Security Analysis of the Signal Messaging Protocol.” Cryptology ePrint Archive, Report 2016/1013, 2016. http://eprint.iacr.org/2016/1013
11. [11] K. Cohn-Gordon, C. Cremers, and L. Garratt, “On Post-Compromise Security.” Cryptology ePrint Archive, Report 2016/221, 2016. http://eprint.iacr.org/2016/221
12. [12] A. Langley, M. Hamburg, and S. Turner, “Elliptic Curves for Security.” Internet Engineering Task Force; RFC 7748 (Informational); IETF, Jan2016. http://www.ietf.org/rfc/rfc7748.txt
13. [13] NIST, “FIPS 180-4. Secure Hash Standard (SHS),” National Institute of Standards & Technology, Gaithersburg, MD, United States, 2012. http://csrc.nist.gov/publications/fips/fips180-4/fips-180-4.pdf
14. [14] P. Rogaway and T. Shrimpton, “A Provable-security Treatment of the Key-wrap Problem,” in Proceedings of the 24th Annual International Conference on The Theory and Applications of Cryptographic Techniques, 2006. http://web.cs.ucdavis.edu/~rogaway/papers/keywrap.html
15. [15] NIST, “FIPS 197. Advanced Encryption Standard,” National Institute of Standards & Technology, Gaithersburg, MD, United States, 2001. http://csrc.nist.gov/publications/fips/fips197/fips-197.pdf
16. [16] B. Kaliski, “PKCS #7: Cryptographic Message Syntax Version 1.5.” Internet Engineering Task Force; RFC 2315 (Informational); IETF, Mar1998. http://www.ietf.org/rfc/rfc2315.txt
17. [17] Y. Dodis, D. Jost, S. Katsumata, T. Prest, and R. Schmidt, “Triple ratchet: A bandwidth efficient hybrid-secure signal protocol.” Cryptology ePrint Archive, Paper 2025/078, 2025. https://eprint.iacr.org/2025/078
18. [18] C. Cremers, C. Jacomme, and A. Naska, “Formal analysis of SessionHandling in secure messaging: Lifting security from sessions to conversations,” in 32nd USENIX security symposium (USENIX security 23), 2023. https://www.usenix.org/conference/usenixsecurity23/presentation/cremers-session-handling
19. [19] N. Borisov, I. Goldberg, and E. Brewer, “Off-the-record Communication, or, Why Not to Use PGP,” in Proceedings of the 2004 ACM workshop on privacy in the electronic society, 2004. https://otr.cypherpunks.ca/otrwpes.pdf
20. [20] M. Abdalla and M. Bellare, “Increasing the Lifetime of a Key: A Comparative Analysis of the Security of Re-keying Techniques,” in Advances in Cryptology - ASIACRYPT 2000, 6th International Conference on the Theory and Application of Cryptology and Information Security, 2000. https://cseweb.ucsd.edu/~mihir/papers/rekey.html
21. [21] B. Olson, “Key Coercion after encrypted message transmission.” sci.crypt, 1994. https://groups.google.com/d/topic/sci.crypt/3MJzGwiTZ10/discussion
22. [22] Wikipedia, “Silent Circle Instant Messaging Protocol — Wikipedia, The Free Encyclopedia.” 2016. https://en.wikipedia.org/w/index.php?title=Silent_Circle_Instant_Messaging_Protocol
23. [23] G. Belvin, “A Secure Text Messaging Protocol.” Cryptology ePrint Archive, Report 2014/036, 2014. http://eprint.iacr.org/2014/036
24. [24] W. M. Petullo, X. Zhang, J. A. Solworth, D. J. Bernstein, and T. Lange, “MinimaLT: Minimal-latency Networking Through Better Security,” in Proceedings of the 2013 ACM SIGSAC Conference on Computer & Communications Security, 2013. http://doi.acm.org/10.1145/2508859.2516737
25. [25] A. Langley, “Pond/README.md,” 2012. https://github.com/agl/pond/commit/7bb06244b9aa121d367a6d556867992d1481f0c8
26. [26] M. Rogers and A. Back, “Asynchronous forward secrecy encryption.” Cryptography mailing list, 2013. http://lists.randombit.net/pipermail/cryptography/2013-September/005327.html
