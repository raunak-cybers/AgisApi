-- SentinelGate PostgreSQL Schema Initialization
-- Defines persistent storage for clients, incidents, whitelist, reports, and admin users.

CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'admin',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS clients (
    id VARCHAR(64) PRIMARY KEY,
    fingerprint_hash VARCHAR(64) UNIQUE NOT NULL,
    ip_address VARCHAR(64) NOT NULL,
    user_agent TEXT,
    header_signature VARCHAR(64),
    status VARCHAR(20) DEFAULT 'monitored',
    risk_score INT DEFAULT 0,
    first_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    total_requests BIGINT DEFAULT 1,
    blocked_requests BIGINT DEFAULT 0,
    ip_history JSONB DEFAULT '[]'::jsonb,
    token_history JSONB DEFAULT '[]'::jsonb,
    behavior_metrics JSONB DEFAULT '{}'::jsonb,
    flag_reasons JSONB DEFAULT '[]'::jsonb,
    cluster_id VARCHAR(64)
);

CREATE INDEX IF NOT EXISTS idx_clients_fingerprint ON clients(fingerprint_hash);
CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);
CREATE INDEX IF NOT EXISTS idx_clients_risk_score ON clients(risk_score);
CREATE INDEX IF NOT EXISTS idx_clients_cluster_id ON clients(cluster_id);

CREATE TABLE IF NOT EXISTS whitelist (
    id SERIAL PRIMARY KEY,
    type VARCHAR(30) NOT NULL, -- 'api_key', 'ip_range', 'fingerprint'
    value VARCHAR(255) NOT NULL,
    description TEXT,
    created_by VARCHAR(100) DEFAULT 'admin',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    CONSTRAINT unique_whitelist_type_value UNIQUE (type, value)
);

CREATE INDEX IF NOT EXISTS idx_whitelist_active ON whitelist(is_active);

CREATE TABLE IF NOT EXISTS incidents (
    id SERIAL PRIMARY KEY,
    client_id VARCHAR(64),
    fingerprint_hash VARCHAR(64) NOT NULL,
    ip_address VARCHAR(64) NOT NULL,
    risk_score INT NOT NULL,
    action_taken VARCHAR(30) NOT NULL, -- 'ALLOWED', 'TARPITTED', 'CHALLENGED', 'BLOCKED'
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    anomaly_signals JSONB NOT NULL,
    cluster_id VARCHAR(64),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_action ON incidents(action_taken);
CREATE INDEX IF NOT EXISTS idx_incidents_fingerprint ON incidents(fingerprint_hash);

CREATE TABLE IF NOT EXISTS reports (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    time_window_start TIMESTAMP WITH TIME ZONE NOT NULL,
    time_window_end TIMESTAMP WITH TIME ZONE NOT NULL,
    total_requests BIGINT NOT NULL,
    blocked_requests BIGINT NOT NULL,
    tarpitted_requests BIGINT NOT NULL,
    flagged_clusters_count INT NOT NULL,
    top_offenders JSONB NOT NULL,
    cluster_breakdown JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
