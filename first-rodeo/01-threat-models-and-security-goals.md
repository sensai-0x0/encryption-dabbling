# 01 — Threat Models and Security Goals

> **First rodeo reading order**
> 1. Threat models and security goals ← you are here
> 2. [The primitives toolbox](02-primitives-toolbox.md)
> 3. [Reading a protocol](03-reading-a-protocol.md)
> 4. [Attack patterns](04-attack-patterns.md)
> 5. [Tools, practice and ethics](05-tools-practice-and-ethics.md)

You can't break a protocol until you know what it promised. Most real breaks are not "the maths fell over". They are cases where the protocol fails to deliver one of its stated goals against an attacker it said it could handle. So start every analysis by writing down two lists: **who the attacker is** and **what is supposed to stay true**.

---

## 1. Kerckhoffs's principle

Assume the attacker knows everything about the system except the keys: the spec, the source code, the message formats and the libraries. If a design is only secure because nobody knows how it works, it is not secure. You can treat "they'd never figure out the format" as a finding in itself.

This is good news for you. Everything you need to attack a public protocol is public.

---

## 2. Threat models: who is the attacker?

A **threat model** says what the adversary can see, change and corrupt. The same protocol can be secure under one model and broken under another, so name the model before you claim a break.

| Adversary | Can do | Classic example |
|---|---|---|
| **Passive eavesdropper** | Read every message on the wire | Wi-Fi sniffing, ISP-level collection |
| **Active network attacker** (Dolev–Yao) | Read, drop, delay, replay, reorder, inject and modify messages | A malicious router or a hostile homeserver |
| **Malicious server / infrastructure** | Everything above, plus control over what metadata and keys it hands out | A Matrix homeserver, a Signal key directory |
| **Malicious participant** | Is a legitimate member of the session and deviates from the protocol | A rogue group member |
| **Endpoint compromise** | Steals long-term or session keys at some point in time | Device theft, malware |
| **Side-channel observer** | Measures timing, power, cache behaviour or error messages | Remote timing attacks on TLS |
| **Quantum adversary** (future) | Runs Shor's algorithm, which breaks RSA, DH and ECC | "Harvest now, decrypt later" |

**The Dolev–Yao model** is the default in protocol analysis. The attacker *is* the network, but cannot break the underlying primitives. If you find an attack in this model, it is a protocol flaw rather than a maths flaw. That is where hobbyists most often find real bugs.

> **Exercise.** Pick any messaging app you use. Write one sentence for each row of the table above describing what that attacker would realistically be able to do to *you*.

---

## 3. Security goals: what is supposed to stay true?

These are the properties you will be trying to violate. Learn their names, because papers and specs use them as shorthand.

### Core goals

- **Confidentiality.** Only the intended parties learn the plaintext.
- **Integrity.** Undetected modification is impossible.
- **Authenticity (entity / origin authentication).** You know who sent the message, or who you're talking to.
- **Key agreement / key secrecy.** The derived session key is known only to the intended parties.
- **Key confirmation.** Each party knows the other actually holds the same key.

### Time-based goals (central to Signal and Matrix)

- **Forward secrecy (FS).** If a long-term key is stolen *today*, *past* messages remain secret.
- **Post-compromise security (PCS)**, also called "self-healing" or "future secrecy". If state is stolen today, then once the attacker stops interfering, *future* messages become secret again. The Double Ratchet's DH ratchet is designed to give you this.
- **Replay protection.** An old message can't be accepted again as new.

### Binding goals (where subtle bugs live)

- **Identity binding / no unknown-key-share (UKS).** If Alice thinks she shares key *k* with Bob, then Bob thinks he shares *k* with Alice, and not with Mallory.
- **Channel / transcript binding.** Keys depend on *everything* that was negotiated, so a downgrade or swap changes the key.
- **Key-compromise impersonation (KCI) resistance.** If Alice's long-term key is stolen, an attacker can impersonate Alice. They should *not* be able to impersonate others *to* Alice.

### Privacy goals

- **Deniability.** A transcript doesn't prove to a third party that you said something. Signal's X3DH aims for this.
- **Metadata privacy.** Who talks to whom, when, and how much stays hidden. This is often *not* a goal, and it's worth checking what the spec explicitly gives up.
- **Anonymity / unlinkability.** Two sessions can't be tied to the same user.

### Group goals (Megolm, MLS, Sender Keys)

- **Membership consistency.** Everyone agrees on who is in the group.
- **Removal security.** A removed member can't read new messages.
- **Sender authentication within the group.** Members can't forge messages from each other.

---

## 4. Security games, without the formalism

Papers define security as a **game** between a challenger and an adversary. You don't need the proofs yet, but you should recognise these names:

| Name | Plain English |
|---|---|
| **IND-CPA** | Even if you can encrypt anything you like, you can't tell which of two messages a ciphertext hides. |
| **IND-CCA2** | Same, but you can *also* ask for decryptions of anything except the challenge. Padding-oracle attacks break this. |
| **EUF-CMA** | Even after seeing signatures on messages you chose, you can't forge a signature on a new message. |
| **AEAD security** | Confidentiality plus integrity of the ciphertext and the associated data, *provided nonces are never reused*. |
| **IND-CCA KEM** | The shared secret produced by a KEM looks random even to an attacker with a decapsulation oracle. ML-KEM targets this. |

**How to use this.** When a protocol says "we use primitive X", ask *which game X wins* and *whether the protocol actually stays inside that game*. For example, AEAD is only secure while nonces are unique. If a protocol can be made to repeat a nonce, the AEAD proof no longer applies.

---

## 5. Your first deliverable: a threat sheet

Before you read any protocol in depth, fill this in:

```markdown
## Threat sheet: <protocol name, version, spec URL>

**Claimed goals** (quote the spec):
- ...

**Explicit non-goals** (what it says it doesn't protect):
- ...

**Adversary model** (who, what capabilities, what is trusted):
- ...

**Trusted components** (servers, PKI, devices, RNG, clocks):
- ...

**Long-term secrets / ephemeral secrets / public values:**
- ...

**My questions** (anything vague, unstated or suspicious):
- ...
```

A vague goal is a gift to you. "Messages are secure" doesn't mean anything until someone pins it down, and pinning it down is how you find the gap.

---

**Next:** [02 — The primitives toolbox](02-primitives-toolbox.md)
