---
title: "The ML-KEM Braid Protocol (SPQR / Triple Ratchet)"
authors: ["Rolfe Schmidt"]
year: 2025
source_file: "raw/signal-mlkem-braid.pdf"
source_url: "https://signal.org/docs/specifications/mlkembraid/mlkembraid.pdf"
type: "specification"
tags: ["protocols", "signal"]
processed_date: "2026-12-01"
---

## Abstract

**Abstract (synthesized — no explicit abstract in source)**

The ML-KEM Braid is a Sparse Continuous Key Agreement (SCKA) protocol that uses NIST-standardized ML-KEM to let two parties produce a sequence of post-quantum secure shared secrets with forward secrecy and post-compromise security that carry over to higher-level protocols such as the Double Ratchet. Because post-quantum key-agreement messages are much larger than elliptic-curve keys, the protocol splits them into erasure-coded chunks and exploits an incremental KEM interface to send encapsulation-key and ciphertext pieces in parallel. The specification (Revision 1, 2025-02-21; last updated 2025-09-26) defines the state machine, an optional ratcheted authenticator, and security considerations centred on the "vulnerable message set".

## Summary

**Purpose.** Provide bandwidth-feasible, post-quantum continuous key agreement for Signal's Sparse Post-Quantum Ratchet (SPQR), whose outputs are mixed into the Triple Ratchet.

**Construction.** *SCKA interface*: Send(state) → (msg, sending_epoch, output_key) and Receive(state, msg) → (receiving_epoch, output_key), with requirements of session-key consistency, per-participant epoch uniqueness, sender/receiver epoch knowledge and epoch agreement. *Incremental KEM*: KeyGen → (dk, ek_header, ek_vector); Encaps1(ek_header) → (encaps_secret, ct1, shared_secret); Encaps2(encaps_secret, ek_header, ek_vector) → ct2; Decaps(dk, ct1, ct2). For ML-KEM, ek_header = ek_seed (32 bytes) || hek = SHA3-256(ek_seed || ek_vector). *One epoch*: A samples an ML-KEM keypair and sends the header in chunks; B, once it can decode the header, runs Encaps1 and streams ct1; on A's first ct1 chunk A switches to streaming ek_vector, so both directions run in parallel; A acknowledges full ct1 receipt; B, holding ek_vector and the ack, computes ct2 = Encaps2 and streams it; A decapsulates; the parties then swap roles for the next epoch. Messages carry epoch, a type (None, Hdr, Ek, EkCt1Ack, Ct1Ack, Ct1, Ct2) and an erasure-code chunk (Reed-Solomon over GF(2^16) recommended; fountain codes like RaptorQ as alternative). Output keys are KDF_OK(shared_secret, epoch) via HKDF with info PROTOCOL_INFO || ":SCKA Key" || epoch. An optional *Ratcheted Authenticator* holds root_key and mac_key updated by KDF_AUTH(root_key, key, epoch) and MACs (HMAC-SHA256 recommended) headers and ciphertexts; verification failure requires a new session. Initialization from a preshared secret (e.g. PQXDH) puts Alice in KeysUnsampled and Bob in NoHeaderReceived at epoch 1. Parameters cover ML-KEM-512/768/1024 (e.g. ML-KEM-768: header 64, EK 1152, CT1 960, CT2 128 bytes).

**Security properties claimed.** ProVerif models prove, in the Dolev-Yao model, correctness, Forward Secrecy and Post-Compromise Security as required of an SCKA, plus mutual authentication; it is closely related to Opp-UniKEM-CKA proven secure in [3]. ML-KEM's use of the encapsulation-key hash gives key-binding properties beyond IND-CCA.

**Known limitations / caveats.** Healing is measured by the *vulnerable message set*, which is not intrinsic: it depends on sending behaviour and is unbounded if one party never replies. With 32-byte chunks and ML-KEM-768, an epoch needs 3 + 30 + 36 + 5 messages; doubling bandwidth does not double healing speed when parties go offline. A network attacker can stall ratcheting by exploiting finite codeword domains (block > 99.9% of messages with GF(2^16), 86% with GF(2^8)). RaptorQ increases the vulnerable set ~4% of the time. Alternate KEMs may lack ML-KEM's binding properties. Fixed-width epoch counters can wrap and repeat keys (64-bit recommended). Internal authentication costs 64 bytes per epoch.

**Why it matters for novel encryption.** It is a concrete answer to PQ post-compromise security under bandwidth limits, and openly names levers for improvement: IND-CPA "ratcheting KEMs" reusing ciphertext as a future public key, deriving ek seeds from shared state to skip the header, and better behaviour for asymmetric/offline conversations.

## Citations

(re-extracted manually)

1. [1] “Module-lattice-based key-encapsulation mechanism standard.” https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.203.ipd.pdf
2. [2] T. Perrin and M. Marlinspike, “The Double Ratchet Algorithm,” 2016. https://signal.org/docs/specifications/doubleratchet/
3. [3] B. Auerbach, Y. Dodis, D. Jost, S. Katsumata, and R. Schmidt, “How to compare two-party secure messaging protocols: A quest for a more efficient and secure post-quantum protocol,” 2025.
4. [4] E. Fujisaki and T. Okamoto, “Secure integration of asymmetric and symmetric encryption schemes,” J. Cryptol., vol. 26, no. 1, 2013. https://doi.org/10.1007/s00145-011-9114-1
5. [5] H. Krawczyk and P. Eronen, “HMAC-based Extract-and-Expand Key Derivation Function (HKDF).” Internet Engineering Task Force; RFC 5869 (Informational); IETF, May-2010. http://www.ietf.org/rfc/rfc5869.txt
6. [6] “Protocol buffers.” https://protobuf.dev/
7. [7] E. Kret and R. Schmidt, “The PQXDH key agreement protocol,” 2023. https://signal.org/docs/specifications/pqxdh/
8. [8] Y. Dodis, D. Jost, S. Katsumata, T. Prest, and R. Schmidt, “Triple ratchet: A bandwidth efficient hybrid-secure signal protocol.” Cryptology ePrint Archive, Paper 2025/078, 2025. https://eprint.iacr.org/2025/078
9. [9] K. Bhargavan, C. Jacomme, and F. Kiefer, “PQXDH formal analysis git repository.” https://github.com/Inria-Prosecco/pqxdh-analysis
10. [10] C. J. F. Cremers, A. Dax, and N. Medinger, “Keeping up with the KEMs: Stronger security notions for KEMs and automated analysis of KEM-based protocols,” in Conference on computer and communications security, 2024. https://api.semanticscholar.org/CorpusID:268289969
11. [11] M. Luby, A. Shokrollahi, M. Watson, T. Stockhammer, and L. Minder, “RaptorQ Forward Error Correction Scheme for Object Delivery.” Internet Engineering Task Force; RFC 6330 (Proposed Standard); IETF, Aug-2011. http://www.ietf.org/rfc/rfc6330.txt
12. [12] “ProVerif.” https://bblanche.gitlabpages.inria.fr/proverif/
13. [13] S. Messenger, “Sparse Post-Quantum Ratchet,” 2025. https://github.com/signalapp/sparsepostquantumratchet
