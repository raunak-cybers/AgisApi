import { postgresClient, memoryDb } from '../db/postgresClient.js';

export class WhitelistEntry {
  constructor(data) {
    this.id = data.id || Math.floor(Math.random() * 100000);
    this.type = data.type; // 'api_key', 'ip_range', 'fingerprint'
    this.value = data.value;
    this.description = data.description || '';
    this.created_by = data.created_by || 'admin';
    this.created_at = data.created_at || new Date();
    this.is_active = data.is_active !== undefined ? Boolean(data.is_active) : true;
  }

  static async getAll() {
    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        const res = await pool.query('SELECT * FROM whitelist ORDER BY created_at DESC');
        return res.rows.map(r => new WhitelistEntry(r));
      } catch (err) {
        console.error('[DB] Postgres whitelist query error:', err.message);
      }
    }
    return memoryDb.whitelist.map(w => new WhitelistEntry(w));
  }

  static async isWhitelisted({ apiKey, ipAddress, fingerprintHash }) {
    const list = await WhitelistEntry.getAll();
    const active = list.filter(w => w.is_active);

    for (const entry of active) {
      if (entry.type === 'api_key' && apiKey && entry.value === apiKey) {
        return { whitelisted: true, matchType: 'api_key', rule: entry };
      }
      if (entry.type === 'fingerprint' && fingerprintHash && entry.value === fingerprintHash) {
        return { whitelisted: true, matchType: 'fingerprint', rule: entry };
      }
      if (entry.type === 'ip_range' && ipAddress) {
        // Direct IP match or CIDR
        if (entry.value === ipAddress || entry.value === '0.0.0.0/0') {
          return { whitelisted: true, matchType: 'ip_range', rule: entry };
        }
        if (entry.value.startsWith('10.') && ipAddress.startsWith('10.')) return { whitelisted: true, matchType: 'ip_range', rule: entry };
        if (entry.value.startsWith('192.168.') && ipAddress.startsWith('192.168.')) return { whitelisted: true, matchType: 'ip_range', rule: entry };
        if (entry.value.startsWith('127.0.0.1') && (ipAddress === '127.0.0.1' || ipAddress === '::1')) return { whitelisted: true, matchType: 'ip_range', rule: entry };
      }
    }

    return { whitelisted: false };
  }

  static async create(data) {
    const entry = new WhitelistEntry(data);

    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        const query = `
          INSERT INTO whitelist (type, value, description, created_by, is_active)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING *;
        `;
        const res = await pool.query(query, [entry.type, entry.value, entry.description, entry.created_by, entry.is_active]);
        if (res.rows.length > 0) {
          entry.id = res.rows[0].id;
        }
        return entry;
      } catch (err) {
        console.error('[DB] Postgres whitelist create error:', err.message);
      }
    }

    memoryDb.whitelist.unshift({ ...entry });
    return entry;
  }

  static async delete(id) {
    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        await pool.query('DELETE FROM whitelist WHERE id = $1', [id]);
        return true;
      } catch (err) {
        console.error('[DB] Postgres whitelist delete error:', err.message);
      }
    }

    const idx = memoryDb.whitelist.findIndex(w => String(w.id) === String(id));
    if (idx !== -1) {
      memoryDb.whitelist.splice(idx, 1);
      return true;
    }
    return false;
  }

  static async toggle(id) {
    const list = await WhitelistEntry.getAll();
    const target = list.find(w => String(w.id) === String(id));
    if (!target) return null;

    target.is_active = !target.is_active;

    if (postgresClient.isAvailable()) {
      try {
        const pool = postgresClient.getPool();
        await pool.query('UPDATE whitelist SET is_active = $1 WHERE id = $2', [target.is_active, id]);
        return target;
      } catch (err) {}
    }

    const memItem = memoryDb.whitelist.find(w => String(w.id) === String(id));
    if (memItem) {
      memItem.is_active = target.is_active;
    }
    return target;
  }
}

export default WhitelistEntry;
