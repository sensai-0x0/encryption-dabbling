---
title: "A Formal Analysis of the iMessage PQ3 Messaging Protocol (Basin et al.)"
authors: ["David Basin", "Felix Linker", "Ralf Sasse"]
year: unknown
source_file: "raw/apple-imessage-pq3-formal-analysis.pdf"
source_url: "https://security.apple.com/assets/files/A_Formal_Analysis_of_the_iMessage_PQ3_Messaging_Protocol_Basin_et_al.pdf"
type: "specification"
tags: ["protocols", "standards"]
processed_date: "2026-12-01"
---

## Abstract

We report on the design and verification of a highly performant, device-to-device messaging protocol offering strong security guarantees even against an adversary with quantum computing capabilities, called iMessage PQ3. The protocol leverages Apple’s identity services together with a custom, post-quantum secure initialization phase and afterwards it employs constructs from a double ratchet in the style of Signal, extended to provide post-quantum, post-compromise security. We present a detailed formal model of the protocol, a precise specification of its fine-grained security properties, and machine-checked proofs using the Tamarin prover. Particularly novel are the integration of postquantum secure key encapsulation into the relevant protocol phases and the detailed security claims along with their complete formal analysis, covering both key ratchets, including unbounded loops.

## Summary

**Purpose.** Technical report (no date on title page) formally verifying, with the Tamarin prover, the design of iMessage PQ3 — Apple's device-to-device messaging protocol over Apple Identity Services (IDS), used by iMessage, FaceTime, HomeKit and others — against an active network adversary who can compromise any key and will later have a quantum computer ("harvest now, decrypt later").

**Construction.** Key pairs: a P-256 ECDSA long-term identity key (signs every message), P-256 ECDH keys, and Kyber KEM keys (Kyber-1024 for pre-keys, Kyber-768 for ephemeral keys). Devices upload timestamped, identity-signed ECDH and KEM pre-key bundles to IDS and rotate them roughly every two weeks. *Session establishment*: Alice queries IDS for Bob's identity key, ECDH pre-key and KEM pre-key; generates an ephemeral ECDH key, samples a KEM shared secret and encapsulates it to Bob's KEM pre-key; derives the initial root key and chain key from a zero byte sequence (standing for the previous root key), the ECDH shared secret and the KEM shared secret (modelled as hkdf(hkdf(hkdf(ecdhSS,'0'), kemSS), dst)); derives a message key and encrypts; sends ciphertext, ECDH ephemeral public key, KEM encapsulation, a pre-key hash, and a signature over all of it. Bob verifies Alice's identity key via IDS and the signature, decapsulates, and derives the same keys. *Symmetric ratchet*: while the direction is unchanged, msgKey = hkdf(chainKey,'msg_key') and nextChainKey = hkdf(chainKey,'chain_key'). *Public-key ratchet* on change of direction: the new sender generates a fresh ECDH key and, depending on state, either (i) encapsulates a new KEM secret to the peer's freshly sent KEM public key or (ii) sends a new KEM public key (decided by a bandwidth-saving heuristic); the next root key mixes previous root key, new ECDH secret and the new KEM secret or zero bytes. Clients keep the three most recent incoming chains for out-of-order messages.

**Security properties claimed.** Machine-checked proofs of a unified secrecy lemma and an agreement lemma: forward secrecy w.r.t. long-term identity keys; forward secrecy and PCS w.r.t. ECDH ephemeral keys; PCS for ECDH pre-keys; post-quantum forward secrecy and PCS w.r.t. Kyber keys; and agreement (a received message with counter i was sent by the claimed peer unless its identity key was compromised). Notably, "in contrast to Signal, PQ3 provides post-compromise security also against active adversaries", provided identity keys do not leak. No attacks were found; the analysis surfaced specification ambiguities since fixed by Apple. Conjectured but unproven: forward secrecy for ECDH pre-keys, FS/PCS for chain and message keys, and injective agreement (replay protection).

**Known limitations / caveats.** IDS is assumed to distribute only authentic keys (key authentication is deferred to Contact Key Verification). Authentication relies on classical ECDSA and the identity key, stored in the Secure Enclave, is excluded from compromise for injective-agreement arguments. Only the design, not the implementation, was analyzed; symbolic primitives are perfect; compromise of root/chain/message keys is not modelled directly due to Tamarin limitations; multiple incoming chains, identity/pre-key rollover and group chats (implemented as pairwise sessions) are not modelled. KEM keys are not refreshed on every ratchet, so PQ healing is intermittent.

**Why it matters for novel encryption.** PQ3 is a deployed hybrid PQ ratchet with active-adversary PCS and a fully mechanized proof, setting a verification bar; yet its authentication is classical and signature-based (non-deniable), and groups are pairwise fan-out — clear openings for a PQ-authenticated, group-native design.

## Citations

1. [1] Apple Security Engineering and Architecture (SEAR). Advancing iMessage security: iMessage Contact Key Verification - Apple Security Research.
2. [2] Karthikeyan Bhargavan, Abhishek Bichhawat, Quoc Huy Do, Pedram Hosseyni, Ralf Küsters, Guido Schmitz, and Tim Würtele. DY*: A Modular Symbolic Verification Framework for Executable Cryptographic Protocol Code. pages 523–542, 2021.
3. [3] Simon Meier, Benedikt Schmidt, Cas Cremers, and David A. Basin. The TAMARIN prover for the symbolic analysis of security protocols. In Computer Aided Verification - 25th International Conference, CAV 2013, Saint Petersburg, Russia, July 13-19, 2013. Proceedings, volume 8044 of Lecture Notes in Computer Science, pages 696–701. Springer, 2013.
4. [4] Trevor Perrin and Moxie Marlinspike. The double ratchet algorithm. Revision 1, 2016-11-20.
5. [5] Benedikt Schmidt, Simon Meier, Cas Cremers, and David A. Basin. Automated analysis of Diffie-Hellman protocols and advanced security properties. In 25th IEEE Computer Security Foundations Symposium, CSF 2012, Cambridge, MA, USA, June 25-27, 2012, pages 78–94. IEEE Computer Society, 2012.
