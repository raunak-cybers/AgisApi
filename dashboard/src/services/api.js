const API_BASE = import.meta.env.VITE_ADMIN_API_URL || '';

function getHeaders() {
  const token = localStorage.getItem('sentinel_token');
  const headers = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export const apiService = {
  async login(username, password) {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (res.ok && data.token) {
      localStorage.setItem('sentinel_token', data.token);
      localStorage.setItem('sentinel_user', JSON.stringify(data.user));
    }
    return data;
  },

  logout() {
    localStorage.removeItem('sentinel_token');
    localStorage.removeItem('sentinel_user');
  },

  getCurrentUser() {
    try {
      const user = localStorage.getItem('sentinel_user');
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },

  async getClients(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/api/clients?${query}`, {
      headers: getHeaders()
    });
    return res.json();
  },

  async getClientTrace(id) {
    const res = await fetch(`${API_BASE}/api/clients/${id}`, {
      headers: getHeaders()
    });
    return res.json();
  },

  async blockClient(id) {
    const res = await fetch(`${API_BASE}/api/clients/${id}/block`, {
      method: 'POST',
      headers: getHeaders()
    });
    return res.json();
  },

  async unblockClient(id) {
    const res = await fetch(`${API_BASE}/api/clients/${id}/unblock`, {
      method: 'POST',
      headers: getHeaders()
    });
    return res.json();
  },

  async getWhitelist() {
    const res = await fetch(`${API_BASE}/api/whitelist`, {
      headers: getHeaders()
    });
    return res.json();
  },

  async createWhitelistEntry(entry) {
    const res = await fetch(`${API_BASE}/api/whitelist`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(entry)
    });
    return res.json();
  },

  async toggleWhitelistEntry(id) {
    const res = await fetch(`${API_BASE}/api/whitelist/${id}/toggle`, {
      method: 'POST',
      headers: getHeaders()
    });
    return res.json();
  },

  async deleteWhitelistEntry(id) {
    const res = await fetch(`${API_BASE}/api/whitelist/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.json();
  },

  async getIncidents(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/api/incidents?${query}`, {
      headers: getHeaders()
    });
    return res.json();
  },

  async getReportsSummary(windowHours = 24) {
    const res = await fetch(`${API_BASE}/api/reports/summary?windowHours=${windowHours}`, {
      headers: getHeaders()
    });
    return res.json();
  },

  async getClusterGraph() {
    const res = await fetch(`${API_BASE}/clusters/graph`, {
      headers: getHeaders()
    });
    return res.json();
  },

  async startSimulation(type, durationSeconds = 15) {
    const res = await fetch(`${API_BASE}/api/simulation/start`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ type, durationSeconds })
    });
    return res.json();
  },

  async stopSimulation() {
    const res = await fetch(`${API_BASE}/api/simulation/stop`, {
      method: 'POST',
      headers: getHeaders()
    });
    return res.json();
  },

  async getSimulationStatus() {
    const res = await fetch(`${API_BASE}/api/simulation/status`, {
      headers: getHeaders()
    });
    return res.json();
  }
};

export default apiService;
