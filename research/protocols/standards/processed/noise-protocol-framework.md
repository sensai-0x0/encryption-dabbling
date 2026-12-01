---
title: "The Noise Protocol Framework"
authors: ["Trevor Perrin"]
year: 2018
source_file: "raw/noise-protocol-framework.pdf"
source_url: "https://noiseprotocol.org/noise.pdf"
type: "specification"
tags: ["protocols", "standards"]
processed_date: "2026-12-01"
---


## Abstract

**Abstract (synthesized — no explicit abstract in source)**

The Noise Protocol Framework (Revision 34, 2018-07-11) defines a family of two-party cryptographic handshakes built from Diffie–Hellman key agreement, an AEAD cipher and a hash function. Handshakes are written in a small pattern language of tokens ("e", "s", "ee", "es", "se", "ss", "psk") that determine which DH public keys are sent and which DH operations are mixed into a running chaining key and handshake hash. The specification gives precise processing rules (the CipherState, SymmetricState and HandshakeState objects), a catalogue of one-way and interactive patterns with their payload security properties, and modifiers for pre-shared keys, fallback and compound protocols. The document also lists security considerations and application responsibilities for building secure channels on top of Noise.

## Summary

**Purpose.** Noise is "a framework for crypto protocols based on Diffie-Hellman key agreement." It describes single-message and interactive two-party handshakes in a compact pattern language, so a concrete protocol is fully named by its pattern and primitives, for example Noise_XX_25519_ChaChaPoly_SHA256. After the handshake, the parties use the derived keys for encrypted transport messages.

**Construction.**
- **Per-party state:** static and ephemeral key pairs (s, e); the remote public keys (rs, re); a handshake hash h over all handshake data; a chaining key ck that hashes all previous DH outputs; and an AEAD key k with counter nonce n.
- **Tokens:**
  - "e" generates and sends an ephemeral key in the clear and mixes it into h.
  - "s" sends the static key, encrypted once k exists.
  - "ee", "es", "se", "ss" perform the DH named by the two letters, mix the output into ck, and derive a new k with n reset to 0.

  Payloads are AEAD-encrypted with h as associated data, which gives key confirmation and transcript binding during the handshake.
- **Processing rules** are specified as CipherState, SymmetricState and HandshakeState objects, with a prologue mixed into h.
- **Patterns.** One-way patterns (N, K, X) and interactive patterns (such as NN, NK, XX, IK) come with validity rules. Examples: DH only between private and public keys, no key sent twice, no DH performed twice, and a fresh ephemeral before any encryption.
- **Extensions.** PSK tokens and pattern modifiers; compound protocols (the fallback modifier, zero-RTT, Noise Pipes); handshake indistinguishability; and advanced features (dummy keys, channel binding via h, rekey, out-of-order transport, half-duplex).
- **Primitives defined:** DH 25519 and 448; ciphers ChaChaPoly and AESGCM; hashes SHA256, SHA512, BLAKE2s and BLAKE2b.

**Security properties claimed.** Each pattern is annotated with payload properties:
- Source authentication levels 0–2, where 2 means sender authentication resistant to key-compromise impersonation.
- Destination confidentiality levels 0–5. Level 1 is encryption to an ephemeral recipient with forward secrecy. Levels 3–4 give weak forward secrecy. Level 5 is encryption to a known recipient with strong forward secrecy.
- Identity-hiding properties for the parties' static keys in many patterns (for example, encrypted with forward secrecy, or probe-able by an anonymous initiator).

**Known limitations / caveats (as stated).**
- **Applications must handle:** deciding whether a remote static key is acceptable (certificates, pinning) and preventing truncation of the transport stream.
- **Rollback attacks** are possible if a prior negotiation is not included in the prologue.
- **Key and nonce reuse is catastrophic:** static keys and PSKs must be used with one hash algorithm only and not outside Noise; ephemerals must never be reused; nonces must never repeat or wrap, capping transport messages at 2^64−1.
- **Invalid public keys** can force predictable DH outputs (for example all zeros with X25519). So a public key must not be used as a secret, and channel binding must use h, not ck.
- **AESGCM** loses security with volume; stay under 2^56 bytes (about 72 PB) per key.
- **Hash collisions** enable transcript-collision attacks.
- **Implementation fingerprinting** is possible.
- **Classical only:** the framework is defined entirely over classical DH.

**Why it matters for novel encryption.** Noise's token and state-machine discipline is the cleanest existing way to specify and reason about a handshake. Its pattern catalogue already tabulates authentication, forward-secrecy and identity-hiding levels. A new handshake can be framed as new tokens, for example KEM-based post-quantum tokens, as explored in later work outside this document. It then inherits Noise's transcript hashing, its validity rules, and a precise statement of what each message achieves.

## Citations

