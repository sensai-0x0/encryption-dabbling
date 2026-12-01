---
title: "RFC 9420: The Messaging Layer Security (MLS) Protocol"
authors: ["R. Barnes", "B. Beurdouche", "R. Robert", "J. Millican", "E. Omara", "K. Cohn-Gordon"]
year: 2023
source_file: "raw/rfc9420-mls.pdf"
source_url: "https://www.rfc-editor.org/rfc/rfc9420.pdf"
type: "specification"
tags: ["protocols", "standards"]
processed_date: "2026-12-01"
---


## Abstract

Messaging applications are increasingly making use of end-to-end security mechanisms to ensure that messages are only accessible to the communicating endpoints, and not to any servers involved in delivering messages. Establishing keys to provide such protections is challenging for group chat settings, in which more than two clients need to agree on a key but may not be online at the same time. In this document, we specify a key establishment protocol that provides efficient asynchronous group key establishment with forward secrecy (FS) and post-compromise security (PCS) for groups in size ranging from two to thousands.

## Summary

**Purpose.** RFC 9420 (Standards Track, July 2023) specifies MLS. MLS is a *continuous group authenticated key exchange*: group AKE because more than two parties take part, continuous because membership changes over time. It targets efficient asynchronous key establishment with FS and PCS for groups of two to thousands. It assumes a trusted Authentication Service (AS) and a largely untrusted Delivery Service (DS), which "is only expected to reliably deliver messages."

**Construction.**
- **Groups and epochs.** A group's history is a linear sequence of epochs. In each epoch the current members share an epoch secret, known only to them, from which all other secrets are derived. The creator makes the first epoch unilaterally.
- **Messages.**
  - *KeyPackage* (published via the DS) advertises a client's capabilities and keys so others can add it.
  - *Proposals* (Add, Update, Remove, PreSharedKey, ReInit, ExternalInit, GroupContextExtensions, external proposals) suggest changes.
  - A *Commit* applies a list of proposals and starts a new epoch.
  - A *Welcome* bootstraps newly added members.

  Framing uses *PublicMessage* (sender-authenticated, unencrypted Proposals and Commits) or *PrivateMessage* (encrypted and authenticated handshake or application data).
- **Three state components.**
  1. A *ratchet tree* (TreeKEM) represents membership and lets a member encrypt to all others with a number of ciphertexts logarithmic in group size. A Commit's UpdatePath encrypts a chain of path secrets to the subtrees.
  2. A *key schedule* chains init_secret → joiner_secret → epoch_secret, mixing in the commit_secret from the tree and any PSKs. From the epoch secret it derives, among others, sender_data_secret, encryption_secret, an exporter secret (so other protocols can use MLS as a generic group AKE), a resumption secret (to prove membership for subgroups or successor groups) and an epoch authenticator.
  3. A *secret tree* seeded by encryption_secret yields per-sender message keys and nonces. Sender data is protected with keys derived from sender_data_secret and a ciphertext sample.
- **Cipher suites.** The registered suites are all classical: DHKEM over X25519, X448, P-256, P-384 or P-521, with AES-GCM or ChaCha20-Poly1305 and Ed25519/Ed448/ECDSA signatures. For example, MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519. New suites are added through IANA registration.

**Security properties claimed.**
- *PCS between epochs:* members refresh their leaf keys. An Update proposal achieves nothing until it is committed; a member can get immediate PCS by sending its own Commit with a populated path. PCS takes effect when members *process* the Commit, not when it is created.
- *FS between epochs:* delete old ratchet-tree private keys.
- *FS within an epoch:* delete message keys after use.
- Confidentiality and integrity hold even if the DS is compromised. Sender data is confidential.

**Known limitations / caveats (as stated).**
- Group secrets are shared, so FS is at risk while *any* member keeps old keys. Members offline for long periods are a particular risk, and applications SHOULD evict members who have not changed their key within some period.
- Adding someone via an old, compromised KeyPackage reintroduces compromised keys.
- A malicious insider can *fragment* the group with an invalid UpdatePath. Only some members can detect it, members may be locked out, and applications SHOULD provide error reporting and reinitialization.
- Group metadata (group ID, epoch, message frequency, extensions, membership) has limited confidentiality from the DS. AS compromise undermines authentication.

