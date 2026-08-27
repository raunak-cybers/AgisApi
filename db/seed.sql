-- SentinelGate Initial Seed Data

-- Default Admin User: admin / sentinelgate2026! (bcrypt hash: $2a$10$w38yI... or pre-hashed)
INSERT INTO admin_users (username, password_hash, role)
VALUES ('admin', '$2a$10$1P2WfE5865Q9kM/Z8Z/4g.W.P438wXz4eG9hR18NnU0zZcWb6O3uO', 'admin')
ON CONFLICT (username) DO NOTHING;

-- Initial Whitelist Entries
INSERT INTO whitelist (type, value, description, created_by, is_active)
VALUES 
  ('api_key', 'sk-sentinel-partner-institution-999', 'National Admissions Portal Partner Key', 'admin', TRUE),
  ('ip_range', '10.0.0.0/8', 'Internal Campus Subnet Gateway', 'admin', TRUE),
  ('ip_range', '192.168.1.0/24', 'Institutional Admin Office Network', 'admin', TRUE),
  ('fingerprint', 'fp_trusted_monitoring_daemon_01', 'Official Healthcheck & Observability Daemon', 'admin', TRUE)
ON CONFLICT (type, value) DO NOTHING;

-- Initial Seed Clients
INSERT INTO clients (id, fingerprint_hash, ip_address, user_agent, header_signature, status, risk_score, total_requests, blocked_requests, ip_history, token_history, behavior_metrics, flag_reasons)
VALUES 
  (
    'cli_legit_001',
    'fp_a94f82c310b8d7e6',
    '198.51.100.42',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'sig_std_chrome_win',
    'monitored',
    5,
    142,
    0,
    '["198.51.100.42"]'::jsonb,
    '["sess_student_4421"]'::jsonb,
    '{"meanIntervalMs": 1420, "timingEntropy": 0.85, "burstZScore": 0.3}'::jsonb,
    '[]'::jsonb
  ),
  (
    'cli_burst_bot_002',
    'fp_7f3b8901c54e2d31',
    '203.0.113.88',
    'Python-urllib/3.11',
    'sig_raw_python',
    'blocked',
    92,
    3420,
    3180,
    '["203.0.113.88"]'::jsonb,
    '["tok_guest_unauth"]'::jsonb,
    '{"meanIntervalMs": 18, "timingEntropy": 0.02, "burstZScore": 6.8}'::jsonb,
    '["High QPS burst spike (Z-score: 6.8)", "Zero inter-request jitter (CV: 0.01)", "Raw script User-Agent signature"]'::jsonb
  ),
  (
    'cli_sybil_node_003',
    'fp_3c2d1e0f9a8b7c6d',
    '185.220.101.5',
    'Mozilla/5.0 (X11; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/119.0',
    'sig_firefox_tor_node',
    'flagged',
    78,
    890,
    420,
    '["185.220.101.5", "185.220.101.12", "185.220.101.44", "185.220.101.99"]'::jsonb,
    '["tok_auto_scrape_1", "tok_auto_scrape_2"]'::jsonb,
    '{"meanIntervalMs": 210, "timingEntropy": 0.31, "burstZScore": 2.9}'::jsonb,
    '["Coordinated IP rotation across 4 exit nodes in 30s", "Sybil cluster graph similarity > 0.94"]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;
