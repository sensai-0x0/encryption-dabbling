---
title: "FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism"
authors: ["National Institute of Standards and Technology"]
year: 2024
source_file: "raw/nist-fips-203-ml-kem.pdf"
source_url: "https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.203.pdf"
type: "specification"
tags: ["protocols", "standards"]
processed_date: "2026-12-01"
---

## Abstract

A key-encapsulation mechanism (KEM) is a set of algorithms that, under certain conditions, can be used by two parties to establish a shared secret key over a public channel. A shared secret key that is securely established using a KEM can then be used with symmetric-key cryptographic algorithms to perform basic tasks in secure communications, such as encryption and authentication. This standard specifies a key-encapsulation mechanism called ML-KEM. The security of ML-KEM is related to the computational difficulty of the Module Learning with Errors problem. At present, ML-KEM is believed to be secure, even against adversaries who possess a quantum computer. This standard specifies three parameter sets for ML-KEM. In order of increasing security strength and decreasing performance, these are ML-KEM-512, ML-KEM-768, and ML-KEM-1024.

## Summary

**Purpose.** FIPS 203 (published and effective August 13, 2024) standardizes ML-KEM, derived from CRYSTALS-Kyber, as NIST's primary post-quantum key-establishment primitive. It is the KEM used (as Kyber/ML-KEM) by PQXDH, the ML-KEM Braid/SPQR and iMessage PQ3 in this corpus.

**Construction.** Two layers. (1) *K-PKE*, an MLWE public-key encryption scheme over R_q = Z_q[X]/(X^256+1) with n = 256, q = 3329, using the NTT for fast polynomial multiplication. K-PKE.KeyGen(d): (ρ, σ) = G(d‖k) (k byte added for domain separation in the final standard); matrix Â ∈ (T_q)^{k×k} sampled from ρ via SampleNTT (SHAKE128 XOF); s, e sampled from centred binomial distributions via PRF_η (SHAKE256); t̂ = Â·ŝ + ê; ek_PKE = ByteEncode12(t̂)‖ρ. Encryption produces compressed u, v (d_u, d_v bits). (2) *ML-KEM* via a Fujisaki-Okamoto transform: KeyGen_internal(d, z) sets ek = ek_PKE and dk = dk_PKE‖ek‖H(ek)‖z. Encaps_internal(ek, m): (K, r) = G(m‖H(ek)); c = K-PKE.Encrypt(ek, m, r). Decaps_internal: m′ = Decrypt(c); (K′, r′) = G(m′‖h); K̄ = J(z‖c); re-encrypt to c′; if c ≠ c′ output K̄ ("implicit rejection"), else K′. Hashes: H = SHA3-256, G = SHA3-512, J = SHAKE256 (32 bytes). Parameter sets: ML-KEM-512 (k=2, η1=3, d_u=10, d_v=4; category 1), ML-KEM-768 (k=3; category 3), ML-KEM-1024 (k=4, d_u=11, d_v=5; category 5). Sizes (ek/dk/ct bytes): 800/1632/768, 1184/2400/1088, 1568/3168/1568; shared secret always 32 bytes. Decapsulation failure rates 2^-138.8, 2^-164.8, 2^-174.8.

**Security properties claimed.** Security rests on the presumed hardness of MLWE; ML-KEM "is believed to satisfy so-called IND-CCA2 security" and to be secure against quantum adversaries; each parameter set is claimed at least as hard to break as AES-128/192/256-equivalent categories 1/3/5. Correctness holds with overwhelming probability; a proof of asymptotic security exists "in a certain heuristic model". NIST recommends ML-KEM-768 as the default.

**Known limitations / caveats.** K-PKE is not IND-CCA2 and shall not be used standalone. A combined (hybrid) KEM including ML-KEM "might not meet IND-CCA2 security" and must be assessed (SP 800-227). Implementations must perform input checking on ek (modulus check) and dk (hash check), though checking does not guarantee ek was honestly generated; must use an approved RBG of ≥128/192/256-bit strength; must destroy intermediate values (including the implicit-reject flag); must not expose derandomized internal functions except for testing; must avoid floating-point arithmetic. Conformance "does not guarantee that the result will be secure". The standard specifies a KEM only — it provides no authentication.

