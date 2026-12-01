---
title: "The Bridge of Two Riddles"
thesis: "Post-quantum secure messaging is a composition and lifecycle problem: hybrid DH/KEM key establishment can protect confidentiality against future quantum attacks, but it does not automatically provide quantum-safe authentication, cheap ratcheting, good randomness, or rapid post-compromise recovery."
audiences:
  - "an intelligent five-year-old"
  - "an intelligent ten-year-old"
  - "a postdoctoral researcher"
protocols:
  - "ML-KEM"
  - "Signal PQXDH"
  - "SPQR / ML-KEM Braid"
  - "Triple Ratchet"
  - "Apple PQ3"
source_basis:
  - "../research/protocols/standards/processed/nist-fips-203-ml-kem.md"
  - "../research/protocols/signal/processed/signal-pqxdh.md"
  - "../research/protocols/signal/processed/signal-mlkem-braid.md"
  - "../research/protocols/signal/processed/signal-double-ratchet.md"
  - "../research/protocols/standards/processed/apple-imessage-pq3-formal-analysis.md"
  - "../research/cryptology/processed/2611.32024-apqke-dr-entropy-failure-analysis-of-a-post.md"
---

# The Bridge of Two Riddles

## For an intelligent five-year-old

Beyond the valley lived the Quantum Mole. It could not read today's best secret boxes yet, but it kept copies of every locked letter.

“One day,” it boasted, “I shall have a machine that opens your old public-key riddles. Then I shall read everything I saved.”

Ari and Bo asked Beaver for a second kind of bridge.

The old bridge used Diffie–Hellman stepping stones. The new bridge used a **KEM capsule**. Bo published a public capsule-maker. Ari used it to make a capsule and a shared secret. Bo used his private key to open the capsule and recover the same secret. The capsule did not carry the whole letter; it helped them agree on a key for their ordinary message boxes.

The new riddles came from lattices—vast grids with hard-to-find short paths. They were believed to resist the Quantum Mole's favourite tricks.

Beaver mixed the secret from the old bridge and the secret from the new bridge into one key. “If the mixing is done properly, Mira must defeat both to learn the final secret,” he said.

The new bridge had enormous pieces. They would not fit in one letter, so SPQR the patient tortoise broke them into numbered chunks with spare repair chunks. The friends exchanged pieces over many messages, epoch by epoch. Slow, but workable.

Then Mira forged a classical name-signature and pretended to be Bo. Beaver frowned. “The new bridge protects the key secret against future quantum machines. This version's identity signatures still use classical mathematics. A strong secret bridge does not automatically prove who built it.”

Finally, the tortoise checked the dice. Predictable dice could make both bridges produce secrets Mira could guess.

**Moral:** Two independent secret ingredients can protect against more kinds of attackers, but big pieces need transport, identities still need authentication, and every bridge needs unpredictable randomness.

## For an intelligent ten-year-old

A **Key Encapsulation Mechanism** has three moves:

```text
KeyGen()       -> public key, secret key
Encaps(pk)     -> ciphertext, shared secret
Decaps(sk, ct) -> shared secret
```

ML-KEM is a NIST-standardized KEM based on the Module Learning With Errors problem. Its shared secret can feed a KDF and then an AEAD cipher. A KEM is not itself a bulk-message encryption scheme or an identity proof.

Ari and Bo used a **hybrid** handshake. Signal's PQXDH kept X3DH's elliptic-curve DH calculations and added a KEM shared secret to the KDF. This addressed “harvest now, decrypt later”: an attacker recording traffic today should still face the post-quantum component in the future.

But there were three catches.

First, PQXDH's mutual authentication still depended on classical discrete-log-based identity keys in the documented revision. It was not designed to stop every active quantum attacker. Confidentiality against a later quantum computer and authentication against an active quantum adversary are different goals.

Second, KEM public keys and ciphertexts are much larger than X25519 keys. Repeating a full PQ exchange for every message would waste bandwidth. Signal's ML-KEM Braid therefore uses an incremental KEM interface, erasure-coded chunks, and epochs. SPQR produces occasional PQ secrets, and the Triple Ratchet mixes those with the ordinary Double Ratchet's message keys. Healing takes real messages, and if one party never replies, it can take unbounded time.

