import { postgresClient, memoryDb } from '../db/postgresClient.js';

export class Incident {
  constructor(data) {
    this.id = data.id || Math.floor(Math.random() * 1000000);
    this.client_id = data.client_id || null;
    this.fingerprint_hash = data.fingerprint_hash;
    this.ip_address = data.ip_address;
    this.risk_score = data.risk_score || 0;
    this.action_taken = data.action_taken; // 'ALLOWED', 'TARPITTED', 'CHALLENGED', 'BLOCKED'
    this.endpoint = data.endpoint;
    this.method = data.method || 'GET';
    this.anomaly_signals = data.anomaly_signals || {};
    this.cluster_id = data.cluster_id || null;
    this.created_at = data.created_at || new Date();
  }

  static async log(data) {
    const incident = new Incident(data);

    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        const query = `
          INSERT INTO incidents (
            client_id, fingerprint_hash, ip_address, risk_score,
            action_taken, endpoint, method, anomaly_signals, cluster_id, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          RETURNING *;
        `;
        const values = [
          incident.client_id,
          incident.fingerprint_hash,
          incident.ip_address,
          incident.risk_score,
          incident.action_taken,
          incident.endpoint,
          incident.method,
          JSON.stringify(incident.anomaly_signals),
          incident.cluster_id,
          incident.created_at
        ];
        const res = await pool.query(query, values);
        if (res.rows.length > 0) {
          incident.id = res.rows[0].id;
        }
        return incident;
      } catch (err) {
        console.error('[DB] Postgres incident log error:', err.message);
      }
    }

    // Memory Store (keep last 500 incidents)
    memoryDb.incidents.unshift({ ...incident });
    if (memoryDb.incidents.length > 500) {
      memoryDb.incidents.pop();
    }
    return incident;
  }

  static async getRecent(limit = 50, action = null) {
    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        let query = 'SELECT * FROM incidents';
        const values = [];
        if (action) {
          query += ' WHERE action_taken = $1';
          values.push(action);
        }
        query += ` ORDER BY created_at DESC LIMIT $${values.length + 1}`;
        values.push(limit);
        const res = await pool.query(query, values);
        return res.rows.map(r => new Incident(r));
      } catch (err) {
        console.error('[DB] Postgres getRecent incidents error:', err.message);
      }
    }

    let list = [...memoryDb.incidents];
    if (action) {
      list = list.filter(i => i.action_taken === action);
    }
    return list.slice(0, limit).map(i => new Incident(i));
  }
}

export default Incident;
