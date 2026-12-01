---
title: "RFC 9750: The Messaging Layer Security (MLS) Architecture"
authors: ["B. Beurdouche", "E. Rescorla", "E. Omara", "S. Inguva", "A. Duric"]
year: 2025
source_file: "raw/rfc9750-mls-architecture.pdf"
source_url: "https://www.rfc-editor.org/rfc/rfc9750.pdf"
type: "specification"
tags: ["protocols", "standards"]
processed_date: "2026-12-01"
---


## Abstract

The Messaging Layer Security (MLS) protocol (RFC 9420) provides a group key agreement protocol for messaging applications. MLS is designed to protect against eavesdropping, tampering, and message forgery, and to provide forward secrecy (FS) and post-compromise security (PCS).

This document describes the architecture for using MLS in a general secure group messaging infrastructure and defines the security goals for MLS. It provides guidance on building a group messaging system and discusses security and privacy trade-offs offered by multiple security mechanisms that are part of the MLS protocol (e.g., frequency of public encryption key rotation). The document also provides guidance for parts of the infrastructure that are not standardized by MLS and are instead left to the application.

While the recommendations of this document are not mandatory to follow in order to interoperate at the protocol level, they affect the overall security guarantees that are achieved by a messaging application. This is especially true in the case of active adversaries that are able to compromise clients, the Delivery Service (DS), or the Authentication Service (AS).

## Summary

**Purpose.** RFC 9750 (Informational, April 2025) is the companion to RFC 9420. It defines MLS's security goals and describes how to build a complete group-messaging system around the protocol. In particular it covers the parts MLS leaves to the application: the Authentication Service (AS), the Delivery Service (DS), multi-device support, federation, access control and recovery. Its recommendations are not needed for interoperability, but they "affect the overall security guarantees," especially against active adversaries who compromise clients, the DS or the AS.

**Construction (architecture).**
- **Lifecycle.** The document walks through account creation, publishing initial keying material (KeyPackages), adding members via Commit and Welcome, other group operations, and the distinction between users, clients and groups. Each device is a separate MLS client.
- **Delivery Service: two consistency models.**
  - A *strongly consistent* DS imposes a linear order and breaks ties between concurrent Commits. For example, an "ordering server" broadcasts every message in one order, so clients apply the first valid Commit for an epoch.
  - An *eventually consistent* DS, such as pairwise fan-out or peer-to-peer broadcast, leaves reconciliation to clients. They either pause briefly and apply a deterministic tie-break, or accept a Commit immediately and keep the previous state briefly so they can revert. Copies of forked state "must be deleted within a reasonable amount of time" to keep forward secrecy.
- **Functional requirements** cover parallel groups, asynchronous use, access control, handling authentication failures, recovery after state loss, extensibility, federation and compatibility with future MLS versions.

**Security properties claimed.**
- Message secrecy and authentication.
- FS and PCS, with explicit trade-offs around how often public encryption keys are rotated.
- Strong in-group authentication: no member can impersonate another. Non-repudiation-style abuse reporting can be supported.

**Known limitations / caveats (as stated).**
- **No deniability claim:** "MLS does not make any claims with regard to deniability."
- **Device linkability:** since each device is a separate client, group members can tell which of a user's devices sent each message.
- **No replay protection against insiders within an epoch.**
  - Any member can replay another member's PrivateMessage in the same epoch, and anyone can replay a PublicMessage.
  - An attacker holding an endpoint's ratchet secrets can re-encrypt signed content under a newer generation and make it appear fresh, because "the message signature does not cover the generation field."
  - Applications must add their own counters or unique identifiers.
- **Endpoint compromise:** full state compromise and stored plaintext bypass MLS entirely. Group secrets change too often to sit in HSMs or enclaves.
- **Service compromise:** DS or AS compromise and metadata exposure are discussed. The document recommends encrypting server-held metadata at rest with client-held keys.

**Why it matters for novel encryption.** RFC 9750 lists, in the standard's own words, what MLS does not do: deniability, insider replay protection, device unlinkability, consistency under an eventually consistent DS, and metadata privacy from the DS. Those are concrete, standards-recognized targets for a new group-encryption scheme. Its list of formal analyses of MLS drafts and components (TreeKEM, key schedule, group-state agreement, cross-group healing) also maps out which parts already have security proofs.

## Citations

