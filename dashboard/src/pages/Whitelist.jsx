import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Key,
  Globe,
  Fingerprint,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { apiService } from '../services/api.js';

export function Whitelist() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newType, setNewType] = useState('api_key');
  const [newValue, setNewValue] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [feedback, setFeedback] = useState(null);

  const fetchWhitelist = async () => {
    try {
      setLoading(true);
      const res = await apiService.getWhitelist();
      setEntries(res.entries || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWhitelist();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newValue.trim()) return;

    try {
      await apiService.createWhitelistEntry({
        type: newType,
        value: newValue.trim(),
        description: newDesc.trim() || 'Institutional Partner / Exemption'
      });
      setNewValue('');
      setNewDesc('');
      setShowAddModal(false);
      setFeedback({ type: 'success', message: 'Whitelist rule created successfully. Gateway bypass active.' });
      setTimeout(() => setFeedback(null), 4000);
      await fetchWhitelist();
    } catch (err) {
      setFeedback({ type: 'error', message: 'Failed to create whitelist entry: ' + err.message });
    }
  };

  const handleToggle = async (id) => {
    try {
      await apiService.toggleWhitelistEntry(id);
      await fetchWhitelist();
    } catch (err) {
      alert('Error toggling rule: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this whitelist rule?')) return;
    try {
      await apiService.deleteWhitelistEntry(id);
      await fetchWhitelist();
    } catch (err) {
      alert('Error deleting rule: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white uppercase tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#10B981]" />
            Institutional Whitelist &amp; VIP Bypass Rules
          </h2>
          <p className="text-[10px] text-[#64748B] font-mono uppercase tracking-widest mt-1">
            Exempt verified high-volume partners, campus subnets, and monitoring daemons from rate limiting and scoring
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-3.5 py-1.5 rounded-sm bg-[#3B82F6] hover:bg-[#3B82F6]/90 text-white text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" /> Add Whitelist Rule
        </button>
      </div>

      {feedback && (
        <div className={`p-3 rounded-sm text-xs font-mono flex items-center gap-2 border ${
          feedback.type === 'success'
            ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#10B981]'
            : 'bg-[#EF4444]/10 border-[#EF4444]/40 text-[#EF4444]'
        }`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-[#10B981]" /> : <AlertCircle className="w-4 h-4 text-[#EF4444]" />}
          {feedback.message}
        </div>
      )}

      {/* Whitelist Rules Table */}
      <div className="border border-[#1E293B] bg-[#0D1117] overflow-hidden">
        <table className="w-full text-left text-xs text-[#E2E8F0]">
          <thead className="bg-[#161B22] text-[#8B949E] uppercase tracking-wider font-mono text-[10px] border-b border-[#1E293B]">
            <tr>
              <th className="px-4 py-3">Rule Type</th>
              <th className="px-4 py-3">Target Value / Pattern</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created At</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E293B]/60 font-mono text-[11px]">
            {loading ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-[#8B949E]">
                  FETCHING WHITELIST RULES...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-[#8B949E]">
                  NO ACTIVE WHITELIST RULES CONFIGURED.
                </td>
              </tr>
            ) : (
              entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#161B22]/60 transition">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {entry.type === 'api_key' ? (
                        <span className="p-1 rounded-sm bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/30">
                          <Key className="w-3 h-3" />
                        </span>
                      ) : entry.type === 'ip_range' ? (
                        <span className="p-1 rounded-sm bg-[#3B82F6]/20 text-[#3B82F6] border border-[#3B82F6]/30">
                          <Globe className="w-3 h-3" />
                        </span>
                      ) : (
                        <span className="p-1 rounded-sm bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/30">
                          <Fingerprint className="w-3 h-3" />
                        </span>
                      )}
                      <span className="font-bold uppercase text-white">
                        {entry.type.replace('_', ' ')}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-white font-medium">
                    {entry.value}
                  </td>
                  <td className="px-4 py-3 text-[#8B949E]">
                    {entry.description || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleToggle(entry.id)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[10px] font-bold border uppercase transition ${
                        entry.is_active
                          ? 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/40 hover:bg-[#10B981]/30'
                          : 'bg-[#161B22] text-[#64748B] border-[#30363D] hover:text-white'
                      }`}
                    >
                      {entry.is_active ? '[ACTIVE]' : '[DISABLED]'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-[#64748B] text-[10px]">
                    {new Date(entry.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="p-1 text-[#64748B] hover:text-[#EF4444] transition rounded-sm hover:bg-[#EF4444]/10"
                      title="Delete Rule"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Rule Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-[#0B0D11]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#161B22] border border-[#30363D] rounded-sm p-6 max-w-md w-full shadow-2xl space-y-4 font-mono">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              Add Institutional Whitelist Rule
            </h3>

            <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[#8B949E] mb-1 uppercase text-[10px]">Rule Match Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="w-full bg-[#0B0D11] border border-[#30363D] rounded-sm px-3 py-2 text-[#E2E8F0] focus:outline-none focus:border-[#3B82F6]"
                >
                  <option value="api_key">API Key (Bearer / X-API-Key)</option>
                  <option value="ip_range">IP Subnet / CIDR (e.g. 10.0.0.0/8)</option>
                  <option value="fingerprint">Device Fingerprint Hash</option>
                </select>
              </div>

              <div>
                <label className="block text-[#8B949E] mb-1 uppercase text-[10px]">Match Value / Pattern</label>
                <input
                  type="text"
                  required
                  placeholder={
                    newType === 'api_key'
                      ? 'sk-partner-institution-999'
                      : newType === 'ip_range'
                      ? '192.168.1.0/24'
                      : 'fp_trusted_daemon_hash'
                  }
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  className="w-full bg-[#0B0D11] border border-[#30363D] rounded-sm px-3 py-2 text-white focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <label className="block text-[#8B949E] mb-1 uppercase text-[10px]">Description / Organization</label>
                <input
                  type="text"
                  placeholder="e.g. Regional Admissions Council Gateway"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full bg-[#0B0D11] border border-[#30363D] rounded-sm px-3 py-2 text-white focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 rounded-sm bg-[#0B0D11] border border-[#30363D] hover:border-[#64748B] text-[#E2E8F0] uppercase text-[11px] font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-sm bg-[#3B82F6] hover:bg-[#3B82F6]/90 text-white font-bold uppercase text-[11px] transition"
                >
                  Save &amp; Activate Bypass
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Whitelist;