**Why it matters for novel encryption.** MLS is the standardized base that a new group-encryption design must improve on. The gaps it states itself are clear targets:
- no post-quantum cipher suite in the base RFC;
- PCS that depends on members actively committing;
- FS bounded by the slowest member;
- insider fragmentation;
- metadata exposure to the DS.

Its exporter and resumption secrets also make it a natural host layer for experimental primitives, for example deriving PQ or witness-encrypted keys from the epoch secret.

## Citations

1. [RFC2104] Krawczyk, H., Bellare, M., and R. Canetti, "HMAC: Keyed-Hashing for Message Authentication", RFC 2104, DOI 10.17487/RFC2104, February 1997, <https:// www.rfc-editor.org/info/rfc2104>.
2. [RFC2119] Bradner, S., "Key words for use in RFCs to Indicate Requirement Levels", BCP 14, RFC 2119, DOI 10.17487/RFC2119, March 1997, <https://www.rfc-editor.org/info/ rfc2119>.
3. [RFC8126] Cotton, M., Leiba, B., and T. Narten, "Guidelines for Writing an IANA Considerations Section in RFCs", BCP 26, RFC 8126, DOI 10.17487/RFC8126, June 2017, <https://www.rfc-editor.org/info/rfc8126>.
4. [RFC8174] Leiba, B., "Ambiguity of Uppercase vs Lowercase in RFC 2119 Key Words", BCP 14, RFC 8174, DOI 10.17487/RFC8174, May 2017, <https://www.rfc-editor.org/info/ rfc8174>.
5. [RFC8446] Rescorla, E., "The Transport Layer Security (TLS) Protocol Version 1.3", RFC 8446, DOI 10.17487/RFC8446, August 2018, <https://www.rfc-editor.org/info/rfc8446>.
6. [RFC9180] Barnes, R., Bhargavan, K., Lipp, B., and C. Wood, "Hybrid Public Key Encryption", RFC 9180, DOI 10.17487/RFC9180, February 2022, <https://www.rfc-editor.org/ info/rfc9180>.
7. [ART] Cohn-Gordon, K., Cremers, C., Garratt, L., Millican, J., and K. Milner, "On Ends-toEnds Encryption: Asynchronous Group Messaging with Strong Security Guarantees", Version 2.3, DOI 10.1145/3243734.3243747, March 2020, <https:// eprint.iacr.org/2017/666.pdf>.
8. [CFRG-AEAD-LIMITS] Günther, F., Thomson, M., and C. A. Wood, "Usage Limits on AEAD Algorithms", Work in Progress, Internet-Draft, draft-irtf-cfrg-aead-limits-07, 31 May 2023, <https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-aead-limits-07>.
9. [CLINIC] Miller, B., Huang, L., Joseph, A., and J. Tygar, "I Know Why You Went to the Clinic: Risks and Realization of HTTPS Traffic Analysis", Privacy Enhancing Technologies, pp. 143-163, DOI 10.1007/978-3-319-08506-7_8, 2014, <https:// doi.org/10.1007/978-3-319-08506-7_8>.
10. [CONIKS] Melara, M. S., Blankstein, A., Bonneau, J., Felten, E. W., and M. J. Freedman, "CONIKS: Bringing Key Transparency to End Users", Proceedings of the 24th USENIX Security Symposium, ISBN 978-1-939133-11-3, August 2015, <https:// www.usenix.org/system/files/conference/usenixsecurity15/sec15-papermelara.pdf>.
11. [DoubleRatchet] Cohn-Gordon, K., Cremers, C., Dowling, B., Garratt, L., and D. Stebila, "A Formal Security Analysis of the Signal Messaging Protocol", 2017 IEEE European Symposium on Security and Privacy (EuroS&P), DOI 10.1109/eurosp.2017.27, April 2017, <https://doi.org/10.1109/eurosp.2017.27>.
12. [HCJ16] Husák, M., Čermák, M., Jirsík, T., and P. Čeleda, "HTTPS traffic analysis and client identification using passive SSL/TLS fingerprinting", EURASIP Journal on Information Security, Vol. 2016, Issue 1, DOI 10.1186/s13635-016-0030-7, February 2016, <https://doi.org/10.1186/s13635-016-0030-7>.
13. [KT] "Key Transparency Design Doc", commit fb0f87f, June 2020, <https://github.com/ google/keytransparency/blob/master/docs/design.md>.
14. [MLS-ARCH] Beurdouche, B., Rescorla, E., Omara, E., Inguva, S., and A. Duric, "The Messaging Layer Security (MLS) Architecture", Work in Progress, Internet-Draft, draft-ietfmls-architecture-10, 16 December 2022, <https://datatracker.ietf.org/doc/html/ draft-ietf-mls-architecture-10>.
15. [NAN] Bellare, M., Ng, R., and B. Tackmann, "Nonces Are Noticed: AEAD Revisited", Advances in Cryptology - CRYPTO 2019, pp. 235-265, DOI 10.1007/978-3-030-26948-7_9, August 2019, <https://doi.org/ 10.1007/978-3-030-26948-7_9>.
16. [RFC5116] McGrew, D., "An Interface and Algorithms for Authenticated Encryption", RFC 5116, DOI 10.17487/RFC5116, January 2008, <https://www.rfc-editor.org/info/ rfc5116>.
17. [RFC5905] Mills, D., Martin, J., Ed., Burbank, J., and W. Kasch, "Network Time Protocol Version 4: Protocol and Algorithms Specification", RFC 5905, DOI 10.17487/ RFC5905, June 2010, <https://www.rfc-editor.org/info/rfc5905>.
18. [RFC6125] Saint-Andre, P. and J. Hodges, "Representation and Verification of Domain-Based Application Service Identity within Internet Public Key Infrastructure Using X. 509 (PKIX) Certificates in the Context of Transport Layer Security (TLS)", RFC 6125, DOI 10.17487/RFC6125, March 2011, <https://www.rfc-editor.org/info/ rfc6125>.
19. [RFC7696] Housley, R., "Guidelines for Cryptographic Algorithm Agility and Selecting Mandatory-to-Implement Algorithms", BCP 201, RFC 7696, DOI 10.17487/ RFC7696, November 2015, <https://www.rfc-editor.org/info/rfc7696>.
20. [RFC8032] Josefsson, S. and I. Liusvaara, "Edwards-Curve Digital Signature Algorithm (EdDSA)", RFC 8032, DOI 10.17487/RFC8032, January 2017, <https://www.rfceditor.org/info/rfc8032>.
21. [RFC8701] Benjamin, D., "Applying Generate Random Extensions And Sustain Extensibility (GREASE) to TLS Extensibility", RFC 8701, DOI 10.17487/RFC8701, January 2020, <https://www.rfc-editor.org/info/rfc8701>.
22. [RFC9000] Iyengar, J., Ed. and M. Thomson, Ed., "QUIC: A UDP-Based Multiplexed and Secure Transport", RFC 9000, DOI 10.17487/RFC9000, May 2021, <https:// www.rfc-editor.org/info/rfc9000>.
23. [RFC9001] Thomson, M., Ed. and S. Turner, Ed., "Using TLS to Secure QUIC", RFC 9001, DOI 10.17487/RFC9001, May 2021, <https://www.rfc-editor.org/info/rfc9001>.
24. [RFC9113] Thomson, M., Ed. and C. Benfield, Ed., "HTTP/2", RFC 9113, DOI 10.17487/ RFC9113, June 2022, <https://www.rfc-editor.org/info/rfc9113>.
25. [SHS] National Institute of Standards and Technology (NIST), "Secure Hash Standard (SHS)", FIPS PUB 180-4, DOI 10.6028/NIST.FIPS.180-4, August 2015, <https:// doi.org/10.6028/NIST.FIPS.180-4>.
26. [Signal] Perrin(ed), T. and M. Marlinspike, "The Double Ratchet Algorithm", Revision 1, November 2016, <https://www.signal.org/docs/specifications/doubleratchet/>.

(auto-cleaned: removed 20 page-header/figure fragments; an entry split across a page break may be incomplete — verify against the PDF)
