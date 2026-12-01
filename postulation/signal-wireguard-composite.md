Research theses
1. Hybrid asynchronous key establishment
Thesis. A new protocol should make hybrid classical-plus-post-quantum key establishment the default for both interactive and asynchronous sessions, rather than treating post-quantum protection as an optional messaging-only extension.

Formal proposition. Let 
𝐾
c
l
K 
cl
​
  be a classical authenticated Diffie-Hellman secret and 
𝐾
p
q
K 
pq
​
  a KEM-derived shared secret. The initial root key should be derived as:

𝑅
𝐾
0
=
H
K
D
F
(
𝐾
c
l
∥
𝐾
p
q
∥
t
r
a
n
s
c
r
i
p
t
)
RK 
0
​
 =HKDF(K 
cl
​
 ∥K 
pq
​
 ∥transcript)
An adversary must break both the classical discrete-log assumption and the underlying lattice assumption to recover 
𝑅
𝐾
0
RK 
0
​
 , assuming sound KEM encapsulation, domain separation, and transcript binding.

Hypothesis. A hybrid asynchronous handshake can preserve Signal-style offline delivery and identity privacy while adding post-quantum resilience, with handshake overhead below a defined deployment budget—for example, under 10 KB additional initial-handshake data and under 25 ms added median setup latency on mainstream mobile hardware.

Required experiments. Measure handshake size, CPU time, battery use, queueing delay, and failure-recovery behavior across 2G-like, residential, data-center, and satellite-network conditions. Compare pure classical, pure PQ, and hybrid modes.

Primary risk. PQ ciphertext and public-key expansion can worsen asynchronous delivery, especially when multiple prekeys must be uploaded or stored. The protocol must distinguish initial PQ protection from per-message PQ ratcheting, which may be too expensive for every message.

Falsification condition. Reject the thesis if hybridization materially reduces message-delivery success, increases prekey-storage requirements beyond operational limits, or cannot be proven secure under a concurrent-session adversary model.

Signal’s PQXDH already establishes the principle of combining classical and post-quantum key agreement, but a successor should generalize that principle across messaging, tunneling, group communication, and device provisioning.

2. Unified ratcheting state machine
Thesis. A single, formally specified ratcheting state machine can serve both message streams and packet streams, provided that packet transport uses bounded-key epochs while asynchronous messaging uses event-driven ratchet steps.

Formal proposition. Define a key-evolution function:

𝑅
𝐾
𝑖
+
1
=
K
D
F
_
R
a
t
c
h
e
t
(
𝑅
𝐾
𝑖
,
t
r
a
n
s
c
r
i
p
t
𝑖
,
d
i
r
e
c
t
i
o
n
)
RK 
i+1
​
 =KDF_Ratchet(RK 
i
​
 ,transcript 
i
​
 ,direction)
For messaging, 
𝑖
i advances with each sent or received message chain. For transport, 
𝑖
i advances on packet counters, time, rekey events, or network-path changes—but never reuses a key/nonce pair.

Hypothesis. A unified ratchet can provide forward secrecy and post-compromise security for messaging while retaining WireGuard-like packet throughput, if packet-mode ratcheting is batched and asynchronous-mode ratcheting is message-driven.

Required experiments. Benchmark throughput, packet loss recovery, out-of-order delivery, handshake storm behavior, memory use, and rekey frequency. Compare against WireGuard-style static transport keys and Signal-style per-message ratchets.

Primary risk. Per-packet ratcheting can create unacceptable CPU and state overhead. Conversely, long-lived packet keys weaken the forward-secrecy story relative to messaging.

Falsification condition. Reject the thesis if the unified design cannot achieve a predefined packet-rate target—e.g., at least 1 million packets per second per core on commodity server hardware—without reducing security properties below the messaging profile’s guarantees.

The Double Ratchet is explicitly designed for message-based key evolution and can integrate with PQXDH; adapting it to high-rate datagrams requires a new bounded-epoch construction rather than a naive per-packet ratchet.

3. Identity-bound minimal handshake
Thesis. A successor should replace implicit trust in long-lived static keys with a compact, privacy-preserving identity-binding layer that supports rotating device keys, revocation, and cross-device continuity.

Formal proposition. Every session transcript must bind:

