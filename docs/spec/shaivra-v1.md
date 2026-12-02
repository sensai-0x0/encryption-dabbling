# Shaivra v1 — protocol specification (DRAFT)

> **Status:** draft for Gate 0 (`docs/IMPLEMENTATION.md` §3). Written 2026-12-02. Not reviewed, not proven, not implemented.
>
> **Authority:** where this spec and `analysis/YOLO.md` disagree, this spec wins. The deviations from YOLO are listed in §10, each with its reason.
>
> **Reference code:** libsignal at commit `68ba4f58a6c4`, the clone in `research/repos/libsignal`. Every statement about libsignal behaviour below cites a file in `rust/protocol/src/`.

Every property in this document is a **[CLAIM]** until the step named in §9 passes.

---

## 1. Conventions

| Notation | Meaning |
|---|---|
| `∥` | Byte concatenation |
| `u8(x)`, `u64(x)` | Unsigned big-endian integer, 1 or 8 bytes |
| `0^n` | n zero bytes |
| `H(x)` | SHA-256 |
| `HMAC(k, x)` | HMAC-SHA-256 |
| `Extract(salt, ikm)` | HKDF-Extract with SHA-256 (RFC 5869) |
| `Expand(prk, info, L)` | HKDF-Expand with SHA-256, output length L |
| `HKDF(salt, ikm, info, L)` | `Expand(Extract(salt, ikm), info, L)` |
| `⊥` | Absent value |
| A, B | The two parties of one session. Every rule below is stated for A sending to B; the B→A direction is symmetric. |

Each party holds its own copy of the session state. "Fail closed" means: return an error and change no persistent state.

## 2. Label registry (v1)

Every derivation uses exactly one label. Labels are ASCII, with no terminator. Changing one is a breaking change (`rules/rust.md`).

| Label | Used in |
|---|---|
| `shaivra/msg-salt/v1` | §4.2 message-key salt |
| `shaivra/cov-key/v1` | §5.4 covert strand key |
| `shaivra/xc/v1` | §6 cross-lane commitment |
| `shaivra/tip/v1` | §6 transcript hash chains |
| `shaivra/lane-sig/v1` | §5.3 SQIsign-signed message prefix |
| `shaivra/lane-keys/v1` | §5.1 lane-key announcement |
| `shaivra/stego/v1` | §7 stego key |
| `shaivra/payload/v1` | §7 chunk AEAD |
| `shaivra/hedge/v1` | §8 hedged entropy |

## 3. Primitives and sizes

| Role | Primitive | Sizes (bytes) | Source |
|---|---|---|---|
| Covert KEM | Classic McEliece 348864 | pk 261,120 · ct 96 · ss 32 | `research/repos/PQClean/crypto_kem/mceliece348864/clean/api.h` |
| Lane signature | SQIsign `p324_3` | pk 83 · sig 200 | `research/repos/the-sqisign/src/nistapi/p324_3/api.h` |
| KDF / MAC / hash | HKDF, HMAC, SHA-256 | 32-byte outputs | RFC 5869, FIPS 180-4 |
| Chunk AEAD | ChaCha20-Poly1305 | key 32 · nonce 12 · tag 16 | RFC 8439 |
| Erasure code | RaptorQ | parameters in §7.2 | RFC 6330 |

Crate choices follow `docs/IMPLEMENTATION.md` §2 (decisions D3–D6).

---

## 4. Visible lane and the message-key mix (decision: message-key layer)

### 4.1 What stays exactly as libsignal does it

Shaivra does **not** change PQXDH, the Double Ratchet's root and chain keys, or SPQR. For reference, libsignal derives a message's keys as follows:

```
seed      = HMAC(chain_key, 0x01)                      ratchet/keys.rs, ChainKey::message_keys
next_ck   = HMAC(chain_key, 0x02)                      ratchet/keys.rs, ChainKey::next_chain_key
k_spqr    = SPQR per-message key, or ⊥                 triple_ratchet.rs (spqr::send / spqr::recv)
okm(80)   = HKDF(salt = k_spqr, ikm = seed,            ratchet/keys.rs, MessageKeys::derive_keys
                 info = "WhisperMessageKeys", L = 80)
cipher_key = okm[0..32], mac_key = okm[32..64], iv = okm[64..80]
```

When `k_spqr = ⊥`, HKDF uses its default salt of 32 zero bytes (RFC 5869 §2.2).

