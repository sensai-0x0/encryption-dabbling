# 03 — Reading a Protocol

A protocol spec is a program written for humans. Your job is to turn it back into something precise enough to attack. That means four artefacts: a **message sequence**, a **state machine**, a **key schedule** and a **list of checks**. If you can't draw them, you don't understand the protocol yet, and the parts you can't draw are where the bugs are.

---

## 1. Notation you'll meet

```
A → B : m            A sends m to B (the network may tamper with it)
{m}_k                m encrypted (usually AEAD) under key k
[m]_k  or  MAC_k(m)  m authenticated under key k
Sig_A(m)             A's signature over m
g^a, A = aG          DH public value (multiplicative / elliptic-curve notation)
DH(x, Y)             shared secret from private x and public Y
H(), KDF(), HKDF()   hash, key-derivation function
‖                    concatenation
N_A                  a nonce (random number) chosen by A
pk, sk, ct, ss       KEM public key, secret key, ciphertext, shared secret
```

### Noise pattern notation

The [Noise Protocol Framework](https://noiseprotocol.org/noise.html) describes handshakes in shorthand that WireGuard, WhatsApp and Lightning all use:

```
XX:
  -> e
  <- e, ee, s, es
  -> s, se
```

Read each token as an action. `e` / `s` means "send my ephemeral / static public key". `ee`, `es`, `se` and `ss` mean "do DH between (initiator's X, responder's Y) and mix the result into the key". Once you can read these, you can compare dozens of protocols at a glance and ask "which DH is missing, and what property does that cost?"

---

## 2. The four artefacts

### a) Message sequence diagram

Write down every message, in order, with every field. Include the fields the spec mentions only in passing, like version numbers, IDs, counters and flags.

```
Alice                                       Bob
  |  ---- ClientHello(N_A, versions, e_A) --> |
  |  <--- ServerHello(N_B, version, e_B) ---- |
  |  <--- {Cert_B, Sig_B(transcript)}_k1 ---- |
  |  ---- {Finished_A}_k1 -----------------> |
```

### b) State machine (per role)

What state does each party store, and what moves it from one state to the next? Draw it.

```
[START] --send Hello--> [WAIT_SERVER] --recv valid ServerHello--> [WAIT_CERT] --...--> [ESTABLISHED]
```

Then ask the questions that find bugs:

- What happens if a message arrives **in the wrong state**?
- What if a message arrives **twice**?
- Can a step be **skipped**? The SMACK / "skip" attacks on TLS state machines (2015) came from exactly this.
- What happens on **error**? Is state rolled back, kept or half-updated?

### c) Key schedule

Draw every secret and how it flows into every derived key:

```
DH1 ─┐
DH2 ─┼─► HKDF ─► RootKey_0 ─► HKDF ─► (RootKey_1, ChainKey_1) ─► ...
DH3 ─┤
DH4 ─┘ (optional one-time prekey)
```

Then ask:

- Does every key depend on **both identities** and **all negotiated parameters**?
- Is any key **used for two purposes**, such as both encryption and MAC, or in both directions?
- Where are keys **deleted**? Forward secrecy only exists if old keys are actually erased.

### d) Checks list

For every received message, list **every check** the receiver performs, such as signature, MAC, counter, timestamp, identity and public-key validation. Then list the checks you think *should* exist and look for gaps. Missing checks are among the most common real-world bugs.

---

## 3. Worked exercise: a broken toy handshake

Here's a simple "authenticated" DH. Bob has a long-term signing key that Alice already trusts.

```
1. A → B : g^a
2. B → A : g^b, Sig_B(g^b)
   Both compute k = H(g^ab)
3. A → B : {"hi Bob, it's Alice"}_k
```

**Before reading on, find at least two problems.** Use the goals from file 01.

<details>
<summary>Answers</summary>

1. **Replay of Bob's message.** `Sig_B(g^b)` doesn't depend on Alice's `g^a`, so it isn't bound to this session. If Mallory ever learns some old `b`, for example from a leaked ephemeral or a weak RNG, they can replay `(g^b, Sig_B(g^b))` forever and impersonate Bob. **Fix:** sign both shares, `Sig_B(g^a ‖ g^b)`.
2. **Alice is never authenticated.** Bob has no idea who's on the other end. The "it's Alice" text inside the encrypted message proves nothing, because anyone can run the handshake.
3. **No identity binding.** Bob's signature doesn't name who Bob thinks he's talking to, and the key `k` contains no identities. That opens the door to unknown-key-share attacks once both sides authenticate. **Fix:** include identities in the signed data and the KDF, as in the SIGMA design used by IKE and the TLS 1.3 handshake.
4. **No key confirmation** until application data flows, and **no transcript hash**, so a future version-negotiation field would be downgradeable.

The repaired shape, `Sig_B(g^a ‖ g^b ‖ ID_A)` plus a MAC over identities under the derived key, is essentially **SIGMA** (Krawczyk, 2003).

</details>

---

## 4. Applying this to real protocols in this repo

The corpus (`bun run fetch`; see the project `CLAUDE.md`) includes the specs below. Here's what to focus on in each:

| Spec | What it does | Where to look first |
|---|---|---|
| **Signal X3DH / PQXDH** | Asynchronous key agreement with prekeys; PQXDH adds ML-KEM | Which DHs are computed (`DH1..DH4`), what's in the associated data, what happens if the one-time prekey is missing, and how the KEM ciphertext is bound |
| **Signal Double Ratchet** | Per-message keys with FS and PCS | Skipped-message key storage limits, header handling, and when the DH ratchet step happens |
| **Olm / Megolm (Matrix)** | Olm ≈ Double Ratchet for 1:1; Megolm is a group sender ratchet | Megolm only ratchets *forwards* and has *no* PCS within a session. Check who controls room membership (the server) and how keys are shared |
| **Noise** | A framework of handshake patterns | Pick one pattern (IK or XX) and verify the security properties table in §7 of the spec yourself |
| **TLS 1.3 (RFC 8446)** | Web transport | Key schedule (§7.1), transcript hash, 0-RTT replay caveats (§8) |
| **Apple PQ3** | Hybrid PQ messaging | Compare its rekeying cadence and KEM use with PQXDH |

Suggested first target: **read X3DH end to end and produce all four artefacts.** It's short, well written and carefully designed, which makes it the ideal reference for "what good looks like".

---

## 5. The "five whys" of each field

For every field in every message, ask:

1. **Why is it here?** What attack does it prevent?
2. **Who chooses it?** Can the attacker influence it?
3. **Is it authenticated?** By what key, and in which step?
4. **Is it bound into the key?** Is it in the transcript hash or KDF input?
5. **What happens if I remove it, repeat it, or swap it with one from another session?**

If a field has no good answer to question 1, it's either legacy or a bug. If it fails questions 3–4, you may have a lead.

---

**Previous:** [02 — Primitives](02-primitives-toolbox.md) · **Next:** [04 — Attack patterns](04-attack-patterns.md)
