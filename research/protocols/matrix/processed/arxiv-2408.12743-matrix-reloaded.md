---
title: "The Matrix Reloaded: A Mechanized Formal Analysis of the Matrix Cryptographic Suite"
authors: ["Jacob Ginesin", "Cristina Nita-Rotaru"]
year: 2024
source_file: "raw/arxiv-2408.12743-matrix-reloaded.pdf"
source_url: "https://export.arxiv.org/pdf/2408.12743"
type: "specification"
tags: ["protocols", "matrix"]
processed_date: "2026-12-01"
---

## Abstract

Secure instant group messaging applications such as WhatsApp, Facebook Messenger, Matrix, and the Signal Application have become ubiquitous in today’s internet, cumulatively serving billions of users. Unlike WhatsApp, for example, Matrix can be deployed in a federated manner, allowing users to choose which server manages their chats. To account for this difference in architecture, Matrix employs two novel cryptographic protocols: Olm, which secures pairwise communications, and Megolm, which relies on Olm and secures group communications. Olm and Megolm are similar to and share security goals with Signal and Sender Keys, which are widely deployed in practice to secure group communications. While Olm, Megolm, and Sender Keys have been manually analyzed in the computational model, no symbolic analysis nor mechanized proofs of correctness exist. Using mechanized proofs and computer-aided analysis is important for cryptographic protocols, as hand-written proofs and analysis are error-prone and often carry subtle mistakes.

Using ProVerif, we construct formal models of Olm and Megolm, as well as their composition. We prove various properties of interest about Olm and Megolm, including authentication, confidentiality, forward secrecy, and post-compromise security. We also mechanize known limitations, previously discovered attacks, and trivial attacker wins from the specifications and previous literature. Finally, we model Sender Keys and the composition of Signal with Sender Keys in order to draw a comparison with Olm, Megolm, and their composition. Our mechanized analysis indicates subtle yet critical differences in forward secrecy between Olm and Signal, which in turn affects the post-compromise security of Megolm and Sender Keys respectively. From our analysis we conclude the composition of Olm and Megolm has comparable security to the composition of Signal and Sender Keys if Olm pre-keys are signed, and provably worse post-compromise security if Olm pre-keys are not signed.

## Summary

**Purpose.** Provide the first symbolic, mechanized (ProVerif, Dolev-Yao) analysis of Matrix's Olm and Megolm and their composition, and compare it with Signal + Sender Keys (arXiv:2408.12743v2, 7 Dec 2024; Northeastern University).

**Construction (as modelled).** *Olm* is a double ratchet like Signal but initiated with Triple Diffie-Hellman rather than X3DH: Alice computes DH(I_A, OTK_B), DH(OTK_A, I_B), DH(OTK_A, OTK_B) from a bundle containing only Bob's identity key and a one-time key; the Olm spec leaves pre-key signing optional (citing a deniability/forward-secrecy trade-off), whereas the Matrix specification requires signed pre-keys. *Megolm/Sender Keys*: each peer creates a session (sender signing key pair, ratchet key, index), distributes it over the pairwise channel (Olm, resp. Signal), and encrypts each message with keys from HKDF(ratchet) then signs it; Megolm's ratchet can advance arbitrarily with ≤ 1020 hashes. Models abstract primitives as perfect, treat messages as symbolic terms, omit Megolm reseeding, assume finitely many peers and perfect message ordering.

**Security properties claimed.** ProVerif automatically proves Olm message confidentiality and authentication, Olm session-key confidentiality, Olm forward secrecy (if pre-keys are signed), Olm post-compromise security, Megolm message confidentiality and authentication, and Megolm forward secrecy. Pre-key signing preserves PCS under Olm identity-key compromise; Signal identity-key compromise does not compromise a dependent Sender Keys session; the Balbás et al. Sender Keys extension retains authenticity and confidentiality.

