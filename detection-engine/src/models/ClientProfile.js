import { postgresClient, memoryDb } from '../db/postgresClient.js';

export class ClientProfile {
  constructor(data) {
    this.id = data.id || `cli_${Math.random().toString(36).substring(2, 10)}`;
    this.fingerprint_hash = data.fingerprint_hash;
    this.ip_address = data.ip_address;
    this.user_agent = data.user_agent || '';
    this.header_signature = data.header_signature || '';
    this.status = data.status || 'monitored'; // 'monitored', 'flagged', 'tarpitted', 'challenged', 'blocked'
    this.risk_score = data.risk_score || 0;
    this.first_seen_at = data.first_seen_at || new Date();
    this.last_seen_at = data.last_seen_at || new Date();
    this.total_requests = Number(data.total_requests) || 1;
    this.blocked_requests = Number(data.blocked_requests) || 0;
    this.ip_history = Array.isArray(data.ip_history) ? data.ip_history : [];
    this.token_history = Array.isArray(data.token_history) ? data.token_history : [];
    this.behavior_metrics = data.behavior_metrics || {};
    this.flag_reasons = Array.isArray(data.flag_reasons) ? data.flag_reasons : [];
    this.cluster_id = data.cluster_id || null;
  }

  static async findByFingerprint(fingerprintHash) {
    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        const res = await pool.query('SELECT * FROM clients WHERE fingerprint_hash = $1', [fingerprintHash]);
        if (res.rows.length > 0) {
          return new ClientProfile(res.rows[0]);
        }
      } catch (err) {
        console.error('[DB] Postgres query error in findByFingerprint:', err.message);
      }
    }

    // Memory fallback
    for (const client of memoryDb.clients.values()) {
      if (client.fingerprint_hash === fingerprintHash) {
        return new ClientProfile(client);
      }
    }
    return null;
  }

  static async findById(id) {
    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        const res = await pool.query('SELECT * FROM clients WHERE id = $1', [id]);
        if (res.rows.length > 0) {
          return new ClientProfile(res.rows[0]);
        }
      } catch (err) {
        console.error('[DB] Postgres query error in findById:', err.message);
      }
    }

    const client = memoryDb.clients.get(id);
    return client ? new ClientProfile(client) : null;
  }

  static async getAll(limit = 100) {
    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        const res = await pool.query('SELECT * FROM clients ORDER BY risk_score DESC, last_seen_at DESC LIMIT $1', [limit]);
        return res.rows.map(r => new ClientProfile(r));
      } catch (err) {
        console.error('[DB] Postgres query error in getAll:', err.message);
      }
    }

    return Array.from(memoryDb.clients.values())
      .sort((a, b) => b.risk_score - a.risk_score)
      .slice(0, limit)
      .map(c => new ClientProfile(c));
  }

  async save() {
    this.last_seen_at = new Date();

    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        const query = `
          INSERT INTO clients (
            id, fingerprint_hash, ip_address, user_agent, header_signature,
            status, risk_score, first_seen_at, last_seen_at, total_requests,
            blocked_requests, ip_history, token_history, behavior_metrics, flag_reasons, cluster_id
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
          ON CONFLICT (fingerprint_hash) DO UPDATE SET
            ip_address = EXCLUDED.ip_address,
            user_agent = EXCLUDED.user_agent,
            header_signature = EXCLUDED.header_signature,
            status = EXCLUDED.status,
            risk_score = EXCLUDED.risk_score,
            last_seen_at = EXCLUDED.last_seen_at,
            total_requests = EXCLUDED.total_requests,
            blocked_requests = EXCLUDED.blocked_requests,
            ip_history = EXCLUDED.ip_history,
            token_history = EXCLUDED.token_history,
            behavior_metrics = EXCLUDED.behavior_metrics,
            flag_reasons = EXCLUDED.flag_reasons,
            cluster_id = EXCLUDED.cluster_id
          RETURNING *;
        `;
        const values = [
          this.id,
          this.fingerprint_hash,
          this.ip_address,
          this.user_agent,
          this.header_signature,
          this.status,
          this.risk_score,
          this.first_seen_at,
          this.last_seen_at,
          this.total_requests,
          this.blocked_requests,
          JSON.stringify(this.ip_history),
          JSON.stringify(this.token_history),
          JSON.stringify(this.behavior_metrics),
          JSON.stringify(this.flag_reasons),
          this.cluster_id
        ];
        await pool.query(query, values);
        return this;
      } catch (err) {
        console.error('[DB] Postgres save error:', err.message);
      }
    }

    // Memory Store
    memoryDb.clients.set(this.id, { ...this });
    return this;
  }
}

export default ClientProfile;
