---
title: "The PQXDH Key Agreement Protocol"
authors: ["Ehren Kret", "Rolfe Schmidt"]
year: 2023
source_file: "raw/signal-pqxdh.pdf"
source_url: "https://signal.org/docs/specifications/pqxdh/pqxdh.pdf"
type: "specification"
tags: ["protocols", "signal"]
processed_date: "2026-12-01"
---

## Abstract

**Abstract (synthesized — no explicit abstract in source)**

PQXDH ("Post-Quantum Extended Diffie-Hellman") is a key agreement protocol that establishes a shared secret key between two parties who mutually authenticate each other based on public keys, for asynchronous settings where the recipient is offline and has published prekeys to a server. It extends X3DH by adding a post-quantum KEM encapsulation (e.g. CRYSTALS-Kyber-1024) to the key derivation. PQXDH provides post-quantum forward secrecy and a form of cryptographic deniability, but in this revision (Revision 3, 2023-05-24; last updated 2024-01-23) still relies on the hardness of the discrete log problem for mutual authentication.

## Summary

**Purpose.** Protect the initial Signal handshake against "harvest now, decrypt later" attacks by quantum adversaries while preserving X3DH's asynchronous, deniable workflow.

**Construction.** Parameters: curve (curve25519 or curve448, for which XEdDSA is specified), hash (SHA-256/512), info (≥ 8 bytes), pqkem (an IND-CCA post-quantum KEM, e.g. CRYSTALS-Kyber-1024), aead (IND-CPA and INT-CTXT post-quantum secure), and encoders EncodeEC/EncodeKEM whose ranges must be pairwise disjoint. KDF is HKDF with IKM = F || KM (F = 32 or 57 0xFF bytes), zero salt, and info = "info_curve_hash_pqkem". Bob publishes IK_B; a signed curve prekey SPK_B; a signed **last-resort** pqkem prekey PQSPK_B; one-time curve prekeys OPK_B; and **signed** one-time pqkem prekeys PQOPK_B, each with an identifier. Alice's bundle contains IK_B, SPK_B, one pqkem prekey PQPK_B (a one-time PQOPK if any remain, else PQSPK_B), signatures, and optionally an OPK_B. Alice verifies all signatures, generates EK_A, computes (CT, SS) = PQKEM-ENC(PQPK_B), DH1 = DH(IK_A, SPK_B), DH2 = DH(EK_A, IK_B), DH3 = DH(EK_A, SPK_B), optional DH4 = DH(EK_A, OPK_B), and SK = KDF(DH1 || DH2 || DH3 [|| DH4] || SS). AD = EncodeEC(IK_A) || EncodeEC(IK_B), plus EncodeKEM(PQPK_B) if the KEM does not bind the public key into the ciphertext. The initial message carries IK_A, EK_A, CT, prekey identifiers and an AEAD ciphertext; Bob decapsulates, recomputes SK, and deletes used one-time keys and the ciphertext.

**Security properties claimed.** PQXDH composed with the Double Ratchet retains X3DH's classical security (GapDH) while the handshake requires breaking both GapDH and Module-LWE. A ProVerif/CryptoVerif analysis [11] proves authentication and secrecy, implying forward secrecy, resistance to harvest-now-decrypt-later, resistance to key-compromise impersonation, and session independence. Deniability: 1-out-of-2 deniability (Brendel et al.); deniable for Alice under Knowledge-of-DH assumptions, conjectured for Bob under a plaintext-awareness assumption on pqkem. A recorded transcript cannot be decrypted by a quantum computer; a deleted PQOPK gives post-quantum forward secrecy.

**Known limitations / caveats.** "Authentication in PQXDH is not quantum-secure"; PQXDH "is not designed to provide protection against active quantum attackers" — a quantum-capable malicious server could impersonate Bob by signing substitute KEM keys. "Post-quantum secure deniable mutual authentication is an open research problem"; NIST's KEM and signature standards provide no mechanism for it (ring or designated-verifier signatures are suggested). A full proof under a joint GapDH + UF-CMA assumption for reusing X25519/XEdDSA keys is still needed. The X3DH caveats remain: replay without one-time prekeys (post-PQXDH protocol MUST prevent catastrophic key reuse), last-resort pqkem prekey reuse ties PQ forward secrecy to signed-prekey lifetime, prekey draining, identity misbinding. Security depends on Alice's randomness for both DH and KEM. Generic IND-CCA KEMs permit re-encapsulation attacks breaking session independence (Kyber binds the public key, preventing this). Deniability against malicious quantum adversaries needs further research.

**Why it matters for novel encryption.** PQXDH is the deployed hybrid (ECDH + KEM) asynchronous handshake and explicitly leaves open PQ deniable mutual authentication, binding-property requirements on KEMs, and the last-resort prekey problem — clear targets for a new design.