**Known limitations / caveats (mechanized attacks).** (1) Compromising a Megolm session compromises all messages sent with it after that point. (2) Without out-of-band identity verification, Olm suffers an unknown key-share attack, which (3) propagates to Megolm session data. (4) With unsigned pre-keys, an attacker who substitutes Bob's pre-key and later learns Bob's identity key decrypts messages before the first ratchet advance (the session then heals). (5) Consequently, with unsigned pre-keys, Olm identity-key compromise compromises the first Megolm session sent to that peer — and, because one Olm identity key is shared across all peers and lives as long as the device, any peer (including newly joining members) initiating with the compromised peer. (6) After sender-key compromise, an attacker can inject Megolm/Sender Keys messages corresponding to earlier key material. Megolm's PCS is thus "explicitly weaker than in Sender Keys". The overarching Matrix protocol is unaffected because it mandates signed pre-keys. The paper notes Matrix intends to migrate to MLS for better PCS and performance.

**Why it matters for novel encryption.** It demonstrates how optional handshake features (pre-key signing) silently change PCS of everything layered above, and how sender-key group schemes inherit every pairwise weakness — supporting designs where group key agreement provides its own healing and binding rather than relying on a pairwise channel.

## Citations

1. [1] [Online]. Available: https://matrix.org/blog/2023/07/a-giant-leap-with-mls/
2. [2] “Matrix Specification — spec.matrix.org,” https://spec.matrix.org/, [Accessed 22-04-2024].
3. [3] “The X3DH key agreement protocol,” accessible at: https://signal.org/docs/specifications/x3dh/.
4. [4] “CVE-2021-34813,” https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2021-34813, 2021, accessed: 2024-07-08. [Online]. Available: https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2021-34813
5. [5] “CVE-2021-40824,” https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2021-40824, 2021, accessed: 2024-07-08. [Online]. Available: https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2021-40824
6. [6] “CVE-2022-39248,” https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2022-39248, 2022, accessed: 2024-07-08. [Online]. Available: https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2022-39248
7. [7] “CVE-2022-39251,” https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2022-39251, 2022, accessed: 2024-07-08. [Online]. Available: https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2022-39251
8. [8] “Are we mls yet?” 2024, accessed: 2024-07-27. [Online]. Available: https://arewemlsyet.com/
9. [9] “Computational complexity theory discus- sion,” Online; accessed 7-July-2024, 2024, https://leanprover.zulipchat.com/#narrow/stream/113488-general/topic/Computational.20Complexity.20Theory/near/264319554.
10. [10] M. R. Albrecht, S. Celi, B. Dowling, and D. Jones, “Practically- exploitable cryptographic vulnerabilities in matrix,” in 2023 IEEE Symposium on Security and Privacy (SP). San Francisco, CA, USA: IEEE, May 2023, p. 164–181. [Online]. Available: https://ieeexplore.ieee.org/document/10351027/
11. [11] M. R. Albrecht, B. Dowling, and D. Jones, “Device-oriented group messaging: A formal cryptographic analysis of matrix’ core.”
12. [12] J. Alwen, S. Coretti, and Y. Dodis, The Double Ratchet: Security Notions, Proofs, and Modularization for the Signal Protocol, ser. Lecture Notes in Computer Science. Cham: Springer International Publishing, 2019, vol. 11476, p. 129–158. [Online]. Available: https://link.springer.com/10.1007/978-3-030-17653-2 5
13. [13] ——, The Double Ratchet: Security Notions, Proofs, and Modularization for the Signal Protocol, ser. Lecture Notes in Computer Science. Cham: Springer International Pub- lishing, 2019, vol. 11476, p. 129–158. [Online]. Available: https://link.springer.com/10.1007/978-3-030-17653-2 5
14. [14] Y. Amir, Y. Kim, and C. Nita-Rotaru, “On the performance of group key agreement protocols,” ACM Transactions on Information and System Security, vol. 7, no. 3.
15. [15] Apple Engineering, “imessage with pq3: The new state of the art in quantum-secure messaging at scale,” Feb. 2024, accessed: 2024-07-05. [Online]. Available: https://security.apple.com/blog/imessage-pq3/
16. [16] L. Authority, “vodozemac - security audit report,” https://matrix.org/media/Least%20Authority%20-%20Matrix%20vodozemac%20Final%20Audit%20Report.pdf, [Accessed 22-04-2024].
17. [17] D. Balbás, D. Collins, and P. Gajland, WhatsUpp with Sender Keys? Analysis, Improvements and Security Proofs, ser. Lecture Notes in Computer Science. Singapore: Springer Nature Singapore, 2023, vol. 14442, p. 307–341. [Online]. Available: https://link.springer.com/10.1007/978-981-99-8733-7 10
18. [18] M. Barbosa, G. Barthe, K. Bhargavan, B. Blanchet, C. Cremers, K. Liao, and B. Parno, “Sok: Computer-aided cryptography,” in 2021 IEEE Symposium on Security and Privacy (SP), May 2021, p. 777–795. [Online]. Available: https://ieeexplore.ieee.org/document/9519449/?arnumber=9519449
19. [19] R. Barnes, B. Beurdouche, R. Robert, J. Millican, E. Omara, and K. Cohn-Gordon, “The Messaging Layer Security (MLS) Protocol,” RFC 9420, Jul. 2023. [Online]. Available: https://www.rfc-editor.org/info/rfc9420
20. [20] D. Basin, C. Cremers, J. Dreier, and R. Sasse, “Tamarin: Verification of large-scale, real-world, cryptographic protocols,” IEEE Security and Privacy, vol. 20, no. 3, p. 24–32, May 2022.
21. [21] D. Basin, F. Linker, and R. Sasse, “A formal analysis of the imessage pq3 messaging protocol.”
22. [22] D. Basin, R. Sasse, and J. Toro-Pozo, “The emv standard: Break, fix, verify,” no. arXiv:2006.08249, Feb. 2021, arXiv:2006.08249 [cs]. [Online]. Available: http://arxiv.org/abs/2006.08249
23. [23] J. Bayer, C. Benzmüller, K. Buzzard, M. David, L. Lamport, Y. Matiya- sevich, L. Paulson, D. Schleicher, B. Stock, and E. Zelmanov, “Math- ematical proof between generations,” Notices of the American Mathe- matical Society, vol. 71, no. 01, p. 1, Jan. 2024, arXiv:2207.04779 [cs, math].
24. [24] Y. Bertot and P. Castéran, Interactive Theorem Proving and Program Development: Coq’Art: The Calculus of Inductive Constructions. Berlin, Heidelberg: Springer, 2004. [Online]. Available: https://link.springer.com/book/10.1007/978-3-662-07964-5
25. [25] B. Beurdouche, “Formal verification for high assurance security soft- ware in fstar.”
26. [26] K. Bhargavan, B. Beurdouche, and P. Naldurg, “Formal models and verified protocols for group messaging: Attacks and proofs for ietf mls.”
27. [27] K. Bhargavan, A. Bichhawat, Q. H. Do, P. Hosseyni, R. Küsters, 9251,G. Schmitz, and T. Würtele, “Dy*: A modular symbolic verification framework for executable cryptographic protocol code.”
28. [28] K. Bhargavan, B. Blanchet, and N. Kobeissi, “Verified models and reference implementations for the tls 1.3 standard candidate,” in 2017 IEEE Symposium on Security and Privacy (SP). San Jose, CA, USA: IEEE, May 2017, p. 483–502. [Online]. Available: http://ieeexplore.ieee.org/document/7958594/ ational.20Complexity.20Theory/near/264319554.
29. [29] K. Bhargavan, C. Fournet, and A. D. Gordon, “Modular verification of security protocol code by typing.”
30. [30] K. Bhargavan, C. Fournet, M. Kohlweiss, A. Pironti, P.-Y. Strub, and S. Zanella-Béguelin, Proving the TLS Handshake Secure (As It Is), ser. Lecture Notes in Computer Science. Berlin, Heidelberg: Springer Berlin Heidelberg, 2014, vol. 8617, p. 235–255. [Online]. Available: http://link.springer.com/10.1007/978-3-662-44381-1 14
31. [31] K. Bhargavan, C. Jacomme, F. Kiefer, and R. Schmidt, “Formal verifica- tion of the pqxdh post-quantum key agreement protocol for end-to-end secure messaging.”
32. [32] B. Blanchet, “Security protocol verification: Symbolic and computational models,” in Principles of Security and Trust, ser. Lecture Notes in Computer Science, P. Degano and J. D. Guttman, Eds., vol. 7215. Berlin, Heidelberg: Springer Berlin Heidelberg, 2012, p. 3–29. [Online]. Available: http://link.springer.com/10.1007/978-3-642-28641-4 2
33. [33] B. Blanchet et al., “Modeling and verifying security protocols with the applied pi calculus and proverif,” Foundations and Trends® in Privacy and Security, 2016.
34. [34] B. Blanchet, B. Smyth, V. Cheval, and M. Sylvestre, “Proverif 2.05: Automatic cryptographic protocol verifier, user manual and tutorial.”
35. [35] D. Cade, B. Blanchet, and I. Paris-Rocquencourt, “From computationally-proved protocol specifications to implementations and application to ssh.”
36. [36] J. Callas, A. Johnston, and P. Zimmermann, “ZRTP: Media Path Key Agreement for Unicast Secure RTP,” RFC 6189, Apr. 2011. [Online]. Available: https://www.rfc-editor.org/info/rfc6189
37. [37] H. Chathi, “Mls comparison,” 2022, accessed: 2024-07-27. [Online]. Available: https://gitlab.matrix.org/uhoreg/mls-comparison
38. [38] T. M. F. C.I.C., “Matrix protocol,” https://matrix.org/docs/spec/, 2019, accessed: 2024-07-08. [Online]. Available: https://matrix.org/docs/spec/
39. [39] K. Cohn-Gordon, C. Cremers, B. Dowling, L. Garratt, and D. Stebila, “A formal security analysis of the signal messaging protocol.”
40. [40] K. Cohn-Gordon, C. Cremers, L. Garratt, J. Millican, and K. Milner, “On ends-to-ends encryption: Asynchronous group messaging with strong security guarantees,” in Proceedings of the 2018 ACM SIGSAC Conference on Computer and Communications Security. Toronto Canada: ACM, Oct. 2018, p. 1802–1819. [Online]. Available: https://dl.acm.org/doi/10.1145/3243734.3243747
41. [41] K. Community, “Kde is adding matrix to its im framework,” https://dot.kde.org/2019/02/20/kde-adding-matrix-its-im-framework, 2019, accessed: 2024-07-08. [Online]. Available: https://dot.kde.org/2019/02/20/kde-adding-matrix-its-im-framework
42. [42] C. Cremers, M. Horvat, J. Hoyland, S. Scott, and T. Van Der Merwe, “A comprehensive symbolic analysis of tls 1.3,” in Proceedings of the 2017 ACM SIGSAC Conference on Computer and Communications Security. Dallas Texas USA: ACM, Oct. 2017, p. 1773–1788. [Online]. Available: https://dl.acm.org/doi/10.1145/3133956.3134063
43. [43] C. Cremers, C. Jacomme, and P. Lukert, “Subterm-based proof techniques for improving the automation and scope of security protocol analysis,” in 2023 IEEE 36th Computer Security Foundations Symposium (CSF). Dubrovnik, Croatia: IEEE, Jul. 2023, p. 200–213. [Online]. Available: https://ieeexplore.ieee.org/document/10221880/
44. [44] C. J. F. Cremers, The Scyther Tool: Verification, Falsification, and Analysis of Security Protocols, ser. Lecture Notes in Computer Science. Berlin, Heidelberg: Springer Berlin Heidelberg, 2008, vol. 5123, p. 414–418. [Online]. Available: http://link.springer.com/10.1007/978-3-540-70545-1 38
45. [45] J. A. Donenfeld, “Formal verification of the wireguard protocol.”
46. [46] B. Dowling and K. G. Paterson, “A cryptographic analysis of the wireguard protocol.”
47. [47] M. Duke, “QUIC Version 2,” RFC 9369, May 2023. [Online]. Available: https://www.rfc-editor.org/info/rfc9369
48. [48] N. Durov, “Mtproto mobile protocol,” https://core.telegram.org/mtproto, 2013, accessed: 2024-07-08. [Online]. Available: https://core.telegram.org/mtproto
49. [49] Element, “Tchap case study,” https://element.io/case-studies/tchap, 2023, accessed: 2024-07-08. [Online]. Available: https://element.io/case-studies/tchap
50. [50] Facebook Engineering, “Messenger end-to-end encryption overview,” December 2023, accessed: 2024-07-03. [Online]. Available: https://engineering.fb.com/wp-content/uploads/2023/12/MessengerEnd-to-EndEncryptionOverview 12-6-2023.pdf
51. [51] T. M. Federation, “docs/megolm.md · master · matrix-org / Olm · GitLab — gitlab.matrix.org,” https://gitlab.matrix.org/matrix-org/olm/-/blob/master/docs/megolm.md, [Accessed 22-04-2024].
52. [52] ——, “Olm: A cryptographic ratchet,” https://gitlab.matrix.org/matrix-org/olm, [Accessed 22-04-2024].
53. [53] D. Firsov and D. Unruh, “Zero-knowledge in easycrypt,” in 2023 IEEE 36th Computer Security Foundations Symposium (CSF). Dubrovnik, Croatia: IEEE, Jul. 2023, p. 1–16. [Online]. Available: https://ieeexplore.ieee.org/document/10221929/
54. [54] M. Foundation, “libolm,” https://gitlab.matrix.org/matrix-org/olm, 2024, accessed: 2024-09-23.
55. [55] ——, “vodozemac,” https://gitlab.matrix.org/matrix-org/vodozemac, 2024, accessed: 2024-09-23.
56. [56] T. M. Foundation, “Germany’s na- tional healthcare system adopts matrix,” https://matrix.org/blog/2021/07/21/germany-s-national-healthcare-system-adopts-matrix/, 2021, accessed: 2024-07-08. [Online]. Available: https://matrix.org/blog/2021/07/21/germany-s-national-healthcare-system-adopts-matrix/
57. [57] G. Girol, L. Hirschi, R. Sasse, and D. Jackson, “A spectral analysis of noise: A comprehensive, automated, formal analysis of diffie-hellman protocols.”
58. [58] N. Group, “Public report – matrix olm cryptographic review,” https://research.nccgroup.com/2016/11/01/public-report-matrix-olm-cryptographic-review/, [Accessed 22-04-2024].
59. [59] L. Gäher and F. Kunze, “Mechanising complexity theory: The cook- levin theorem in coq,” LIPIcs, Volume 193, ITP 2021, vol. 193, pp. 20:1–20:18, 2021.
60. [60] Y. Kim, A. Perrig, and G. Tsudik, “Tree-based group key agreement,” ACM Trans. Inf. Syst. Secur., vol. 7, pp. 60–96, 2004. [Online]. Available: https://api.semanticscholar.org/CorpusID:13187206
61. [61] N. Kobeissi and K. Bhargavan, “Noise explorer: Fully automated modeling and verification for arbitrary noise protocols.”
62. [62] N. Kobeissi, K. Bhargavan, and B. Blanchet, “Automated verification for secure messaging protocols and their implementations: A symbolic and computational approach,” in 2017 IEEE European Symposium on Security and Privacy. Paris: IEEE, Apr. 2017, p. 435–450. [Online]. Available: https://ieeexplore.ieee.org/document/7961995/
63. [63] N. Kobeissi, G. Nicolas, and M. Tiwari, “Verifpal: Cryptographic protocol analysis for the real world.”
64. [64] L. Lamport, “How to write a 21st century proof,” Journal of Fixed Point Theory and Applications, vol. 11, no. 1, p. 43–63, Mar. 2012.
65. [65] B. Lipp, “A mechanised computational analysis of the wireguard virtual private network protocol.”
66. [66] B. Lipp, B. Blanchet, and K. Bhargavan, “A mechanised cryptographic proof of the wireguard virtual private network protocol,” in 2019 IEEE European Symposium on Security and Privacy (EuroS&P). Stockholm, Sweden: IEEE, Jun. 2019, p. 231–246. [Online]. Available: https://ieeexplore.ieee.org/document/8806752/
67. [67] M. Marlinspike, “Private group messaging,” https://signal.org/blog/private-groups/, 2014.
68. [68] Matrix.org Foundation CIC, “Client- server api - one-time and fallback keys,” https://spec.matrix.org/v1.11/client-server-api/#one-time-and-fallback-keys, 2024, accessed: 2024-08-02.
69. [69] U. Norell, “Dependently typed programming in agda,” in Proceedings of the 4th International Workshop on Types in Language Design and Implementation, ser. TLDI ’09. New York, NY, USA: ACM, 2009, pp. 1–2. [Online]. Available: http://doi.acm.org/10.1145/1481861.1481862
70. [70] V. Pereira, “Easycrypt - a (brief) tutorial.”
71. [71] T. Perrin, “The xeddsa and vxeddsa signature schemes.”
72. [72] B. Poettering, P. Rösler, J. Schwenk, and D. Stebila, SoK: Game-Based Security Models for Group Key Exchange, ser. Lecture Notes in Computer Science. Cham: Springer International Publishing, 2021, vol. 12704, p. 148–176. [Online]. Available: https://link.springer.com/10.1007/978-3-030-75539-3 7
73. [73] E. Rescorla, “The Transport Layer Security (TLS) Protocol Version 1.3,” RFC 8446, Aug. 2018. [Online]. Available: https://www.rfc-editor.org/info/rfc8446
74. [74] Rocket.Chat, “Rocket.chat leverages matrix protocol for decentralized and interoperable communications,” https://www.rocket.chat/press-releases/rocket-chat-leverages-matrix-protocol-for-dec[URL truncated in source] 2023, accessed: 2024-07-08. [Online]. Available: https://www.rocket.chat/press-releases/rocket-chat-leverages-matrix-protocol-for-dec[URL truncated in source]
75. [75] Session, “Session protocol technical information,” Dec. 2020, accessible at: https://getsession.org/blog/session-protocoltechnical-information.
76. [76] Signal, “Private group messaging,” accessible at: https://signal.org/blog/private-groups/.
77. [77] soatok, “Soatok’s matrix disclosure,” https://gist.github.com/soatok/0a3d24710b2ccac2aac14820008b06ab, 2024, accessed: 2024-08-20.
78. [78] D. Stebila, “Security analysis of the imessage pq3 protocol.”
79. [79] M. Steiner, G. Tsudik, and M. Waidner, “Diffie-hellman key distribution extended to group communication,” in Proceedings of the 3rd ACM Conference on Computer and Communications Security, ser. CCS ’96. New York, NY, USA: Association for Computing Machinery, 1996, p. 31–37. [Online]. Available: https://doi.org/10.1145/238168.238182
80. [80] A. Straub, “Omemo: Multi-end message and object encryption,” https://xmpp.org/extensions/xep-0384.html, 2016, accessed: 2024-07- 08. [Online]. Available: https://xmpp.org/extensions/xep-0384.html
81. [81] N. Swamy, G. Martı́nez, and A. Rastogi, “Proof-oriented programming in f*.”
82. [82] T. S. Technology, “Matrix protocol users in 2023,” https://www.thestack.technology/matrix-protocol-users-2023/, 2023, accessed: 2024-07-08. [Online]. Available: https://www.thestack.technology/matrix-protocol-users-2023/
83. [83] N. Unger, S. Dechand, J. Bonneau, S. Fahl, H. Perl, I. Goldberg, and M. Smith, “Sok: Secure messaging,” in 2015 IEEE Symposium on Security and Privacy. San Jose, CA, USA: IEEE, May 2015, p. 232–249. [Online]. Available: https://ieeexplore.ieee.org/document/7163029/
84. [84] L. Viganò, “Automated security protocol analysis with the avispa tool,” Electronic Notes in Theoretical Computer Science, vol. 155, p. 61–86, May 2006.
85. [85] WhatsApp, “Whatsapp security whitepaper,” July 2024, accessible at: https://web.archive.org/web/20240705051221/https://delta.cs.cinvestav.mx/∼ francisc[URL truncated in source]
86. [86] J. Yonan, “Openvpn,” https://openvpn.net/, 2001, accessed: 2024-07-08. [Online]. Available: https://openvpn.net/
87. [87] P. Zave, “Using lightweight modeling to understand chord,” ACM SIGCOMM Computer Communication Review, vol. 42, no. 2, p. 49–57, Mar. 2012.
88. [88] P. Zimmermann, “Pretty good privacy (pgp),” https://www.philzimmermann.com/EN/findpgp/, 1991, accessed: 2024-07-08. [Online]. Available: https://www.philzimmermann.com/EN/findpgp/
89. [89] J.-K. Zinzindohoué, K. Bhargavan, J. Protzenko, and B. Beurdouche, “Hacl*: A verified modern cryptographic library,” in Proceedings of the 2017 ACM SIGSAC Conference on Computer and Communications Security. Dallas Texas USA: ACM, Oct. 2017, p. 1789–1806. [Online]. Available: https://dl.acm.org/doi/10.1145/3133956.3134043

(re-extracted manually from the layout-preserved two-column text; a few URLs that overflow the PDF page are marked as truncated)
(auto-cleaned: page-break fragments rejoined to the preceding entry; running headers and appendix bleed removed)
