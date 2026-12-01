# 04 — Attack Patterns

Real-world protocol attacks come in a surprisingly small number of shapes. This file is a field guide. For each pattern you get **the idea**, **the question to ask**, and **a famous real example** you can read about. Once you know these shapes, you'll start seeing them in every spec you read.

---

## A. Message-level attacks (the Dolev–Yao toolkit)

### 1. Replay
**Idea:** Re-send an old valid message.
**Ask:** Is there a nonce, counter or timestamp, is it *checked*, and is it covered by the MAC or signature?
**Example:** TLS 1.3 **0-RTT early data** is replayable by design, and RFC 8446 §8 warns applications about it. **KRACK** (Vanhoef & Piessens, 2017) replayed WPA2 handshake message 3 to force a key *reinstallation*, which reset nonces.

### 2. Reflection
**Idea:** Send a party's own message back to it so it believes the message came from the peer.
**Ask:** Are the two directions distinguishable, with different keys or direction labels?
**Example:** Classic challenge–response flaws in early authentication protocols. The fix is always "use different keys or labels per direction".

### 3. Man-in-the-middle and unknown key share (UKS)
**Idea:** Sit between two parties, or make Alice believe she's talking to Bob while Bob believes he's talking to Mallory.
**Ask:** Are both identities bound into the signed or MACed data *and* the derived key?
**Example:** **Lowe's attack on Needham–Schroeder public-key** (1995). The protocol had been "proven" secure for 17 years. Adding Bob's name to message 2 fixed it. **Triple Handshake** (Bhargavan et al., 2014) used TLS resumption and renegotiation to synchronise keys across two different connections.

### 4. Downgrade
**Idea:** Tamper with negotiation so the parties pick a weaker version, cipher or mode.
**Ask:** Is the *whole* negotiation transcript authenticated *after* the choice is made?
**Examples:** **FREAK** (2015, export RSA), **Logjam** (2015, 512-bit export DH) and **POODLE** (2014, fallback to SSLv3). In hybrid PQ designs, also ask: can the PQ component be stripped?

### 5. Cross-protocol and key reuse
**Idea:** Use a key in protocol or context X to produce something accepted in context Y.
**Ask:** Is the same key used for two purposes or protocols? Do signatures and KDFs carry a domain-separation label?
**Example:** **DROWN** (2016) used servers that still supported SSLv2 with the same RSA key to decrypt modern TLS sessions.

---

## B. Cryptographic-misuse attacks

### 6. Nonce reuse
**Idea:** Two encryptions under one key and nonce.
**Ask:** Who generates nonces? Are they counters or random? What happens on restart, rollback, clone or crash?
**Consequences:** In CTR, GCM or ChaCha20 you get `c1 ⊕ c2 = p1 ⊕ p2`, and GCM additionally leaks the authentication key, which enables forgeries. In **ECDSA**, nonce reuse reveals the *private key*. Sony's PS3 firmware signing key fell to this in 2010.

### 7. Padding and decryption oracles
**Idea:** The receiver's *error behaviour* (different error, different timing) tells you whether some secret-dependent check passed. Repeat thousands of times to decrypt.
**Ask:** Does the receiver do anything observable *before* integrity is verified?
**Examples:** **Vaudenay's CBC padding oracle** (2002), **Bleichenbacher's RSA PKCS#1 v1.5 attack** (1998, revived as **ROBOT** in 2017), and **Lucky Thirteen** (2013, timing).

### 8. Malleability
**Idea:** Change the ciphertext in a predictable way to change the plaintext, without knowing the key.
**Ask:** Is there integrity protection, and does it cover *everything*, including headers, lengths and attachments?
**Example:** Unauthenticated CTR or CBC. Also the **EFAIL** attacks (2018) on OpenPGP and S/MIME email.

### 9. Invalid-curve and small-subgroup attacks
**Idea:** Send a public key that isn't on the expected curve, or that lies in a small subgroup. The victim's DH output then leaks bits of their private key.
**Ask:** Are received public keys validated? Is the curve designed to be safe without validation, as X25519 is with clamping?
**Example:** Jager, Schwenk & Somorovsky (2015) attacked TLS-ECDH implementations this way.

### 10. Ambiguous encoding
**Idea:** Two different structured inputs serialise to the same bytes, so a signature or MAC over one also validates the other.
**Ask:** Are fields length-prefixed or in a canonical format? Could JSON key ordering or Unicode normalisation differ between implementations?
**Example:** Canonical-JSON issues appear repeatedly in federated systems. Matrix signs canonical JSON, so this is worth studying there.

---

## C. Key-lifecycle and state attacks

### 11. Key-compromise impersonation (KCI)
**Idea:** Steal Alice's long-term key, then impersonate *Bob* to Alice.
**Ask:** Does authentication depend only on Alice's static secret, as in some static–static DH designs?

### 12. Compromise and failure to heal
**Idea:** After stealing session state once, can the attacker keep reading forever?
**Ask:** Is there post-compromise security? When does fresh randomness enter the key schedule?
**Example:** Megolm sessions ratchet forwards only. Whoever holds an early ratchet state can derive all later keys *in that session*. This is documented, but it's why session rotation policy matters.

### 13. State desynchronisation and rollback
**Idea:** Make the parties disagree on state, or restore an old state from a backup or VM snapshot, so keys or nonces repeat.
**Ask:** What happens on device restore, multi-device sync or clock skew?

### 14. Trust-on-first-use and key-directory attacks
**Idea:** The server hands out the *attacker's* key and nobody notices.
**Ask:** How are identity keys verified? Are users warned when a key changes? Is the directory auditable, through key transparency?
**Example:** The Matrix analysis by Albrecht, Celi, Dowling & Jones (IEEE S&P 2023) showed that a malicious homeserver could, among other things, add devices or users and abuse key-sharing paths. That is a server-as-adversary story.

---

## D. Implementation and side-channel attacks

### 15. Timing and other side channels
**Idea:** Secret-dependent branches, memory access or division instructions leak through time, cache or power.
**Ask:** Are comparisons constant-time? Do secret values index tables or drive branches?
**Examples:** **Raccoon** (2020), a TLS-DH timing leak from leading-zero stripping; and **KyberSlash** (2024), a secret-dependent division in many Kyber implementations.

### 16. Bad randomness
**Idea:** Keys or nonces are predictable.
**Ask:** Where does entropy come from at boot, in containers or after a VM clone?
**Example:** The **Debian OpenSSL bug** (2006–2008) reduced key space to about 32k keys. **"Mining your Ps and Qs"** (Heninger et al., 2012) found many internet RSA keys sharing prime factors.

---

## A checklist to run over any spec

```markdown
- [ ] Every message: is replay detected?
- [ ] Every signature/MAC: does it cover both identities + all session values?
- [ ] Negotiation: is the full transcript authenticated after the choice?
- [ ] Every key: used for exactly one purpose and one direction?
- [ ] Every nonce: who generates it, can it repeat (restart/restore/clone)?
- [ ] Every received public key: validated?
- [ ] Every error path: observable difference before integrity check?
- [ ] Every encoding: canonical and unambiguous?
- [ ] Compromise: what's exposed, and does it heal?
- [ ] Key distribution: what can a malicious server substitute?
- [ ] Hybrid/PQ: can either half be stripped or made to not count?
```

---

**Previous:** [03 — Reading a protocol](03-reading-a-protocol.md) · **Next:** [05 — Tools, practice and ethics](05-tools-practice-and-ethics.md)