### 4.2 The Shaivra change: one extra step on the salt

Let `k_cov` be the active covert strand key (§5.5), exactly 32 bytes, or ⊥. Let `ep_cov` be its epoch number.

```
s0 = k_spqr if k_spqr ≠ ⊥ else 0^32

if k_cov = ⊥:
    salt = k_spqr                       # byte-identical to libsignal
else:
    salt = HMAC(s0, "shaivra/msg-salt/v1" ∥ u64(ep_cov) ∥ k_cov)

okm(80) = HKDF(salt, ikm = seed, info = "WhisperMessageKeys", L = 80)
```

Everything else about the message (AES-256-CBC, HMAC-SHA256 MAC, wire format) is unchanged from libsignal.

**[CLAIM C1 — monotonicity]:** for every adversarially chosen `k_cov`, the message keys are at least as secret as libsignal's whenever `seed` is secret or `k_spqr` is secret. The argument:
- If `k_spqr` is secret, `salt` is a PRF output keyed by `s0`.
- If only `seed` is secret, `HKDF-Extract(salt, seed)` is HMAC keyed through its message input by `seed`. This is the dual-PRF assumption. `salt` is chosen independently of `seed`, because the adversary does not know `seed`.

**[CLAIM C2 — added strand]:** if `seed` and `k_spqr` are both known to the adversary but `k_cov` is secret, the message keys are pseudorandom. HMAC keyed by a known `s0` is a PRF through its message input, by the dual-PRF assumption. The resulting secret `salt` then keys the HKDF-Extract.

**Trade-off of this decision:** the covert strand protects message keys only while a covert key is active and secret. Unlike root-key mixing, it does not heal the Double Ratchet's root chain.

### 4.3 Agreeing which `k_cov` protects a message (no new header field)

A visible field carrying `ep_cov` would reveal that the covert lane exists (attacker A3). Instead, the receiver uses **bounded trial decryption** against libsignal's existing message MAC.

Each party keeps, per direction:
- `active`: the covert key in use, or ⊥ before the first covert epoch completes;
- `pending`: at most one newer key, not yet in use (§5.5).

The sender protects every message with `active`. The receiver tries, in order, `active` and then `pending` (when present). The first candidate whose MAC verifies is accepted. If it is `pending`, `pending` becomes `active`. If no candidate verifies, the message fails closed.

**No downgrade.** Once a direction has a non-⊥ `active` key, the receiver never accepts that direction's messages under `k_cov = ⊥` again. Otherwise an attacker holding stolen `seed` and `k_spqr` values could forge messages by stripping the covert strand.

The MAC check runs at most twice per message. **[CLAIM C3]:** trial decryption adds no distinguishing signal visible on the wire. The ciphertext format is unchanged, and only the key inputs differ.

---

## 5. Covert lane

### 5.1 Lane keys (once per rotation period)

Each party X generates, per rotation period `r` (a u64 counter):
- a McEliece 348864 key pair `(pk_mce_X, sk_mce_X)`;
- a SQIsign key pair `(pk_sq_X, sk_sq_X)`;
- a 32-byte `rotation_secret_X` from the hedged generator (§8).

X announces these keys as an ordinary application message *inside the established visible session*:

```
lane_keys = "shaivra/lane-keys/v1" ∥ u64(r) ∥ pk_mce_X(261,120) ∥ pk_sq_X(83) ∥ rotation_secret_X(32)
```

Its authenticity is exactly that of the visible session. That session's identity authentication is classical: libsignal identities are X25519 keys, and the PQXDH spec states its authentication is not quantum-secure. See §10, deviation D-3.

### 5.2 Covert epochs (direction A→B)

The epoch counter `ep_cov` starts at 1 for each rotation and increases by 1 per epoch. Epochs are strictly ordered. A receiver ignores any epoch number ≤ its last accepted one.

### 5.3 Epoch payload (336 bytes before chunking)

```
(ct, ss)  = McEliece.Encaps(pk_mce_B)                  ct: 96 B, ss: 32 B
xc        = §6, computed at send time                  32 B
body      = u64(ep_cov) ∥ ct ∥ xc                      136 B
sig       = SQIsign.Sign(sk_sq_A, "shaivra/lane-sig/v1" ∥ u64(r) ∥ body)   200 B
payload   = body ∥ sig                                 336 B
```

