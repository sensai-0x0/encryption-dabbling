---
title: "The Sleeping Badger's Key Cupboard"
thesis: "Asynchronous encryption begins with an authenticated key agreement, not merely a public key: X3DH uses identity, signed, ephemeral, and optionally one-time prekeys so a sender can reach an offline recipient, while identity verification and key deletion determine what the resulting secret actually guarantees."
audiences:
  - "an intelligent five-year-old"
  - "an intelligent ten-year-old"
  - "a postdoctoral researcher"
protocols:
  - "Signal X3DH"
  - "Diffie–Hellman"
  - "prekey distribution"
source_basis:
  - "../research/protocols/signal/processed/signal-x3dh.md"
  - "../research/protocols/matrix/processed/matrix-olm.md"
  - "../first-rodeo/01-threat-models-and-security-goals.md"
  - "../first-rodeo/03-reading-a-protocol.md"
---

# The Sleeping Badger's Key Cupboard

## For an intelligent five-year-old

Bo the badger loved sleeping. Ari never knew when he would wake, so she could not stand outside his door waiting to make a shared secret.

Bo built a little cupboard beside Postmaster Owl's desk. Inside were:

- his **name key**, which stayed for a long time;
- a **signed spare key**, replaced every so often;
- many **one-use keys**, each wrapped separately.

“I am not giving Owl my secrets,” Bo explained. “These are public parts. The matching private parts stay with me.”

When Ari wanted to write, she fetched a signed spare and, if one remained, a one-use key. She checked Bo's mark on the signed spare. Then she made a fresh key of her own and mixed everything with her name key. Bo could later do the same mixing. Owl could watch the whole recipe and still not obtain their shared secret.

Mira once swapped in her own cupboard label. Ari noticed because she and Bo had compared their name-key pictures beforehand: a trail of little symbols called a safety number. Without that check, a label alone could not prove whose cupboard it was.

After Bo used a one-use key, he destroyed its private half. “One use means one use,” he yawned.

Their first secret then started a long chain of changing message keys—but that is the next fable.

**Moral:** A sleeping friend can leave public key pieces in advance. Signed pieces help identify them, one-use pieces add protection, and the delivery bird need not learn the final secret.

## For an intelligent ten-year-old

Bo's cupboard was a **prekey bundle** on a server. It let Ari begin an encrypted conversation while Bo was offline.

Ari used several Diffie–Hellman calculations rather than just “encrypting to Bo's public key”:

- her long-term identity key with Bo's signed prekey;
- her fresh ephemeral key with Bo's identity key;
- her ephemeral key with Bo's signed prekey;
- and, when available, her ephemeral key with Bo's one-time prekey.

The outputs went through a key-derivation function to make one shared secret. Bo could reproduce it after waking. Ari deleted her ephemeral private key and intermediate secrets; Bo deleted a used one-time prekey.

The different keys had different jobs. Identity keys helped authentication. Fresh ephemeral and one-time material improved forward secrecy. The signed prekey made it harder for Owl to invent a prekey and claim it was Bo's.

But Owl was not harmless. It could refuse delivery, hand out the wrong bundle, or run out of one-time prekeys. Ari and Bo still needed to authenticate identity keys, for example with a QR code or safety number. Encryption does not fix an unchecked name label.

If no one-time prekey was available, the initial handshake could be replayed to derive the same starting secret again. The next protocol therefore had to add fresh keying before Bo replied, rather than blindly reusing that secret.

Ari also noticed that she had not signed the conversation itself with a publicly checkable signature. That supported **deniability**: the transcript was not a public proof of who said what, although deniability has limits.

**Moral:** X3DH combines identity, signed, ephemeral, and one-time keys so strangers to a network can become authenticated correspondents—even while one is asleep. Its guarantees depend on identity checks, key deletion, and what happens when prekeys run out.

## For a postdoc

The Guild called Bo's cupboard an asynchronous key establishment service and Owl “untrusted for confidentiality,” a phrase that too often became “trusted without examination.”

Ari fetched \((IK_B,SPK_B,\mathrm{Sig}_{IK_B}(SPK_B),OPK_B)\), generated \(EK_A\), and computed
\[
\begin{aligned}
DH_1&=DH(IK_A,SPK_B), &DH_2&=DH(EK_A,IK_B),\\
DH_3&=DH(EK_A,SPK_B), &DH_4&=DH(EK_A,OPK_B)\quad\text{(optional)},
\end{aligned}
\]
then derived
\[
SK=KDF(DH_1\Vert DH_2\Vert DH_3\Vert DH_4).
\]
The associated data bound the encoded identity keys, and the initial AEAD ciphertext demonstrated possession of \(SK\). X3DH's achievement was not magic box-making; it was a particular allocation of authentication and forward-secrecy work across four DH terms.

Mira's questions were correspondingly specific:

- Were identity keys authenticated out of band? Without that, “mutual authentication” named keys, not real-world correspondents.
- Could Owl substitute or drain prekeys? Could replay occur without an OPK? The post-handshake protocol had to prevent catastrophic key reuse.
- Which private values were deleted, and when? The signed-prekey lifetime and OPK availability changed the compromise window.
- Did the application bind identities and session context correctly? The X3DH analysis explicitly leaves identity-misbinding/UKS concerns as a caveat.
- What kind of deniability was claimed? Avoiding a publicly verifiable conversation signature did not imply deniability against every cooperating online party.

Matrix's Olm told a related but non-identical story: a 3DH start, application-layer identity binding, and signed-prekey requirements supplied by the surrounding Matrix specification. “Olm is just Signal” was not a proof.

**Moral:** Read a handshake as its message sequence, key schedule, compromise cases, and checks—not as a bag of public keys. Asynchrony moves trust and lifecycle problems to the prekey system; it does not eliminate them.

### Source trail

[Signal X3DH digest](../research/protocols/signal/processed/signal-x3dh.md), [Olm digest](../research/protocols/matrix/processed/matrix-olm.md), and [`first-rodeo` 03](../first-rodeo/03-reading-a-protocol.md).