b
i
n
d
=
𝐻
(
i
d
e
n
t
i
t
y
_
k
e
y
∥
d
e
v
i
c
e
_
k
e
y
∥
e
p
o
c
h
∥
p
o
l
i
c
y
∥
t
r
a
n
s
c
r
i
p
t
)
bind=H(identity_key∥device_key∥epoch∥policy∥transcript)
This prevents a valid session key from being silently attached to an unapproved device, stale identity, or downgraded algorithm set.

Hypothesis. A concise identity-binding record can provide WireGuard-like 1-RTT connection setup while supporting Signal-like multi-device enrollment and revocation, without introducing a globally linkable identifier.

Required experiments. Evaluate revocation propagation delay, offline enrollment, device-loss recovery, privacy leakage under network observation, and resistance to key-substitution attacks.

Primary risk. Identity systems can become tracking systems. The design must separate long-term identity authentication from per-session unlinkability and avoid centralized metadata concentration.

Falsification condition. Reject the thesis if revocation requires real-time centralized coordination, creates a durable cross-service correlation identifier, or allows an adversary to substitute a device key without detection.

WireGuard’s Noise IK pattern authenticates via static keys, which is efficient but less naturally suited to evolving multi-device identities; Signal’s protocol explicitly centers identity-key authentication and asynchronous prekey distribution.

4. Metadata-minimizing transport
Thesis. The protocol should treat metadata—timing, packet size, destination pattern, session lifetime, and delivery receipts—as a first-class security property, not merely an application concern.

Formal proposition. Define a metadata-leakage budget 
𝐿
L for observable network features. A protocol design is acceptable only if, for all adversary observations 
𝑂
O, the advantage of inferring a protected relation 
𝑅
R satisfies:

Pr
⁡
[
𝐴
(
𝑂
)
=
𝑅
]
−
Pr
⁡
[
𝐴
(
𝑂
)
=
𝑅
∣
randomized cover traffic
]
≤
𝜖
Pr[A(O)=R]−Pr[A(O)=R∣randomized cover traffic]≤ϵ
Hypothesis. A transport profile with padding classes, controlled timing jitter, cover traffic, and receiver-controlled acknowledgments can reduce metadata leakage while maintaining practical throughput.

Required experiments. Use traffic-analysis classifiers to measure deanonymization, website-fingerprinting, contact-graph inference, and activity-pattern inference under varying cover-traffic budgets.

Primary risk. Cover traffic consumes bandwidth and battery. Privacy gains must be quantified against realistic adversary models rather than asserted.

Falsification condition. Reject the thesis if a practical adversary achieves statistically significant relationship inference despite the proposed defenses, or if defenses impose unacceptable latency or energy costs.

This is especially important where a WireGuard-like tunnel and Signal-like messaging service share infrastructure: packet timing and message-delivery patterns can reveal more than encrypted payloads.

5. Formal composability across profiles
Thesis. The messaging and transport profiles must be proven secure under a single composability framework, rather than analyzed as unrelated systems that happen to share cryptographic primitives.

Formal proposition. The protocol should satisfy a universal-composability or game-based security definition in which an adversary may concurrently control network timing, compromise ephemeral state, observe metadata, and adaptively corrupt long-term keys—subject to explicitly stated recovery assumptions.

Hypothesis. A modular proof can show that compromise of a transport session does not compromise prior messaging sessions, and compromise of a messaging device does not enable undetected injection into active transport sessions.

Required experiments. Produce machine-checked symbolic models in Tamarin/ProVerif and computational reductions for the KEM, AEAD, KDF, and authentication components. Cross-validate proofs against executable reference code.

Primary risk. Formal proofs often model idealized primitives and omit implementation bugs, side channels, or operational key-management failures.

Falsification condition. Reject the thesis if the proof requires assumptions that do not hold in deployment, such as perfectly reliable message ordering, non-concurrent sessions, or uncompromisable endpoint memory.

WireGuard’s value comes partly from its small, explicit design; a successor should preserve that auditability while adding the more complex asynchronous-session semantics Signal requires.

6. Post-compromise recovery without metadata amplification
Thesis. The protocol should provide automatic post-compromise recovery through periodic authenticated key updates, but should make recovery events indistinguishable from ordinary traffic to a passive network observer.

