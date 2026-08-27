import pg from 'pg';
import { config } from '../config.js';

const { Pool } = pg;

let pool = null;
let isConnected = false;

// Robust in-memory storage fallback for standalone / preview environments
export const memoryDb = {
  admin_users: [
    {
      id: 1,
      username: 'admin',
      password_hash: '$2a$10$1P2WfE5865Q9kM/Z8Z/4g.W.P438wXz4eG9hR18NnU0zZcWb6O3uO', // sentinelgate2026!
      role: 'admin',
      created_at: new Date()
    }
  ],
  clients: new Map([
    ['cli_legit_001', {
      id: 'cli_legit_001',
      fingerprint_hash: 'fp_a94f82c310b8d7e6',
      ip_address: '198.51.100.42',
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      header_signature: 'sig_std_chrome_win',
      status: 'monitored',
      risk_score: 5,
      first_seen_at: new Date(Date.now() - 3600000),
      last_seen_at: new Date(),
      total_requests: 142,
      blocked_requests: 0,
      ip_history: ['198.51.100.42'],
      token_history: ['sess_student_4421'],
      behavior_metrics: { meanIntervalMs: 1420, timingEntropy: 0.85, burstZScore: 0.3 },
      flag_reasons: [],
      cluster_id: null
    }],
    ['cli_burst_bot_002', {
      id: 'cli_burst_bot_002',
      fingerprint_hash: 'fp_7f3b8901c54e2d31',
      ip_address: '203.0.113.88',
      user_agent: 'Python-urllib/3.11',
      header_signature: 'sig_raw_python',
      status: 'blocked',
      risk_score: 92,
      first_seen_at: new Date(Date.now() - 1800000),
      last_seen_at: new Date(),
      total_requests: 3420,
      blocked_requests: 3180,
      ip_history: ['203.0.113.88'],
      token_history: ['tok_guest_unauth'],
      behavior_metrics: { meanIntervalMs: 18, timingEntropy: 0.02, burstZScore: 6.8 },
      flag_reasons: ['High QPS burst spike (Z-score: 6.8)', 'Zero inter-request jitter (CV: 0.01)', 'Raw script User-Agent signature'],
      cluster_id: 'cluster_burst_alpha'
    }],
    ['cli_sybil_node_003', {
      id: 'cli_sybil_node_003',
      fingerprint_hash: 'fp_3c2d1e0f9a8b7c6d',
      ip_address: '185.220.101.5',
      user_agent: 'Mozilla/5.0 (X11; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/119.0',
      header_signature: 'sig_firefox_tor_node',
      status: 'flagged',
      risk_score: 78,
      first_seen_at: new Date(Date.now() - 7200000),
      last_seen_at: new Date(),
      total_requests: 890,
      blocked_requests: 420,
      ip_history: ['185.220.101.5', '185.220.101.12', '185.220.101.44', '185.220.101.99'],
      token_history: ['tok_auto_scrape_1', 'tok_auto_scrape_2'],
      behavior_metrics: { meanIntervalMs: 210, timingEntropy: 0.31, burstZScore: 2.9 },
      flag_reasons: ['Coordinated IP rotation across 4 exit nodes in 30s', 'Sybil cluster graph similarity > 0.94'],
      cluster_id: 'cluster_tor_sybil_99'
    }]
  ]),
  whitelist: [
    {
      id: 1,
      type: 'api_key',
      value: 'sk-sentinel-partner-institution-999',
      description: 'National Admissions Portal Partner Key',
      created_by: 'admin',
      created_at: new Date(),
      is_active: true
    },
    {
      id: 2,
      type: 'ip_range',
      value: '10.0.0.0/8',
      description: 'Internal Campus Subnet Gateway',
      created_by: 'admin',
      created_at: new Date(),
      is_active: true
    },
    {
      id: 3,
      type: 'ip_range',
      value: '192.168.1.0/24',
      description: 'Institutional Admin Office Network',
      created_by: 'admin',
      created_at: new Date(),
      is_active: true
    },
    {
      id: 4,
      type: 'fingerprint',
      value: 'fp_trusted_monitoring_daemon_01',
      description: 'Official Healthcheck & Observability Daemon',
      created_by: 'admin',
      created_at: new Date(),
      is_active: true
    }
  ],
  incidents: [
    {
      id: 1,
      client_id: 'cli_burst_bot_002',
      fingerprint_hash: 'fp_7f3b8901c54e2d31',
      ip_address: '203.0.113.88',
      risk_score: 92,
      action_taken: 'BLOCKED',
      endpoint: '/api/tickets/reserve',
      method: 'POST',
      anomaly_signals: {
        burstScore: 95,
        rotationScore: 10,
        clusterScore: 40,
        entropyScore: 92,
        reasons: ['Burst QPS exceeded 40 req/s', 'Zero timing jitter detected']
      },
      cluster_id: 'cluster_burst_alpha',
      created_at: new Date(Date.now() - 60000)
    },
    {
      id: 2,
      client_id: 'cli_sybil_node_003',
      fingerprint_hash: 'fp_3c2d1e0f9a8b7c6d',
      ip_address: '185.220.101.44',
      risk_score: 78,
      action_taken: 'TARPITTED',
      endpoint: '/api/results/query',
      method: 'GET',
      anomaly_signals: {
        burstScore: 45,
        rotationScore: 88,
        clusterScore: 85,
        entropyScore: 50,
        reasons: ['Rotating IP pool detected with identical header vector']
      },
      cluster_id: 'cluster_tor_sybil_99',
      created_at: new Date(Date.now() - 120000)
    }
  ],
  reports: []
};

try {
  pool = new Pool({
    connectionString: config.databaseUrl,
    connectionTimeoutMillis: 2000
  });

  pool.on('error', () => {
    isConnected = false;
  });

  pool.connect().then((client) => {
    isConnected = true;
    console.log('[PostgreSQL] Connected to SentinelGate database');
    client.release();
  }).catch(() => {
    isConnected = false;
  });
} catch (e) {
  isConnected = false;
}

export const postgresClient = {
  isAvailable: () => isConnected,
  getPool: () => pool,
  getMemoryDb: () => memoryDb
};

export default postgresClient;