The receiver checks, in this order, and fails closed (discarding the epoch) on any failure:
1. the epoch number is greater than its last accepted one;
2. the signature verifies under `pk_sq_A` for rotation `r`;
3. `ss = McEliece.Decaps(sk_mce_B, ct)`;
4. `xc` passes §6.

### 5.4 Covert strand key

```
k_cov = HKDF(salt = rotation_secret_A ∥ rotation_secret_B,
             ikm  = ss,
             info = "shaivra/cov-key/v1" ∥ u64(r) ∥ u64(ep_cov) ∥ u8(direction),
             L    = 32)
```

`direction` is `0x00` for A→B and `0x01` for B→A. The salt is ordered by role: initiator's secret first.

### 5.5 Activation

- The **receiver** of epoch e stores `k_cov(e)` as `pending` for messages it *sends*. It switches its sending key to it immediately. Its peer, the epoch's sender, already knows the key and finds it by trial decryption (§4.3).
- The **sender** of epoch e stores `k_cov(e)` as `pending` for messages it *receives*. It starts sending under it only once it has received one message from the peer that verified under it.

**[CLAIM C4]:** under message loss and reordering, the two sides never disagree on more than one key per direction. With bounded trial decryption this is enough for liveness. Tested by the Step 3 property tests.

---

## 6. Cross-lane commitment and clone tripwire

Each direction keeps two hash chains:

```
tip_vis(0) = 0^32
tip_vis(n) = H("shaivra/tip/v1" ∥ tip_vis(n−1) ∥ H(ciphertext_n))   over that direction's visible messages, in sender order
tip_cov(e) = H("shaivra/tip/v1" ∥ tip_cov(e−1) ∥ H(payload_e))      over that direction's covert payloads
```

When A creates epoch e, it commits to both visible directions as it sees them:

```
xc = H("shaivra/xc/v1" ∥ u64(n_AB) ∥ tip_AB(n_AB) ∥ u64(n_BA) ∥ tip_BA(n_BA) ∥ u64(e−1) ∥ tip_cov(e−1))
```

Here `n_AB` is the number of messages A has sent to B, and `n_BA` the number A has received from B, counted only up to the first gap.

B recomputes `xc` from its own records at the same counts, and compares in constant time:
- **match:** the epoch is confirmed;
- **mismatch:** raise `CLONE_SUSPECTED` and require full re-initialisation of the session;
- **count not yet reached** (messages still in flight): buffer the epoch and re-check later. This is never a mismatch.

**[CLAIM C5]:** a clone of A that sends even one visible message to B makes B's received A→B chain diverge from honest A's sent chain. Honest A's next covert epoch then mismatches at B. A clone that only reads is not detected, and neither is one that suppresses every honest covert epoch. Escaping detection by forging epochs requires `sk_sq_A` (which is in state) *and* the ability to embed in the carrier (§7).

**[CLAIM C6]:** under loss and reordering alone, the tripwire never fires.

---

## 7. Stego carrier

### 7.1 Stego key

```
K_stego = HKDF(salt = rotation_secret_A ∥ rotation_secret_B,
               ikm  = twin_share (32 B) if present, else 0^32,
               info = "shaivra/stego/v1" ∥ u64(r),
               L    = 32)
```

`twin_share` must be a secret **shared by both devices**, for example a key from twin optical PUFs (2607.04936). A local-only PUF response cannot be used here, because the peer cannot compute it (§10, deviation D-2). Without a twin share, an attacker holding stolen session state can derive `K_stego` and decode the carrier.

### 7.2 Chunks

1. Encrypt each epoch payload: `ChaCha20-Poly1305(key = HKDF(K_stego, ∅, "shaivra/payload/v1" ∥ u64(ep_cov), 32), nonce = 0^12, aad = u64(r) ∥ u64(ep_cov))`. The nonce can be fixed because every key is used exactly once.
2. Split the resulting 352-byte ciphertext (336 + 16) into RaptorQ source symbols of size `T`, and emit repair symbols.
3. `T` and the repair overhead are **parameters**, fixed at Gate 2 from the measured carrier capacity and loss rate. They are not part of the byte layout.

