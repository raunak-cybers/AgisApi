# SentinelGate Detection Logic, Mathematical Models & Thresholds

This document provides explicit formulas, threshold choices, and architectural assumptions powering the SentinelGate multi-signal detection engine.

---

## 1. Multi-Signal Composite Risk Score Formula

The total risk score $S \in [0, 100]$ is calculated dynamically for each client fingerprint on every incoming request:

$$S = \min\left(100, \; w_b S_{\text{burst}} + w_r S_{\text{rotation}} + w_c S_{\text{cluster}} + w_e S_{\text{entropy}} + P_{\text{history}}\right)$$

### Signal Weights:
- **Burst Anomaly ($w_b = 0.30$)**: Detects volume spikes deviating from the client's baseline.
- **IP / Token Rotation ($w_r = 0.25$)**: Detects evasion via proxy networks and cycling auth tokens.
- **Sybil Cluster Similarity ($w_c = 0.25$)**: Identifies coordinated botnets sharing identical device traits.
- **Timing Entropy ($w_e = 0.20$)**: Detects inhuman, unjittered script execution intervals.
- **$P_{\text{history}}$**: Penalty modifier for repeated prior block/challenge incidents ($+15$ to $+30$).

---

## 2. Signal Analyzers & Algorithms

### A. Burst Anomaly Detector (`burstDetector.js`)
- **Metric**: Standardized Z-Score of request frequency within 1-second and 10-second sliding windows against an exponential moving average (EMA) rolling baseline.
- **Formulas**:
  $$\mu_t = \alpha \cdot R_t + (1 - \alpha) \cdot \mu_{t-1}, \quad \alpha = 0.15$$
  $$\sigma_t = \sqrt{\alpha (R_t - \mu_t)^2 + (1 - \alpha) \sigma_{t-1}^2}$$
  $$Z = \frac{R_t - \mu_t}{\max(\sigma_t, 1.0)}$$
- **Scoring Function**:
  $$S_{\text{burst}} = \begin{cases} 
  0 & \text{if } Z < 1.5 \text{ and } R_t < 10 \\
  \min(100, \; (Z - 1.5) \times 25 + R_t \times 2) & \text{if } Z \ge 1.5 \\
  100 & \text{if } R_t \ge 50 \text{ req/sec}
  \end{cases}$$

### B. IP & Token Rotation Detector (`rotationDetector.js`)
- **Metric**: Evasion bots cycle rotating IP proxies (Tor, residential proxies) and temporary authorization tokens to bypass standard IP-based rate limiters.
- **Tracking**: Maintains a 30-second sliding set of distinct IPs ($N_{\text{IP}}$) and tokens ($N_{\text{tok}}$) associated with a single client fingerprint hash.
- **Scoring Function**:
  $$S_{\text{rotation}} = \min\left(100, \; \max\left(0, (N_{\text{IP}} - 1) \times 32 + (N_{\text{tok}} - 1) \times 20\right)\right)$$
- *Assumption*: Legitimate institutional users (campus WiFi, NAT gateways) share an IP across distinct fingerprints, but rarely does a **single browser fingerprint** cycle through $\ge 3$ distinct external IPs in $< 30$ seconds.

### C. Graph-Based Sybil Clustering (`fingerprintCluster.js`)
- **Metric**: Sybil attacks spawn thousands of worker nodes with slightly varying IPs but identical underlying engine fingerprints (header ordering, TLS signature proxy, Accept encoding).
- **Algorithm**:
  1. Computes Jaccard similarity $J(A, B) = \frac{|A \cap B|}{|A \cup B|}$ on header key ordering and normalized attributes.
  2. Constructs an in-memory graph where nodes are clients and an undirected edge is formed if $J(A, B) \ge 0.82$.
  3. Executes Connected Components to detect synchronized clusters.
  4. Swarm size $K_{\text{cluster}}$ and synchronicity $Y \in [0, 1]$ determine risk.
- **Scoring Function**:
  $$S_{\text{cluster}} = \min\left(100, \; \max\left(0, (K_{\text{cluster}} - 2) \times 18 + Y \times 40\right)\right)$$

### D. Timing Entropy & Jitter Scorer (`behaviorScorer.js`)
- **Metric**: Automated scripts execute requests on fixed loop timers (e.g., exactly every 50ms) or pure random uniform intervals without human reading micro-pauses.
- **Algorithm**:
  - Measures inter-arrival intervals $\Delta t = [t_n - t_{n-1}, \ldots]$.
  - Calculates the Coefficient of Variation:
    $$CV = \frac{\sigma_{\Delta t}}{\mu_{\Delta t}}$$
  - Computes Shannon Entropy $H$ across discrete interval bins.
- **Scoring Function**:
  - If $\mu_{\Delta t} < 40\text{ms}$ (superhuman speed) $\implies S_{\text{entropy}} = 95$.
  - If $CV < 0.08$ (robotic unjittered periodicity) $\implies S_{\text{entropy}} = 90$.
  - Normal human browsing ($CV > 0.40$, $\mu_{\Delta t} \in [800\text{ms}, 4000\text{ms}]$) $\implies S_{\text{entropy}} \le 10$.

---

## 3. Enforcement Decision Bands

| Score Range | Action | Description | Token Bucket Refill |
|---|---|---|---|
| **0 – 40** | **ALLOW** | Normal legitimate or low-risk traffic; fast-pathed to protected backend. | 20 tokens/sec (Burst: 60) |
| **41 – 65** | **TARPIT** | Moderate risk or burst. Injects synthetic latency (200ms–1500ms) to throttle concurrency. | 5 tokens/sec (Burst: 15) |
| **66 – 84** | **CHALLENGE** | High risk or suspicious rotation. Returns HTTP 429 Too Many Requests with retry-after header. | 1 token/sec (Burst: 3) |
| **85 – 100** | **BLOCK** | Critical abuse pattern detected (Sybil swarm, raw bot loop). Returns HTTP 403 Forbidden. | 0 tokens/sec (Capacity: 0) |

---

## 4. Whitelist Precedence

If an incoming request matches an active record in the `whitelist` table:
1. Match type `api_key`: `Authorization: Bearer <key>` or `X-API-Key: <key>`.
2. Match type `ip_range`: Client IP within CIDR subnet.
3. Match type `fingerprint`: Explicitly whitelisted device hash.

When matched, $S = 0$ is assigned unconditionally, and dynamic throttling is bypassed completely.
