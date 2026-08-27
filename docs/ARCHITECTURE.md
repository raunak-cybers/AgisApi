# SentinelGate Architecture & Data Flow Overview

SentinelGate is an institutional-grade, real-time API abuse and rate-limit evasion detection reverse proxy designed to protect high-stakes web endpoints (university registration portals, national exam result systems, ticket reservation gateways, and public sector APIs).

---

## 1. System Topology & ASCII Architecture

```
                                  [ Incoming Public Traffic ]
                                               │
                                               ▼
                              ┌─────────────────────────────────┐
                              │     SentinelGate Gateway        │
                              │    (Port 8000 / Node Proxy)     │
                              └────────────────┬────────────────┘
                                               │
                       ┌───────────────────────┴───────────────────────┐
                       │ 1. Fingerprint & Signature Extraction         │
                       │ 2. Whitelist Bypass Query                     │
                       │ 3. Real-time Risk Score Evaluation            │
                       │ 4. Dynamic Token Bucket & Graduated Action    │
                       └───────────────────────┬───────────────────────┘
                                               │
               ┌───────────────────────────────┼───────────────────────────────┐
               │                               │                               │
        [ ALLOW (0-40) ]            [ TARPIT (41-65) ]            [ BLOCK (85-100) ]
        [ Fast Proxy   ]            [ Injected Jitter]            [ 403 Forbidden  ]
               │                               │                               │
               ▼                               ▼                               x (Dropped)
      ┌─────────────────┐             ┌─────────────────┐
      │  Demo Backend   │             │  Demo Backend   │
      │   (Port 8003)   │             │   (Port 8003)   │
      └─────────────────┘             └─────────────────┘
               │                               │
               └───────────────┬───────────────┘
                               │
                               ▼
               ┌────────────────────────────────┐
               │    Redis Ingestion Streams     │
               │   (Key-Value / HyperLogLogs)   │
               └────────────────┬───────────────┘
                                │
                                ▼
               ┌────────────────────────────────┐
               │   Detection Engine (Service)   │
               │         (Port 8001)            │
               │  • Burst Anomaly (Z-Score)     │
               │  • IP / Token Rotation Engine  │
               │  • Sybil Cluster Graph Analyser│
               │  • Timing Entropy Jitter Test  │
               └────────────────┬───────────────┘
                                │
               ┌────────────────┴────────────────┐
               │                                 │
               ▼                                 ▼
      ┌──────────────────┐             ┌──────────────────┐
      │ PostgreSQL DB    │             │   Admin API      │
      │ (Persistent Logs,│             │  (Port 8002)     │
      │  Clients, Whitelist)           │  WebSocket Hub   │
      └──────────────────┘             └────────┬─────────┘
                                                │
                                                ▼ (Socket.IO Live Feed)
                                       ┌──────────────────┐
                                       │ React Dashboard  │
                                       │   (Port 3000)    │
                                       └──────────────────┘
```

---

## 2. Microservice Breakdown

| Module | Directory | Responsibility | Primary Tech |
|---|---|---|---|
| **Gateway** | `/gateway` | Intercepts HTTP requests, computes device fingerprint, enforces dynamic rate limit/tarpit/block decisions, proxies allowed traffic to protected upstream APIs. | Express, `http-proxy-middleware`, Redis client |
| **Detection Engine** | `/detection-engine` | Subscribes to telemetry, maintains sliding windows, computes Z-scores, tracks IP/token rotation, builds Sybil graphs, and calculates 0-100 risk scores. | Node.js, Graph Algorithms, Statistical Math |
| **Admin API** | `/admin-api` | Provides REST endpoints for CRUD operations (whitelist, client inspector, incident history, audit reports) and pushes real-time WebSocket events. | Express, Socket.IO, JWT Auth, PG / Memory DB |
| **Dashboard** | `/dashboard` | Modern administrative interface featuring live attack telemetry, interactive traffic graphs, Sybil cluster visualizer, client trace inspector, and attack simulation suite. | React 19, Tailwind CSS, Recharts, Lucide |
| **Demo Backend** | `/demo-backend` | Simulated institutional target service exposing high-value endpoints (`/api/results/query`, `/api/tickets/reserve`). | Express.js |
| **Load Test Suite** | `/load-test` | Automated stress testing scripts simulating legitimate users, burst spikes, and coordinated Sybil IP rotation attacks. | Node.js HTTP clients |

---

## 3. Request Lifecycle

1. **Interception**: Client sends an HTTP request to `http://gateway:8000/api/results/query`.
2. **Fingerprinting**: `fingerprint.js` extracts User-Agent, Accept headers, Sec-Ch-Ua, header ordering sequence, and authorization tokens into a 64-char SHA-256 fingerprint ID.
3. **Whitelist Evaluation**: Checks if client API Key, IP subnet (CIDR), or Fingerprint is active on the Whitelist. If matched, bypasses all throttling with Risk Score = 0.
4. **Scoring & Rate Limiting**:
   - `rateLimiter.js` checks the dynamic token bucket keyed by fingerprint.
   - Refill rate and capacity are scaled dynamically by the current Risk Score.
5. **Graduated Enforcement**:
   - `0 - 40` **ALLOW**: Forwarded immediately to `demo-backend`.
   - `41 - 65` **TARPIT**: Server injects calculated asynchronous latency (200ms–1500ms) to consume bot socket pools while allowing human users through.
   - `66 - 84` **CHALLENGE**: Returns HTTP 429 / 403 Verification Required with backoff headers.
   - `85 - 100` **HARD BLOCK**: Drops request immediately with HTTP 403 Forbidden.
6. **Telemetry & Live Broadcasting**: Every transaction is logged and dispatched to the Admin API WebSocket feed for instant visualization on the React Dashboard.
