# SentinelGate Load Test & Attack Simulator Suite

This directory contains automated stress and attack simulation scripts designed to validate the SentinelGate reverse proxy, detection engine analyzers, and real-time dashboard.

---

## Available Test Scenarios

### 1. Legitimate Student Traffic (`simulateLegitTraffic.js`)
- **Profile**: Emulates authentic human applicants querying the university results portal and reserving seats with natural human pauses (600ms–2000ms), standard Chrome browser signatures, and single IP continuity.
- **Expected Outcome**: Risk score stays under 15, `100% ALLOWED`, zero false-positive blocks.
- **Run**:
  ```bash
  node load-test/simulateLegitTraffic.js
  ```

### 2. Rapid-Fire Bot Burst Scalper (`simulateBotBurst.js`)
- **Profile**: Emulates an aggressive scalper script launching 40–80 requests/second with identical payload and near-zero timing jitter to hoard tickets.
- **Expected Outcome**: Triggers statistical Z-score burst anomaly ($Z > 4.5$) and timing entropy analyzer, initiating dynamic tarpitting and hard HTTP 403 blocks within 2–3 seconds.
- **Run**:
  ```bash
  node load-test/simulateBotBurst.js
  ```

### 3. Sybil Coordinated IP & Token Rotation (`simulateIpRotation.js`)
- **Profile**: Emulates an evasive botnet cycling through 12+ residential proxy IPs and alternating bearer tokens while maintaining the same underlying hardware/header fingerprint.
- **Expected Outcome**: `rotationDetector.js` and `fingerprintCluster.js` identify the graph-connected swarm, clustering the identities together and elevating the composite risk score to trigger graduated tarpitting and blocking.
- **Run**:
  ```bash
  node load-test/simulateIpRotation.js
  ```

---

## One-Click Dashboard Simulator
You can also run all three scenarios directly inside the SentinelGate React Dashboard UI with real-time graphical visualization and live alert tickers under the **Live Monitor** tab!