Formal proposition. Let 
𝐶
C denote a compromised endpoint at time 
𝑡
t. Recovery requires that, after the adversary loses access at 
𝑡
+
Δ
t+Δ, the protocol reaches a state where future messages cannot be decrypted using keys known at 
𝑡
t.

∀
𝑚
>
𝑡
+
Δ
:
Pr
⁡
[
𝐴
𝑡
 decrypts 
𝑚
]
≈
0
∀m>t+Δ:Pr[A 
t
​
  decrypts m]≈0
Hypothesis. A receiver-driven, randomized recovery schedule can restore confidentiality faster than passive waiting while avoiding a conspicuous “healing” traffic signature.

Required experiments. Measure recovery latency, message loss during recovery, detectability of recovery events, and resilience to repeated short compromises.

Primary risk. Automatic recovery can create denial-of-service and rollback vectors if an attacker can force frequent rekeys or replay stale transcripts.

Falsification condition. Reject the thesis if recovery can be triggered or suppressed by an unauthenticated network adversary, or if recovery messages reveal which users or devices were compromised.

7. Quantum-safe group and multiparty sessions
Thesis. A next-generation protocol should include native group key agreement that remains secure and efficient when membership changes, devices rotate, and post-quantum primitives are used.

Formal proposition. A tree-based group ratchet should maintain:

cost
(
member join/leave
)
=
𝑂
(
log
⁡
𝑛
)
cost(member join/leave)=O(logn)
for a group of 
𝑛
n members, while ensuring that a removed member cannot derive future group keys.

Hypothesis. A hybrid tree-based construction can support large dynamic groups with acceptable bandwidth and computation, while preserving forward secrecy and post-compromise security.

Required experiments. Benchmark groups from 2 to 10,000 members under churn rates representative of messaging communities and enterprise networks. Measure bandwidth, computation, convergence time under partition, and state-storage cost.

Primary risk. PQ group cryptography can dramatically increase bandwidth and state. The design may need asymmetric protection: PQ protection for high-value root secrets and efficient symmetric ratcheting for high-frequency messages.

Falsification condition. Reject the thesis if group operations scale linearly in ways that make large groups impractical, or if membership changes create exploitable key-reuse windows.

8. Cryptographic agility without downgrade
Thesis. Algorithm agility should be a protocol-level capability, but only through a monotonic, authenticated negotiation process that prevents silent downgrade to weaker algorithms.

Formal proposition. Every offered algorithm must be signed or authenticated within the handshake transcript. Once negotiated, the selected set must be committed into the session transcript:

c
o
m
m
i
t
=
𝐻
(
o
f
f
e
r
e
d
_
s
u
i
t
e
s
∥
s
e
l
e
c
t
e
d
_
s
u
i
t
e
∥
t
r
a
n
s
c
r
i
p
t
)
commit=H(offered_suites∥selected_suite∥transcript)
Hypothesis. A versioned, transcript-bound negotiation mechanism can enable migration from classical to post-quantum primitives without exposing sessions to downgrade or rollback attacks.

Required experiments. Test adversarial negotiation, stale prekey replay, mixed-version deployments, algorithm deprecation, and emergency revocation.

Primary risk. Flexibility increases attack surface. Unsupported combinations, ambiguous domain separation, and implementation divergence can undermine otherwise sound designs.

Falsification condition. Reject the thesis if any adversary can induce use of a weaker suite without detection, or if negotiation state becomes too complex to audit.

Minimum viable research protocol
A defensible first implementation should include:

Hybrid X25519-plus-ML-KEM initial key establishment.

A transcript-bound Noise-style 1-RTT interactive handshake.

Separate but interoperable messaging and transport ratchets.

Per-direction AEAD nonce management with strict anti-replay controls.

Rotatable device identity keys and privacy-preserving revocation.

A compact control plane for prekey distribution, key transparency, and algorithm negotiation.

Machine-checked protocol models and constant-time reference implementations.

Explicit metadata-leakage and performance budgets.

The research program should aim not for “one protocol to replace Signal and WireGuard,” but for a verified protocol family in which a messaging profile and tunnel profile share a common security contract, key schedule, identity model, and migration path. Signal already demonstrates the value of asynchronous ratcheting and PQXDH; WireGuard demonstrates the value of a minimal, fast Noise-based tunnel; the open problem is secure, efficient unification.