1. McGrew, D., "An Interface and Algorithms for Authenticated Encryption", RFC 5116, DOI 10.17487/RFC5116, January 2008, <https://www.rfc-editor.org/info/ rfc5116>.
2. [RFC9420] Barnes, R., Beurdouche, B., Robert, R., Millican, J., Omara, E., and K. CohnGordon, "The Messaging Layer Security (MLS) Protocol", RFC 9420, DOI 10.17487/ RFC9420, July 2023, <https://www.rfc-editor.org/info/rfc9420>.
3. [ACCKKMPPWY19] Alwen, J., Capretto, M., Cueto, M., Kamath, C., Klein, K., Markov, I., PascualPerez, G., Pietrzak, K., Walter, M., and M. Yeo, "Keep the Dirt: Tainted TreeKEM, Adaptively and Actively Secure Continuous Group Key Agreement", Cryptology ePrint Archive, 2019, <https://eprint.iacr.org/2019/1489>.
4. [ACDT19] Alwen, J., Coretti, S., Dodis, Y., and Y. Tselekounis, "Security Analysis and Improvements for the IETF MLS Standard for Group Messaging", Cryptology ePrint Archive, 2019, <https://eprint.iacr.org/2019/1189.pdf>.
5. [ACDT21] Alwen, J., Coretti, S., Dodis, Y., and Y. Tselekounis, "Modular Design of Secure Group Messaging Protocols and the Security of MLS", Cryptology ePrint Archive, 2021, <https://eprint.iacr.org/2021/1083.pdf>.
6. [ACJM20] Alwen, J., Coretti, S., Jost, D., and M. Mularczyk, "Continuous Group Key Agreement with Active Security", Cryptology ePrint Archive, 2020, <https:// eprint.iacr.org/2020/752.pdf>.
7. [AHKM21] Alwen, J., Hartmann, D., Kiltz, E., and M. Mularczyk, "Server-Aided Continuous Group Key Agreement", Cryptology ePrint Archive, 2021, <https://eprint.iacr.org/ 2021/1456.pdf>.
8. [AJM20] Alwen, J., Jost, D., and M. Mularczyk, "On The Insider Security of MLS", Cryptology ePrint Archive, 2020, <https://eprint.iacr.org/2020/1327.pdf>.
9. [BBN19] Bhargavan, K., Beurdouche, B., and P. Naldurg, "Formal Models and Verified Protocols for Group Messaging: Attacks and Proofs for IETF MLS", HAL ID hal-02425229, 2019, <https://inria.hal.science/hal-02425229/document>.
10. [BBR18] Bhargavan, K., Barnes, R., and E. Rescorla, "TreeKEM: Asynchronous Decentralized Key Management for Large Dynamic Groups - A protocol proposal for Messaging Layer Security (MLS)", HAL ID hal-02425247, 2018, <https://hal.inria.fr/hal-02425247/file/treekem+%281%29.pdf>.
11. [BCK21] Brzuska, C., Cornelissen, E., and K. Kohbrok, "Security Analysis of the MLS Key Distribution", Cryptology ePrint Archive, 2021, <https://eprint.iacr.org/ 2021/137.pdf>.
12. [CAPBR] Brewer, E. A., "Towards robust distributed systems (abstract)", Proceedings of the nineteenth annual ACM symposium on Principles of distributed computing, p. 7, DOI 10.1145/343477.343502, July 2000, <https://dl.acm.org/doi/ 10.1145/343477.343502>.
13. [CGWZ25] Cremers, C., Günsay, E., Wesselkamp, V., and M. Zhao, "ETK: External-Operations TreeKEM and the Security of MLS in RFC 9420", 2025, <https://eprint.iacr.org/ 2025/229.pdf>.
14. [CHK21] Cremers, C., Hale, B., and K. Kohbrok, "The Complexities of Healing in Secure Group Messaging: Why Cross-Group Effects Matter", Proceedings of the 30th USENIX Security Symposium, August 2021, <https://www.usenix.org/system/files/ sec21-cremers.pdf>.
15. [EXTENSIONS] Robert, R., "The Messaging Layer Security (MLS) Extensions", Work in Progress, Internet-Draft, draft-ietf-mls-extensions-06, 19 February 2025, <https:// datatracker.ietf.org/doc/html/draft-ietf-mls-extensions-06>.
16. [FEDERATION] Omara, E. and R. Robert, "The Messaging Layer Security (MLS) Federation", Work in Progress, Internet-Draft, draft-ietf-mls-federation-03, 9 September 2023, <https://datatracker.ietf.org/doc/html/draft-ietf-mls-federation-03>.
17. [KT] McMillion, B., "Key Transparency Architecture", Work in Progress, InternetDraft, draft-ietf-keytrans-architecture-03, 25 February 2025, <https:// datatracker.ietf.org/doc/html/draft-ietf-keytrans-architecture-03>.
18. [Loopix] Piotrowska, A. M., Hayes, J., Elahi, T., Meiser, S., and G. Danezis, "The Loopix Anonymity System", Proceedings of the 26th USENIX Security Symposium, August 2017.
19. [MASQUE-PROXY] Schinazi, D., "The MASQUE Proxy", Work in Progress, Internet-Draft, draftschinazi-masque-proxy-05, 18 February 2025, <https://datatracker.ietf.org/doc/ html/draft-schinazi-masque-proxy-05>.
20. [RFC3552] Rescorla, E. and B. Korver, "Guidelines for Writing RFC Text on Security Considerations", BCP 72, RFC 3552, DOI 10.17487/RFC3552, July 2003, <https:// www.rfc-editor.org/info/rfc3552>.
21. [RFC5280] Cooper, D., Santesson, S., Farrell, S., Boeyen, S., Housley, R., and W. Polk, "Internet X.509 Public Key Infrastructure Certificate and Certificate Revocation List (CRL) Profile", RFC 5280, DOI 10.17487/RFC5280, May 2008, <https://www.rfceditor.org/info/rfc5280>.
22. [RFC6120] Saint-Andre, P., "Extensible Messaging and Presence Protocol (XMPP): Core", RFC 6120, DOI 10.17487/RFC6120, March 2011, <https://www.rfc-editor.org/info/ rfc6120>.
23. [RFC8446] Rescorla, E., "The Transport Layer Security (TLS) Protocol Version 1.3", RFC 8446, DOI 10.17487/RFC8446, August 2018, <https://www.rfc-editor.org/info/rfc8446>.
24. [RFC9000] Iyengar, J., Ed. and M. Thomson, Ed., "QUIC: A UDP-Based Multiplexed and Secure Transport", RFC 9000, DOI 10.17487/RFC9000, May 2021, <https:// www.rfc-editor.org/info/rfc9000>.
25. [Tor] "The Tor Project", <https://torproject.org/>.
26. [WPB25] Wallez, T., Protzenko, J., and K. Bhargavan, "TreeKEM: A Modular MachineChecked Symbolic Security Analysis of Group Key Agreement in Messaging Layer Security", 2025, <https://eprint.iacr.org/2025/410.pdf>.
27. [WPBB22] Wallez, T., Protzenko, J., Beurdouche, B., and K. Bhargavan, "TreeSync: Authenticated Group Management for Messaging Layer Security", Cryptology ePrint Archive, 2022, <https://eprint.iacr.org/2022/1732.pdf>.
28. Contributors Richard Barnes Cisco Email: rlb@ipv.sx Katriel Cohn-Gordon Meta Platforms Email: me@katriel.co.uk Cas Cremers CISPA Helmholtz Center for Information Security Email: cremers@cispa.de Britta Hale Naval Postgraduate School Email: britta.hale@nps.edu Albert Kwon Badge Inc. Email: kwonalbert@badgeinc.com Konrad Kohbrok Phoenix R&D Email: konrad.kohbrok@datashrine.de Rohan Mahy Wire Email: rohan.mahy@wire.com Brendan McMillion Email: brendanmcmillion@gmail.com
29. Thyla van der Merwe Email: tjvdmerwe@gmail.com Jon Millican Meta Platforms Email: jmillican@meta.com Raphael Robert Phoenix R&D Email: ietf@raphaelrobert.com
30. Authors' Addresses Benjamin Beurdouche Inria & Mozilla Email: ietf@beurdouche.com Eric Rescorla Email: ekr@rtfm.com Emad Omara Email: emad.omara@gmail.com Srinivas Inguva Email: singuva@yahoo.com Alan Duric Email: alan@duric.net

(auto-cleaned: removed 29 page-header/figure fragments; an entry split across a page break may be incomplete — verify against the PDF)