Third, both DH and KEM generation need good randomness. The APQKE-DR research showed that a formally verified design can still lose its root key when endpoint randomness is weak or subverted.

Apple's PQ3 told a related story with signed prekey bundles, classical ECDSA identity signatures, and intermittent PQ ratcheting. Its formal proofs had explicit assumptions and scope; “post-quantum” did not mean “every component and every group feature is quantum-safe.”

**Moral:** Hybrid cryptography combines secrets so that one broken assumption need not break the channel. It does not combine away authentication, bandwidth, state-management, or randomness problems.

## For a postdoc

The Guild's bridge committee initially passed a one-line motion: “Replace DH with a KEM.” Mira seconded it, because ambiguity is an attacker's favourite substrate.

FIPS 203 specifies ML-KEM through an underlying K-PKE and a Fujisaki–Okamoto transform with implicit rejection. Its claimed IND-CCA2 security is related to Module-LWE; it provides key establishment, not sender authentication. Input checks, random-bit generation, destruction of intermediates, and KEM binding properties are part of deployment reality.

PQXDH's actual composition was more disciplined than the motion:
\[
SK=KDF(DH_1\Vert DH_2\Vert DH_3\;[\Vert DH_4]\Vert SS),
\]
where \(SS\) came from encapsulation to a signed PQ prekey. This hybrid combiner targets security unless both the classical GapDH and Module-LWE components fail. Yet the specification expressly notes that authentication is not quantum-secure and that post-quantum deniable mutual authentication remains open. The KEM's public-key/ciphertext binding also matters for session independence; generic IND-CCA alone is not the entire checklist.

The bandwidth committee then rebelled. ML-KEM-768's 1,184-byte encapsulation key and 1,088-byte ciphertext made naïve per-message PQ ratcheting expensive. The ML-KEM Braid split \((ek\_seed,hek)\), \(ek\_vector\), \(ct_1\), and \(ct_2\) into erasure-coded chunks, used an incremental encapsulation interface, and emitted epoch keys through the SCKA interface. The Triple Ratchet derived message keys from classical and SPQR outputs rather than replacing the Double Ratchet.

“Hybrid” therefore described a key schedule and an operational cadence, not a logo. The vulnerable-message set depended on sending behaviour and could be unbounded when a peer did not reply. Erasure coding helped with loss, not with an adversary free to stall nearly every chunk. Old epoch retention traded late decryption against state exposure.

PQ3 offered another point in the design space: classical ECDSA identity signatures, ECDH plus Kyber in initialization and intermittent rekeying, and Tamarin proofs under explicit trust and compromise assumptions. Its authentication and group fan-out were not interchangeable with PQXDH's deniability goals or MLS's group model.

Finally, APQKE-DR reminded the committee that every elegant combiner sits downstream of entropy. ProVerif's fresh-randomness model did not prevent recovery when a weak public nonce and secret coins shared a predictable stream; a TPM seed did not stop later RNG-path subversion.

**Moral:** A sound PQ migration must prove the combiner, bind the transcript and KEM values, authenticate under the intended quantum adversary, budget bandwidth and healing, and defend the entropy path. “Uses ML-KEM” is the beginning of that analysis, not its conclusion.

### Source trail

[FIPS 203 digest](../research/protocols/standards/processed/nist-fips-203-ml-kem.md), [PQXDH digest](../research/protocols/signal/processed/signal-pqxdh.md), [ML-KEM Braid digest](../research/protocols/signal/processed/signal-mlkem-braid.md), [Double Ratchet revision 4 digest](../research/protocols/signal/processed/signal-double-ratchet.md), [PQ3 formal-analysis digest](../research/protocols/standards/processed/apple-imessage-pq3-formal-analysis.md), and [APQKE-DR digest](../research/cryptology/processed/2611.32024-apqke-dr-entropy-failure-analysis-of-a-post.md).
