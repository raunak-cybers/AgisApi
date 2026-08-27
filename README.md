# SentinelGate

> **Real-Time API Abuse & Rate-Limit Evasion Detector for Institutional Web Services**  
> Designed for university admissions portals, national result announcement servers, and high-concurrency ticketing platforms.

---

## 🏛️ System Architecture

```
                                  INCOMING TRAFFIC
                                         │
                                         ▼
                     ┌───────────────────────────────────────┐
                     │          SENTINELGATE GATEWAY         │
                     │  (Express Reverse Proxy Middleware)   │
                     └───────────────────┬───────────────────┘
                                         │
                 ┌───────────────────────┴───────────────────────┐
                 │                                               │
                 ▼                                               ▼
   ┌───────────────────────────┐                   ┌───────────────────────────┐
   │    FINGERPRINT ENGINE     │                   │     WHITELIST BYPASS      │
   │  - Canvas / TLS / Header  │                   │  - API Keys / Subnets     │
   │  - Client-Side Hash       │                   │  - Trusted Daemons        │
   └─────────────┬─────────────┘                   └─────────────┬─────────────┘
                 │                                               │ (Bypass)
                 ▼                                               ▼
   ┌───────────────────────────────────────────────────────────────────────────┐
   │                    REAL-TIME DETECTION ENGINE (4-PILLAR)                  │
   │                                                                           │
   │   1. Statistical Burst Anomaly (Z-Score > 2.5 vs EMA Baseline)            │
   │   2. IP & Token Rotation Tracker (Sliding Window Distinct Counts)         │
   │   3. Coordinated Sybil Cluster Graph (Jaccard Similarity >= 0.82)        │
   │   4. Behavioral Timing Entropy (Shannon Entropy & Jitter Variance)        │
   └─────────────────────────────────────┬─────────────────────────────────────┘
                                         │
                                         ▼
   ┌───────────────────────────────────────────────────────────────────────────┐
   │                   GRADUATED ENFORCEMENT & TARPIT PIPELINE                 │
   │                                                                           │
   │   • Risk 0–40   : ALLOWED (Normal proxy forwarding)                       │
   │   • Risk 41–65  : TARPITTED (Dynamic artificial jitter delay: 200–1500ms) │
   │   • Risk 66–84  : CHALLENGED (HTTP 429 Proof-of-Work Challenge)          │
   │   • Risk 85–100 : BLOCKED (HTTP 403 Forbidden + Logged Incident)          │
   └─────────────────────────────────────┬─────────────────────────────────────┘
                                         │
                 ┌───────────────────────┴───────────────────────┐
                 │                                               │ (Allowed / Tarpitted)
                 ▼                                               ▼
   ┌───────────────────────────┐                   ┌───────────────────────────┐
   │     REDIS / POSTGRES      │                   │   PROTECTED UPSTREAM      │
   │   - Sliding Window Keys   │                   │   - Result Query API      │
   │   - Forensics & Profiles  │                   │   - Seat Reservation API  │
   └─────────────┬─────────────┘                   └───────────────────────────┘
                 │
                 ▼
   ┌───────────────────────────────────────────────────────────────────────────┐
   │             ADMIN API & REAL-TIME SOCKET.IO TELEMETRY FEED                │
   │                                                                           │
   │   • React + Vite Dashboard: Live QPS, Blocked Rate, Sybil Graph View      │
   │   • "Why Flagged" Trace Explorer, Whitelist CRUD, CSV/JSON Forensic Export│
   └───────────────────────────────────────────────────────────────────────────┘
```

---

## 🧮 Core Detection Formulas

### 1. Statistical Request-Rate Burst Anomaly (Z-Score)
Identifies sudden uncharacteristic spikes in traffic for an identity relative to its historical running exponential moving average:

$$EMA_t = \alpha \cdot QPS_t + (1 - \alpha) \cdot EMA_{t-1}, \quad \text{where } \alpha = 0.2$$

$$Z = \frac{QPS_t - EMA_t}{\sigma_t + \epsilon}$$

- **Threshold**: $Z > 2.5 \implies \text{Burst Anomaly Flagged}$
- **Burst Score**: $\min(100, \lfloor (Z - 1.0) \times 25 \rfloor)$

---

### 2. IP & Token Rotation Evasion Tracker
Tracks the rate of distinct IP addresses and authorization tokens associated with the same hardware fingerprint inside a sliding time window (default: 30s):

$$\text{Distinct IPs in Window } W = |\{ \text{IP}_i : t_i \in [T - W, T] \}|$$

- **Threshold**: $> 3 \text{ distinct IPs / tokens} \implies \text{Rotation Penalty}$
- **Rotation Score**: $\min(100, (\text{distinct IPs} - 1) \times 30)$

