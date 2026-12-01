---
title: "RFC 9420: The Messaging Layer Security (MLS) Protocol"
authors: []
year: unknown
source_file: "raw/rfc9420-mls.pdf"
source_url: "https://www.rfc-editor.org/rfc/rfc9420.pdf"
type: "specification"
tags: ["protocols", "standards"]
processed_date: "2026-12-01"
---

<!-- TODO(metadata): fill authors/year from the title page; use unknown if absent -->

## Abstract

<!-- TODO(abstract): no abstract found; write 'Abstract (synthesized — no explicit abstract in source)' followed by 3–5 sentences -->

## Summary

<!-- TODO(summary): read the source and write a grounded summary -->

## Citations

1. 18.1. Normative References
2. [RFC2104] Krawczyk, H., Bellare, M., and R. Canetti, "HMAC: Keyed-Hashing for Message Authentication", RFC 2104, DOI 10.17487/RFC2104, February 1997, <https:// www.rfc-editor.org/info/rfc2104>.
3. [RFC2119] Bradner, S., "Key words for use in RFCs to Indicate Requirement Levels", BCP 14, RFC 2119, DOI 10.17487/RFC2119, March 1997, <https://www.rfc-editor.org/info/ rfc2119>.
4. Barnes, et al.
5. Standards Track
6. Page 120
7. RFC 9420
8. MLS
9. July 2023
10. [RFC8126] Cotton, M., Leiba, B., and T. Narten, "Guidelines for Writing an IANA Considerations Section in RFCs", BCP 26, RFC 8126, DOI 10.17487/RFC8126, June 2017, <https://www.rfc-editor.org/info/rfc8126>.
11. [RFC8174] Leiba, B., "Ambiguity of Uppercase vs Lowercase in RFC 2119 Key Words", BCP 14, RFC 8174, DOI 10.17487/RFC8174, May 2017, <https://www.rfc-editor.org/info/ rfc8174>.
12. [RFC8446] Rescorla, E., "The Transport Layer Security (TLS) Protocol Version 1.3", RFC 8446, DOI 10.17487/RFC8446, August 2018, <https://www.rfc-editor.org/info/rfc8446>.
13. [RFC9180] Barnes, R., Bhargavan, K., Lipp, B., and C. Wood, "Hybrid Public Key Encryption", RFC 9180, DOI 10.17487/RFC9180, February 2022, <https://www.rfc-editor.org/ info/rfc9180>.
14. 18.2. Informative References
15. [ART] Cohn-Gordon, K., Cremers, C., Garratt, L., Millican, J., and K. Milner, "On Ends-toEnds Encryption: Asynchronous Group Messaging with Strong Security Guarantees", Version 2.3, DOI 10.1145/3243734.3243747, March 2020, <https:// eprint.iacr.org/2017/666.pdf>.
16. [CFRG-AEAD-LIMITS] Günther, F., Thomson, M., and C. A. Wood, "Usage Limits on AEAD Algorithms", Work in Progress, Internet-Draft, draft-irtf-cfrg-aead-limits-07, 31 May 2023, <https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-aead-limits-07>.
17. [CLINIC] Miller, B., Huang, L., Joseph, A., and J. Tygar, "I Know Why You Went to the Clinic: Risks and Realization of HTTPS Traffic Analysis", Privacy Enhancing Technologies, pp. 143-163, DOI 10.1007/978-3-319-08506-7_8, 2014, <https:// doi.org/10.1007/978-3-319-08506-7_8>.
18. [CONIKS] Melara, M. S., Blankstein, A., Bonneau, J., Felten, E. W., and M. J. Freedman, "CONIKS: Bringing Key Transparency to End Users", Proceedings of the 24th USENIX Security Symposium, ISBN 978-1-939133-11-3, August 2015, <https:// www.usenix.org/system/files/conference/usenixsecurity15/sec15-papermelara.pdf>.
19. [DoubleRatchet] Cohn-Gordon, K., Cremers, C., Dowling, B., Garratt, L., and D. Stebila, "A Formal Security Analysis of the Signal Messaging Protocol", 2017 IEEE European Symposium on Security and Privacy (EuroS&P), DOI 10.1109/eurosp.2017.27, April 2017, <https://doi.org/10.1109/eurosp.2017.27>.
20. [HCJ16] Husák, M., Čermák, M., Jirsík, T., and P. Čeleda, "HTTPS traffic analysis and client identification using passive SSL/TLS fingerprinting", EURASIP Journal on Information Security, Vol. 2016, Issue 1, DOI 10.1186/s13635-016-0030-7, February 2016, <https://doi.org/10.1186/s13635-016-0030-7>.
21. [KT] "Key Transparency Design Doc", commit fb0f87f, June 2020, <https://github.com/ google/keytransparency/blob/master/docs/design.md>.
22. Barnes, et al.
23. Standards Track
24. Page 121
25. RFC 9420
26. MLS
27. July 2023
28. [MLS-ARCH] Beurdouche, B., Rescorla, E., Omara, E., Inguva, S., and A. Duric, "The Messaging Layer Security (MLS) Architecture", Work in Progress, Internet-Draft, draft-ietfmls-architecture-10, 16 December 2022, <https://datatracker.ietf.org/doc/html/ draft-ietf-mls-architecture-10>.
29. [NAN] Bellare, M., Ng, R., and B. Tackmann, "Nonces Are Noticed: AEAD Revisited", Advances in Cryptology - CRYPTO 2019, pp. 235-265, DOI 10.1007/978-3-030-26948-7_9, August 2019, <https://doi.org/ 10.1007/978-3-030-26948-7_9>.
30. [RFC5116] McGrew, D., "An Interface and Algorithms for Authenticated Encryption", RFC 5116, DOI 10.17487/RFC5116, January 2008, <https://www.rfc-editor.org/info/ rfc5116>.
31. [RFC5905] Mills, D., Martin, J., Ed., Burbank, J., and W. Kasch, "Network Time Protocol Version 4: Protocol and Algorithms Specification", RFC 5905, DOI 10.17487/ RFC5905, June 2010, <https://www.rfc-editor.org/info/rfc5905>.
32. [RFC6125] Saint-Andre, P. and J. Hodges, "Representation and Verification of Domain-Based Application Service Identity within Internet Public Key Infrastructure Using X. 509 (PKIX) Certificates in the Context of Transport Layer Security (TLS)", RFC 6125, DOI 10.17487/RFC6125, March 2011, <https://www.rfc-editor.org/info/ rfc6125>.
33. [RFC7696] Housley, R., "Guidelines for Cryptographic Algorithm Agility and Selecting Mandatory-to-Implement Algorithms", BCP 201, RFC 7696, DOI 10.17487/ RFC7696, November 2015, <https://www.rfc-editor.org/info/rfc7696>.
34. [RFC8032] Josefsson, S. and I. Liusvaara, "Edwards-Curve Digital Signature Algorithm (EdDSA)", RFC 8032, DOI 10.17487/RFC8032, January 2017, <https://www.rfceditor.org/info/rfc8032>.
35. [RFC8701] Benjamin, D., "Applying Generate Random Extensions And Sustain Extensibility (GREASE) to TLS Extensibility", RFC 8701, DOI 10.17487/RFC8701, January 2020, <https://www.rfc-editor.org/info/rfc8701>.
36. [RFC9000] Iyengar, J., Ed. and M. Thomson, Ed., "QUIC: A UDP-Based Multiplexed and Secure Transport", RFC 9000, DOI 10.17487/RFC9000, May 2021, <https:// www.rfc-editor.org/info/rfc9000>.
37. [RFC9001] Thomson, M., Ed. and S. Turner, Ed., "Using TLS to Secure QUIC", RFC 9001, DOI 10.17487/RFC9001, May 2021, <https://www.rfc-editor.org/info/rfc9001>.
38. [RFC9113] Thomson, M., Ed. and C. Benfield, Ed., "HTTP/2", RFC 9113, DOI 10.17487/ RFC9113, June 2022, <https://www.rfc-editor.org/info/rfc9113>.
39. [SHS] National Institute of Standards and Technology (NIST), "Secure Hash Standard (SHS)", FIPS PUB 180-4, DOI 10.6028/NIST.FIPS.180-4, August 2015, <https:// doi.org/10.6028/NIST.FIPS.180-4>.
40. Barnes, et al.
41. Standards Track
42. Page 122
43. RFC 9420
44. MLS
45. July 2023
46. [Signal] Perrin(ed), T. and M. Marlinspike, "The Double Ratchet Algorithm", Revision 1, November 2016, <https://www.signal.org/docs/specifications/doubleratchet/>.