## Citations

(re-extracted manually)

1. [1] T. Perrin, “The XEdDSA and VXEdDSA Signature Schemes,” 2016. https://signal.org/docs/specifications/xeddsa/
2. [2] “Module-lattice-based key-encapsulation mechanism standard.” https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.203.ipd.pdf
3. [3] A. Langley, M. Hamburg, and S. Turner, “Elliptic Curves for Security.” Internet Engineering Task Force; RFC 7748 (Informational); IETF, Jan2016. http://www.ietf.org/rfc/rfc7748.txt
4. [4] H. Krawczyk and P. Eronen, “HMAC-based Extract-and-Expand Key Derivation Function (HKDF).” Internet Engineering Task Force; RFC 5869 (Informational); IETF, May-2010. http://www.ietf.org/rfc/rfc5869.txt
5. [5] P. Rogaway, “Authenticated-encryption with Associated-data,” in Proceedings of the 9th ACM Conference on Computer and Communications Security, 2002. http://web.cs.ucdavis.edu/~rogaway/papers/ad.pdf
6. [6] M. Marlinspike and T. Perrin, “The X3DH Key Agreement Protocol,” 2016. https://signal.org/docs/specifications/x3dh/
7. [7] T. Perrin and M. Marlinspike, “The Double Ratchet Algorithm,” 2016. https://signal.org/docs/specifications/doubleratchet/
8. [8] K. Cohn-Gordon, C. Cremers, B. Dowling, L. Garratt, and D. Stebila, “A formal security analysis of the signal messaging protocol,” J. Cryptol., vol. 33, no. 4, 2020. https://doi.org/10.1007/s00145-020-09360-1
9. [9] T. Okamoto and D. Pointcheval, “The gap-problems: A new class of problems for the security of cryptographic schemes,” in Proceedings of the 4th international workshop on practice and theory in public key cryptography: Public key cryptography, 2001.
10. [10] A. Langlois and D. Stehlé, “Worst-case to average-case reductions for module lattices,” Des. Codes Cryptography, vol. 75, no. 3, Jun. 2015. https://doi.org/10.1007/s10623-014-9938-4
11. [11] K. Bhargavan, C. Jacomme, and F. Kiefer, “PQXDH formal analysis git repository.” https://github.com/Inria-Prosecco/pqxdh-analysis
12. [12] “ProVerif.” https://bblanche.gitlabpages.inria.fr/proverif/
13. [13] “CryptoVerif.” https://bblanche.gitlabpages.inria.fr/CryptoVerif/
14. [14] N. Unger and I. Goldberg, “Deniable Key Exchanges for Secure Messaging,” in Proceedings of the 22nd ACM SIGSAC Conference on Computer and Communications Security, 2015. https://cypherpunks.ca/~iang/pubs/dake-ccs15.pdf
15. [15] J. Brendel, R. Fiedler, F. Günther, C. Janson, and D. Stebila, “Postquantum asynchronous deniable key exchange and the signal handshake,” in Public-key cryptography - PKC 2022 - 25th IACR international conference on practice and theory of public-key cryptography, virtual event, march 8-11, 2022, proceedings, part II, 2022, vol. 13178. https://doi.org/10.1007/978-3-030-97131-1_1
16. [16] N. Vatandas, R. Gennaro, B. Ithurburn, and H. Krawczyk, “On the cryptographic deniability of the signal protocol,” in Applied cryptography and network security - 18th international conference, ACNS 2020, rome, italy, october 19-22, 2020, proceedings, part II, 2020, vol. 12147. https://doi.org/10.1007/978-3-030-57878-7_10
17. [17] D. Hofheinz, K. Hövelmanns, and E. Kiltz, “A modular analysis of the fujisaki-okamoto transformation,” in Theory of cryptography - 15th international conference, TCC 2017, baltimore, MD, USA, november 12-15, 2017, proceedings, part I, 2017, vol. 10677. https://doi.org/10.1007/978-3-319-70500-2_12
18. [18] K. Hashimoto, S. Katsumata, K. Kwiatkowski, and T. Prest, “An efficient and generic construction for signal’s handshake (X3DH): Post-quantum, state leakage secure, and deniable,” J. Cryptol., vol. 35, no. 3, 2022. https://doi.org/10.1007/s00145-022-09427-1
19. [19] NIST, “Submission requirements and evaluation criteria for the postquantum cryptography standardization process,” 2016. https://csrc.nist.gov/CSRC/media/Projects/Post-Quantum-Cryptography/documents/call-for-proposals-final-dec-2016.pdf
20. [20] NIST, “Post-quantum cryptography.” https://csrc.nist.gov/Projects/postquantum-cryptography
21. [21] “Kyber key encapsulation mechanism.” https://pq-crystals.org/kyber/