1. [1] P. Rogaway, “Authenticated-encryption with Associated-data,” in Proceedings of the 9th ACM Conference on Computer and Communications Security, 2002. http://web.cs.ucdavis.edu/~rogaway/papers/ad.pdf
2. [2] Okamoto, Tatsuaki and Pointcheval, David, “The Gap-Problems: A New Class of Problems for the Security of Cryptographic Schemes,” in Proceedings of the 4th International Workshop on Practice and Theory in Public Key Cryptography: Public Key Cryptography, 2001. https://www.di.ens.fr/~pointche/Documents/ Papers/2001_pkc.pdf
3. [3] H. Krawczyk, M. Bellare, and R. Canetti, “HMAC: Keyed-Hashing for Message Authentication.” Internet Engineering Task Force; RFC 2104 (Informational); IETF, Feb-1997. http://www.ietf.org/rfc/rfc2104.txt
4. [4] H. Krawczyk and P. Eronen, “HMAC-based Extract-and-Expand Key Derivation Function (HKDF).” Internet Engineering Task Force; RFC 5869 (Informational); IETF, May-2010. http://www.ietf.org/rfc/rfc5869.txt
5. [5] D. J. Bernstein, M. Hamburg, A. Krasnova, and T. Lange, “Elligator: Ellipticcurve points indistinguishable from uniform random strings.” Cryptology ePrint Archive, Report 2013/325, 2013. http://eprint.iacr.org/2013/325
6. [6] Markku-Juhani O. Saarinen, “Beyond Modes: Building a Secure Record Protocol from a Cryptographic Sponge Permutation.” Cryptology ePrint Archive, Report 2013/772, 2013. http://eprint.iacr.org/2013/772
7. [7] A. Langley, M. Hamburg, and S. Turner, “Elliptic Curves for Security.” Internet Engineering Task Force; RFC 7748 (Informational); IETF, Jan-2016. http://www.ietf.org/rfc/rfc7748.txt
8. [8] Y. Nir and A. Langley, “ChaCha20 and Poly1305 for IETF Protocols.” Internet Engineering Task Force; RFC 7539 (Informational); IETF, May-2015. http: //www.ietf.org/rfc/rfc7539.txt
9. [9] M. J. Dworkin, “SP 800-38D. Recommendation for Block Cipher Modes of Operation: Galois/Counter Mode (GCM) and GMAC,” National Institute of Standards & Technology, Gaithersburg, MD, United States, 2007. http: //nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38d.pdf
10. [10] NIST, “FIPS 180-4. Secure Hash Standard (SHS),” National Institute of Standards & Technology, Gaithersburg, MD, United States, 2012. http: //csrc.nist.gov/publications/fips/fips180-4/fips-180-4.pdf
11. [11] M.-J. Saarinen and J.-P. Aumasson, “The BLAKE2 Cryptographic Hash and Message Authentication Code (MAC).” Internet Engineering Task Force; RFC 7693 (Informational); IETF, Nov-2015. http://www.ietf.org/rfc/rfc7693.txt
12. [12] H. Krawczyk, “‘Cryptographic extraction and key derivation: The hkdf scheme’.” Cryptology ePrint Archive, Report 2010/264, 2010. http://eprint.iacr. org/2010/264
13. [13] D. J. Bernstein, T. Lange, and P. Schwabe, “NaCl: Networking and Cryptography Library.”. https://nacl.cr.yp.to/
14. [14] D. J. Bernstein, “CurveCP: Usable security for the Internet.”. https:// curvecp.org
15. [15] H. Krawczyk, “SIGMA: The ‘SIGn-and-MAc’ Approach to Authenticated Diffie-Hellman and Its Use in the IKE Protocols,” in Advances in Cryptology CRYPTO 2003, 2003. http://webee.technion.ac.il/~hugo/sigma.html
16. [16] S. Halevi and H. Krawczyk, “One-Pass HMQV and Asymmetric KeyWrapping.” Cryptology ePrint Archive, Report 2010/638, 2010. http://eprint. iacr.org/2010/638
17. [17] I. Goldberg, D. Stebila, and B. Ustaoglu, “Anonymity and One-way Authentication in Key Exchange Protocols,” Design, Codes, and Cryptography, vol. 67, no. 2, May 2013. http://cacr.uwaterloo.ca/techreports/2011/cacr2011-11.pdf
18. [18] M. Di Raimondo, R. Gennaro, and H. Krawczyk, “Secure Off-the-record Messaging,” in Proceedings of the 2005 ACM Workshop on Privacy in the Electronic Society, 2005. http://www.dmi.unict.it/diraimondo/web/wp-content/ uploads/papers/otr.pdf
19. [19] C. Kudla and K. G. Paterson, “Modular Security Proofs for Key Agreement Protocols,” in Advances in Cryptology - ASIACRYPT 2005: 11th International Conference on the Theory and Application of Cryptology and Information Security, 2005. http://www.isg.rhul.ac.uk/~kp/ModularProofs.pdf
20. [20] S. Blake-Wilson, D. Johnson, and A. Menezes, “Key agreement protocols and their security analysis,” in Crytography and Coding: 6th IMA International Conference Cirencester, UK, December 17–19, 1997 Proceedings, 1997. http: //citeseerx.ist.psu.edu/viewdoc/summary?doi=10.1.1.25.387
21. [21] M. Hamburg, “Key Exchange and DuplexWrap-like protocols.” Noise@moderncrypto.org Mailing List, 2015. https://moderncrypto.org/ mail-archive/noise/2015/000098.html
22. [22] Mike Hamburg, “The STROBE protocol framework.” Cryptology ePrint Archive, Report 2017/003, 2017. http://eprint.iacr.org/2017/003
23. [23] T. Perrin and M. Marlinspike, “The Double Ratchet Algorithm,” 2016. https://whispersystems.org/docs/specifications/doubleratchet/

(auto-cleaned: page-break fragments rejoined to the preceding entry; running headers and appendix bleed removed)