---

### 3. Coordinated Sybil Cluster Graph Detection (Jaccard Similarity)
Detects distributed bot swarms using alternating proxy exit nodes with identical client environments:

$$J(A, B) = \frac{|A \cap B|}{|A \cup B|}$$

- **Threshold**: $J(A, B) \ge 0.82 \implies \text{Graph Edge Formed}$
- Connected components in the graph group nodes into Sybil Swarms with shared cluster penalties.

---

### 4. Behavioral Timing Entropy & Periodicity Analysis
Differentiates between authentic human users (high timing jitter) and automated robotic loops (deterministic inter-request intervals):

$$H(X) = -\sum_{i=1}^{k} P(x_i) \log_2 P(x_i)$$

$$\text{Variance } \sigma^2 = \frac{1}{N} \sum_{i=1}^{N} (\Delta t_i - \mu)^2$$

- **Threshold**: $\sigma^2 < 0.05 \text{ or } H(X) < 1.0 \implies \text{Bot Script Detected}$
- **Entropy Score**: $\min(100, \lfloor (1.0 - \text{Jitter Ratio}) \times 100 \rfloor)$

---

## 📦 Project Structure

```
sentinelgate/
├── admin-api/                 # Administrative REST API + Socket.IO Server
│   ├── src/routes/            # Auth, Clients, Whitelist, Incidents, Reports
│   └── src/sockets/           # Real-time WebSocket broadcasting & metrics ticks
├── dashboard/                 # React 19 + Tailwind CSS Operator Dashboard
│   ├── src/pages/             # LiveMonitor, ClientExplorer, Whitelist, Incidents, Reports
│   ├── src/components/        # TrafficChart, AlertFeed, FingerprintGraphView, Badges
│   └── src/services/          # API & Socket client bridges
├── db/                        # Database Schemas & Seeds
│   ├── init.sql               # PostgreSQL tables, indexes, and constraints
│   └── seed.sql               # Initial seed data for test scenarios
├── demo-backend/              # Simulated Institutional Portal Backends
│   └── src/                   # Student Examination Results & Convocation Ticketing APIs
├── detection-engine/          # Real-time multi-signal analysis microservice
│   ├── src/analyzers/         # burst, rotation, cluster (Sybil), timing entropy, risk scoring
│   ├── src/models/            # ClientProfile, Incident, WhitelistEntry
│   └── src/db/                # Postgres & Redis persistence layers (with memory fallback)
├── docs/                      # Engineering & Detection Documentation
│   ├── ARCHITECTURE.md        # Comprehensive system design specification
│   └── DETECTION_LOGIC.md     # Mathematical formulas & threshold proofs
├── gateway/                   # Express reverse-proxy middleware layer
│   └── src/middleware/        # fingerprinting, telemetry, token bucket, graduated tarpit
├── load-test/                 # Attack & Load Simulation Suite
│   ├── simulateLegitTraffic.js# Scenario 1: Natural human student browsing (100% Allowed)
│   ├── simulateBotBurst.js    # Scenario 2: High-speed scalper burst (Blocked 403)
│   └── simulateIpRotation.js  # Scenario 3: Sybil IP rotation botnet (Cluster Swarm Block)
├── docker-compose.yml         # Full multi-container production orchestrator
└── server.ts                  # Unified development & production runtime entry
```

---

## 🚀 Quickstart & Setup

### Option 1: Docker Compose (Full Production Multi-Container)
```bash
# Clone and spin up all 6 services + Postgres & Redis
docker-compose up --build
```
- **Dashboard UI**: `http://localhost:3000`
- **Gateway Reverse Proxy**: `http://localhost:8000`
- **Detection Engine**: `http://localhost:8001`
- **Admin API**: `http://localhost:8002`
- **Demo Backend**: `http://localhost:8003`

---

### Option 2: Standalone Local / Monorepo Dev Server
```bash
# Install dependencies
npm install

# Start unified dev server (binds on port 3000)
npm run dev
```

---

## 🧪 Running Attack & Validation Scenarios

You can run test scenarios either via CLI or with **one-click** directly inside the Dashboard under the **Live Monitor** tab.

```bash
# Scenario 1: Legitimate human applicant traffic
node load-test/simulateLegitTraffic.js

# Scenario 2: Rapid-fire ticket scalper bot burst
node load-test/simulateBotBurst.js

# Scenario 3: Coordinated Sybil IP & token rotation evasion
node load-test/simulateIpRotation.js
```

---

## 🔒 Security & Admin Credentials
- **Default Username**: `admin`
- **Default Password**: `sentinelgate2026!`
- **JWT Secret**: Configurable via `.env` (`JWT_SECRET`)
- **Default Whitelist Key**: `sk-admissions-partner-vip-2026`
