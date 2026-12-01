---
title: "The XEdDSA and VXEdDSA Signature Schemes"
authors: ["Trevor Perrin (editor)"]
year: 2016
source_file: "raw/signal-xeddsa.pdf"
source_url: "https://signal.org/docs/specifications/xeddsa/xeddsa.pdf"
type: "specification"
tags: ["protocols", "signal"]
processed_date: "2026-12-01"
---

## Abstract

**Abstract (synthesized — no explicit abstract in source)**

This specification (Revision 1, 2016-10-20) describes XEdDSA, a way to create and verify EdDSA-compatible signatures using public- and private-key formats originally defined for the X25519 and X448 Diffie-Hellman functions, so that a single key-pair format serves both ECDH and signatures. It also defines VXEdDSA, which extends XEdDSA into a verifiable random function (VRF) whose output is unique for a message and public key and pseudorandom to anyone who has not seen a signature on that message. Concrete instantiations are given for Curve25519 (XEd25519) and Curve448 (XEd448), together with performance and security considerations.

## Summary

**Purpose.** Let Signal-style protocols sign with Montgomery-form (X25519/X448) identity keys — e.g. X3DH's prekey signature Sig(IK_B, Encode(SPK_B)) — without maintaining a separate Ed25519 key, and provide a VRF variant.

**Construction.** Curves are used in twisted Edwards form, birationally equivalent to the Montgomery curve. `convert_mont(u)` masks excess high bits of a Montgomery u-coordinate, maps it to a twisted Edwards y via `u_to_y`, and forces the sign bit to 0 (an idea from Jivsov). `calculate_key_pair(k)` computes E = kB and sets a = −k mod q if E's sign bit is 1, otherwise a = k, so the Edwards public key A always has sign bit 0. Domain-separated hashes hash_i(X) = hash(2^b − 1 − i || X) (default SHA-512) prefix 0xFF…, 0xFE…, etc., never a valid scalar/point encoding; hash_0 is reserved for other specs (cf. X3DH's F prefix). **XEdDSA sign**(k, M, Z with 64 random bytes): r = hash_1(a || M || Z) mod q; R = rB; h = hash(R || A || M) mod q; s = r + ha mod q; output R || s. **Verify**: range-check u, R.y, s; A = convert_mont(u); check on_curve; accept iff R == sB − hA. **VXEdDSA**: Bv = hash_to_point(A || M) using hash_2 and the Elligator 2 map (with cofactor clearing); V = aBv; r = hash_3(a || V || Z); R = rB, Rv = rBv; h = hash_4(A || V || R || Rv || M); s = r + ha; signature V || h || s and VRF output v = hash_5(cV) mod 2^b. Verification rejects small-order A, V, Bv and recomputes R = sB − hA, Rv = sBv − hV. Curve parameters: Curve25519 (p = 2^255 − 19, B = convert_mont(9)), Curve448 (p = 2^448 − 2^224 − 1, B = convert_mont(5)); XEd448 uses SHA-512 rather than a 912-bit hash.

**Security properties claimed.** EdDSA-compatible signatures; VXEdDSA outputs are unique per (message, public key) and indistinguishable from random without a signature. Signing hashes a long-term secret with the message *and* fresh randomness, adding resilience against nonce reuse via glitches/side channels compared to purely deterministic signing. It is safe to use one key pair for both XEdDSA and VXEdDSA.

**Known limitations / caveats.** Signatures are randomized: the caller must pass fresh secret 64-byte Z each time; reuse of r reveals the private key a = (s1 − s2)/(h1 − h2). Signing must be constant time; calculate_key_pair and elligator2 contain conditional branches requiring care. Using the same key pair for signatures and Diffie-Hellman is safe only "under some circumstances" and is "a complicated topic requiring careful analysis", outside scope (PQXDH later notes a full joint GapDH + UF-CMA proof is still missing). Signing is ~2× slower than EdDSA unless E is cached; messages are hashed twice, motivating selective pre-hashing. The scheme is purely elliptic-curve and not quantum-resistant.

**Why it matters for novel encryption.** XEdDSA embodies the "one key, two primitives" design and domain-separation trick used across Signal; any PQ or hybrid replacement must decide whether to keep identity-key reuse across KEM/signature roles, which has no PQ analogue in these documents.

## Citations