**Why it matters for novel encryption.** ML-KEM is the PQ building block every protocol here hybridizes with; its large keys/ciphertexts (≈1–1.5 KB) drive the bandwidth problems of SPQR/PQ3, and its hash-of-ek binding (G(m‖H(ek))) is the property PQXDH and the Braid rely on to stop re-encapsulation attacks — any new scheme must state which KEM binding properties it assumes.

## Citations

(re-extracted manually: page-header lines removed and split entries rejoined)

1. [1] National Institute of Standards and Technology (2024) Recommendations for keyencapsulation mechanisms, (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-227. [Forthcoming; will be available at https://csrc.nist.gov/publications].
2. [2] Barker EB, Chen L, Roginsky AL, Vassilev A, Davis R (2018) Recommendation for pair-wise key-establishment schemes using discrete logarithm cryptography (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-56A Revision 3. https://doi.org/10.6028/NIST.SP.800-56Ar3.
3. [3] Barker EB, Chen L, Roginsky AL, Vassilev A, Davis R, Simon S (2019) Recommendation for pair-wise key-establishment using integer factorization cryptography (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-56B Revision 2. https://doi.org/10.6028/NIST.SP.800-56Br2.
4. [4] Avanzi R, Bos J, Ducas L, Kiltz E, Lepoint T, Lyubashevsky V, Schanck JM, Schwabe P, Seiler G, Stehlé D (2020) CRYSTALS-Kyber algorithm specifications and supporting documentation, Third-round submission to the NIST’s post-quantum cryptography standardization process. Available at https://csrc.nist.gov/Projects/post-quantum-cryptography/post-quantum-cry ptography-standardization/round-3-submissions.
5. [5] National Institute of Standards and Technology (2015) Secure hash standard (SHS), (U.S. Department of Commerce, Washington, DC), Federal Information Processing Standards Publication (FIPS) 180-4. https://doi.org/10.6028/NIST.FIPS.180-4.
6. [6] National Institute of Standards and Technology (2015) SHA-3 standard: Permutation-based hash and extendable-output functions, (U.S. Department of Commerce, Washington, DC), Federal Information Processing Standards Publication (FIPS) 202. https://doi.org/10.6028/ NIST.FIPS.202.
7. [7] Barker EB (2020) Recommendation for key management: Part 1 - General, (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-57 Part 1, Rev. 5 [or as amended]. https://doi.org/10.6028/NIST.SP.800-57pt1r5.
8. [8] Bos J, Ducas L, Kiltz E, Lepoint T, Lyubashevsky V, Schanck JM, Schwabe P, Seiler G, Stehlé D (2018) CRYSTALS-Kyber: A CCA-secure module-lattice-based KEM. 2018 IEEE European Symposium on Security and Privacy (EuroS&P), pp 353–367. https://doi.org/10.1109/Euro SP.2018.00032.
9. [9] Langlois A, Stehlé D (2015) Worst-case to average-case reductions for module lattices. Designs, Codes and Cryptography 75(3):565–599. https://doi.org/10.1007/s10623-014-9 938-4.
10. [10] Regev O (2005) On lattices, learning with errors, random linear codes, and cryptography. Proceedings of the Thirty-Seventh Annual ACM Symposium on Theory of Computing STOC ’05 (Association for Computing Machinery, New York, NY, USA), pp 84––93. https://doi.org/ 10.1145/1060590.1060603.
11. [11] Fujisaki E, Okamoto T (2013) Secure integration of asymmetric and symmetric encryption schemes. Journal of Cryptology 26:80–101. https://doi.org/10.1007/s00145-011-9114-1.
12. [12] Hofheinz D, Hövelmanns K, Kiltz E (2017) A modular analysis of the Fujisaki-Okamoto transformation. Theory of Cryptography, eds Kalai Y, Reyzin L (Springer International Publishing, Cham), pp 341–371. https://doi.org/10.1007/978-3-319-70500-2_12.
13. [13] Katz J, Lindell Y (2020) Introduction to Modern Cryptography (Chapman & Hall/CRC), 3rd Ed.
14. [14] Almeida JB, Olmos SA, Barbosa M, Barthe G, Dupressoir F, Grégoire B, Laporte V, Léchenet JC, Low C, Oliveira T, Pacheco H, Quaresma M, Schwabe P, Strub PY (2024) Formally verifying Kyber episode V: Machine-checked IND-CCA security and correctness of ML-KEM in EasyCrypt, Cryptology ePrint Archive, Paper 2024/843. Available at https://eprint.iacr.org/2024/843.
15. [15] Ducas L, Schanck J (2021) Security estimation scripts for Kyber and Dilithium, Github repository. Available at https://github.com/pq-crystals/security-estimates.
16. [16] Chen L (2022) Recommendation for key derivation using pseudorandom functions, (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-108r1-upd1, Includes updates as of February 2, 2024. https://doi.org/10.6028/NIST.SP. 800-108r1-upd1.
17. [17] Barker EB, Chen L, Davis R (2020) Recommendation for key-derivation methods in keyestablishment schemes (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-56C Revision 2. https://doi.org/10.6028/NIST.SP.800-56C r2.
18. [18] Barker EB, Kelsey JM (2015) Recommendation for random number generation using deterministic random bit generators, (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-90A, Rev. 1. https://doi.org/10.6028/NIST.SP. 800-90Ar1.
19. [19] Sönmez Turan M, Barker EB, Kelsey JM, McKay KA, Baish ML, Boyle M (2018) Recommendation for the entropy sources used for random bit generation, (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-90B. https://doi.org/10.6028/NIST.SP.800-90B.
20. [20] Barker E, Kelsey J, McKay K, Roginsky A, Turan MS (2024) Recommendation for random bit generator (RBG) constructions, (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-90C 4pd. https://doi.org/10.6028/NIST.SP.80 0-90C.4pd.
21. [21] Kelsey J, Chang S, Perlner R (2016) SHA-3 Derived Functions: cSHAKE, KMAC, TupleHash and ParallelHash, (National Institute of Standards and Technology, Gaithersburg, MD), NIST Special Publication (SP) 800-185 [or as amended]. https://doi.org/10.6028/NIST.SP.800-1 85.
22. [22] National Institute of Standards and Technology (2016) Submission requirements and evaluation criteria for the post-quantum cryptography standardization process. Available at https://csrc.nist.gov/CSRC/media/Projects/Post-Quantum-Cryptography/documents/call-f or-proposals-final-dec-2016.pdf.
23. [23] Alagic G, Apon D, Cooper D, Dang Q, Dang T, Kelsey J, Lichtinger J, Liu YK, Miller C, Moody D, Peralta R, Perlner R, Robinson A, Smith-Tone D (2022) Status report on the third round of the NIST post-quantum cryptography standardization process (National Institute of Standards and Technology, Gaithersburg, MD), NIST Interagency or Internal Report (IR) 8413. https://doi.org/10.6028/NIST.IR.8413-upd1.
24. [24] CRYSTALS-Kyber submission team (2023) “Discussion about Kyber’s tweaked FO transform”, PQC-Forum Post. Available at https://groups.google.com/a/list.nist.gov/g/pqc-forum/c/W FRDl8DqYQ4.
25. [25] CRYSTALS-Kyber submission team (2023) “Kyber decisions, part 2: FO transform”, PQCForum Post. Available at https://groups.google.com/a/list.nist.gov/g/pqc-forum/c/C0D3W 1KoINY/m/99kIvydoAwAJ.