4. Each embedded chunk is fully encrypted, so the bits handed to the stego encoder are pseudorandom:
   ```
   k_chunk = HKDF(K_stego, ∅, "shaivra/payload/v1" ∥ "chunk", 32)
   nonce   = 12 fresh bytes from §8
   chunk   = nonce ∥ ChaCha20-Poly1305(k_chunk, nonce, aad = u64(r), pt = u64(ep_cov) ∥ RaptorQ packet)
   ```
   Per-chunk overhead is 12 + 16 + 8 = 36 bytes, which Gate 2 must budget for. A random 96-bit nonce is safe at the expected volume (a few hundred chunks per rotation). Every byte the stego encoder receives is a nonce or AEAD ciphertext, so no plaintext header is exposed.

### 7.3 Embedding

Embedding uses a keyed provably-secure stego scheme over the pinned model:
- white-box list decoding (2604.21394) if Gate 2a passes;
- otherwise feedback coding (2609.24994).

The stego scheme's key is `HKDF(K_stego, ∅, "shaivra/stego/v1" ∥ "embed", 32)`.

---

## 8. Hedged entropy (decision: option b)

```
k_int = Extract(salt = "shaivra/hedge/v1", ikm = HKDF(state_key, ∅, "shaivra/hedge/v1" ∥ "state", 32) ∥ device_share)
r     = Expand(Extract(salt = k_int, ikm = OS_RNG(32)), info = "shaivra/hedge/v1" ∥ purpose, L)
```

- `state_key` is a 32-byte secret from the session state.
- `device_share` is a **local** device secret: a PUF response, or a TEE-sealed secret.
- `purpose` is an ASCII tag for the draw, for example `"mce-encaps"`.

Every random draw in §5 goes through this construction.

**[CLAIM C7]:** `r` is pseudorandom if *either* the OS RNG is healthy, *or* `device_share` is secret and unseen by any RNG subversion. If the OS RNG fails a health check, the session fails closed.

---

## 9. Claims register

| Claim | Statement (short) | Tested at |
|---|---|---|
| C1 | An adversarial `k_cov` cannot weaken message keys | Gate 1 (Tamarin L1–L2 + computational write-up) |
| C2 | A secret `k_cov` alone protects message keys | Gate 1 (computational write-up) |
| C3 | Trial decryption leaves no wire signal | Gate 7 (carrier statistics on visible traffic) |
| C4 | At most one key of disagreement per direction; liveness | Gate 3 (property tests) |
| C5 | A sending clone is detected within one covert epoch | Gate 6 (clone simulation) |
| C6 | The tripwire never fires under loss or reordering | Gate 6 (property tests) |
| C7 | The hedged generator is safe if the OS RNG is healthy or the device share is secret | Gate 5 (fault injection) |
| C8 | The carrier is undetectable: stego gap ≤ ε | Gate 7 |

## 10. Deviations from `analysis/YOLO.md`

| # | YOLO says | v1 says | Why |
|---|---|---|---|
| D-1 | Combine all strands into the root key (§4) | Mix `k_cov` into the message-key salt (§4.2) | Lead decision 2026-12-02. libsignal mixes SPQR at the message-key layer (`ratchet/keys.rs`). This keeps the Triple Ratchet unchanged, as `goal.md` requires. |
| D-2 | `K_stego = HKDF(root_k ∥ PUF_share, …)` (§3.2) | A rotation secret, plus an optional **shared** twin-PUF secret (§7.1) | The peer cannot compute a local PUF response. `root_k` changes faster than a multi-day covert epoch completes. |
| D-3 | The McEliece public key is "authenticated with ML-DSA" (§3.1) | Sent inside the visible session; inherits its classical authentication (§5.1) | Signal identities are X25519 keys, so there is no ML-DSA identity key to verify against. A PQ-authenticated binding needs a PQ identity, which is out of scope for v1. |
| D-4 | `Ext_s(OS_RNG ∥ state ∥ PUF)` with a public seed (§5) | Option (b) construction (§8) | A public seed lets a subverted RNG bias the output (IMPLEMENTATION §8.3). |
| D-5 | `xc = H(visible_tip ∥ covert_tip)` (§3.3) | Per-direction chains, with counts in `xc` (§6) | Without counts, reordering would cause false alarms. Per-direction chains are ordered by the sender, so both sides agree on them. |

## 11. Out of scope for v1

- Groups (YOLO §7).
- The CLI's session state-file format. That is defined at Step 8 (IMPLEMENTATION §11).
- Post-quantum identity authentication.
- Quantum upgrade slots.
- Rotation scheduling policy.