1. [1] D. J. Bernstein, N. Duif, T. Lange, P. Schwabe, and B.-Y. Yang, “High-speed high-security signatures,” Journal of Cryptographic Engineering, vol. 2, no. 2, 2012. https://ed25519.cr.yp.to/ed25519-20110705.pdf
2. [2] D. J. Bernstein, S. Josefsson, T. Lange, P. Schwabe, and B.-Y. Yang, “EdDSA for more curves.” Cryptology ePrint Archive, Report 2015/677, 2015. http: //eprint.iacr.org/2015/677
3. [3] D. J. Bernstein, “Curve25519: New Diffie-Hellman Speed Records,” in Public Key Cryptography - PKC 2006: 9th International Conference on Theory and Practice in Public-Key Cryptography, New York, NY, USA, April 24-26, 2006. Proceedings, Berlin, Heidelberg: Springer Berlin Heidelberg, 2006. https://cr. yp.to/ecdh/curve25519-20060209.pdf
4. [4] A. Langley, M. Hamburg, and S. Turner, “Elliptic Curves for Security.” Internet Engineering Task Force; RFC 7748 (Informational); IETF, Jan-2016. http://www.ietf.org/rfc/rfc7748.txt
5. [5] S. Micali, M. Rabin, and S. Vadhan, “Verifiable Random Functions,” in Proceedings of the 40th Annual Symposium on the Foundations of Computer Science, 1999. https://people.csail.mit.edu/silvio/Selected%20Scientific%20Papers/ Pseudo%20Randomness/Verifiable_Random_Functions.pdf
6. [6] Y. Dodis and A. Yampolskiy, “A Verifiable Random Function with Short Proofs and Keys,” in Public Key Cryptography - PKC 2005: 8th International Workshop on Theory and Practice in Public Key Cryptography, Les Diablerets, Switzerland, January 23-26, 2005. Proceedings, Berlin, Heidelberg: Springer Berlin Heidelberg, 2005. https://www.cs.nyu.edu/~dodis/ps/short-vrf.pdf
7. [7] Wikipedia, “Fermat’s little theorem — Wikipedia, The Free Encyclopedia.” 2016. https://en.wikipedia.org/w/index.php?title=Fermat%27s_little_theorem
8. [8] D. J. Bernstein, P. Birkner, M. Joye, T. Lange, and C. Peters, “Twisted Edwards Curves.” Cryptology ePrint Archive, Report 2008/013, 2008. http: //eprint.iacr.org/2008/013
9. [9] A. Jivsov, “Compact representation of an elliptic curve point,” Internet Engineering Task Force; Internet Engineering Task Force, InternetDraft draft-jivsov-ecc-compact-05, Sep. 2014. https://tools.ietf.org/html/ draft-jivsov-ecc-compact-05
10. [10] NIST, “FIPS 180-4. Secure Hash Standard (SHS),” National Institute of Standards & Technology, Gaithersburg, MD, United States, 2012. http: //csrc.nist.gov/publications/fips/fips180-4/fips-180-4.pdf
11. [11] D. J. Bernstein, M. Hamburg, A. Krasnova, and T. Lange, “Elligator: Elliptic-curve points indistinguishable from uniform random strings.” Cryptology ePrint Archive, Report 2013/325, 2013. http://eprint.iacr.org/2013/325
12. [12] Wikipedia, “Legendre symbol — Wikipedia, The Free Encyclopedia.” 2016. https://en.wikipedia.org/w/index.php?title=Legendre_symbol
13. [13] I. Liusvaara and S. Josefsson, “Edwards-curve Digital Signature Algorithm (EdDSA),” Internet Engineering Task Force; Internet Engineering Task Force, Internet-Draft draft-irtf-cfrg-eddsa-08, Oct. 2016. https://tools.ietf.org/html/ draft-irtf-cfrg-eddsa-08
14. [14] T. Pornin, “Deterministic Usage of the Digital Signature Algorithm (DSA) and Elliptic Curve Digital Signature Algorithm (ECDSA).” Internet Engineering Task Force; RFC 6979 (Informational); IETF, Aug-2013. http://www.ietf.org/ rfc/rfc6979.txt
15. [15] J. P. Degabriele, A. Lehmann, K. G. Paterson, N. P. Smart, and M. Strefler, “On the Joint Security of Encryption and Signature in EMV.” Cryptology ePrint Archive, Report 2011/615, 2011. http://eprint.iacr.org/2011/615
16. [16] M. S. Melara, A. Blankstein, J. Bonneau, E. W. Felten, and M. J. Freedman, “CONIKS: Bringing key transparency to end users.” Cryptology ePrint Archive, Report 2014/1004, 2014. http://eprint.iacr.org/2014/1004
