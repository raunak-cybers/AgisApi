import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  ShieldAlert,
  ShieldCheck,
  Ban,
  Clock,
  ExternalLink,
  ChevronRight,
  X,
  Zap,
  Activity,
  Layers,
  Fingerprint
} from 'lucide-react';
import { RiskScoreBadge } from '../components/RiskScoreBadge.jsx';
import { apiService } from '../services/api.js';

export function ClientExplorer({ initialSearch = '', onAddToWhitelist }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedClient, setSelectedClient] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const res = await apiService.getClients({
        search,
        status: statusFilter,
        limit: 100
      });
      setClients(res.clients || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [search, statusFilter]);

  const handleBlock = async (id) => {
    try {
      setActionLoading(true);
      const res = await apiService.blockClient(id);
      if (res.client) {
        setSelectedClient(res.client);
      }
      await fetchClients();
    } catch (e) {
      alert('Error blocking client: ' + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnblock = async (id) => {
    try {
      setActionLoading(true);
      const res = await apiService.unblockClient(id);
      if (res.client) {
        setSelectedClient(res.client);
      }
      await fetchClients();
    } catch (e) {
      alert('Error unblocking client: ' + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white uppercase tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-[#3B82F6]" /> Client Intelligence &amp; Forensic Explorer
          </h2>
          <p className="text-[10px] text-[#64748B] font-mono uppercase tracking-widest mt-1">
            Search, inspect multi-signal risk telemetry, and audit device fingerprint histories
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search IP, Fingerprint, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-[#161B22] border border-[#30363D] rounded-sm text-xs font-mono text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#3B82F6] w-56"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#161B22] border border-[#30363D] rounded-sm px-3 py-1.5 text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#3B82F6]"
          >
            <option value="all">STATUS: ALL</option>
            <option value="monitored">STATUS: NOMINAL</option>
            <option value="flagged">STATUS: FLAGGED</option>
            <option value="blocked">STATUS: BLOCKED</option>
          </select>
        </div>
      </div>

      {/* Main Grid: Table & Inspector Modal/Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`${selectedClient ? 'lg:col-span-2' : 'lg:col-span-3'} border border-[#1E293B] bg-[#0D1117] overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#E2E8F0]">
              <thead className="bg-[#161B22] text-[#8B949E] uppercase tracking-wider font-mono text-[10px] border-b border-[#1E293B]">
                <tr>
                  <th className="px-4 py-3">Client / Fingerprint</th>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Risk Score</th>
                  <th className="px-4 py-3">Total / Blocked</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Seen</th>
                  <th className="px-4 py-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]/60 font-mono text-[11px]">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-[#8B949E]">
                      FETCHING CLIENT PROFILES...
                    </td>
                  </tr>
                ) : clients.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-[#8B949E]">
                      NO CLIENT PROFILES MATCHING FILTER CRITERIA.
                    </td>
                  </tr>
                ) : (
                  clients.map((client) => {
                    const isSelected = selectedClient?.id === client.id;
                    return (
                      <tr
                        key={client.id}
                        onClick={() => setSelectedClient(client)}
                        className={`transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#161B22] border-l-2 border-[#3B82F6]'
                            : 'hover:bg-[#161B22]/60'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Fingerprint className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                            <div>
                              <div className="font-bold text-white">{client.id}</div>
                              <div className="text-[10px] text-[#64748B]">{client.fingerprint_hash.substring(0, 16)}...</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#E2E8F0]">
                          {client.ip_address}
                          {client.ip_history?.length > 1 && (
                            <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded-sm bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/30 font-bold">
                              {client.ip_history.length} IPs
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <RiskScoreBadge score={client.risk_score} showAction={false} />
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-white">{client.total_requests}</span> /{' '}
                          <span className="text-[#EF4444] font-bold">{client.blocked_requests}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider ${
                            client.status === 'blocked'
                              ? 'bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/30'
                              : client.status === 'flagged'
                              ? 'bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/30'
                              : 'bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/30'
                          }`}>
                            [{client.status}]
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#64748B] text-[10px]">
                          {new Date(client.last_seen_at).toLocaleTimeString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <ChevronRight className="w-3.5 h-3.5 text-[#64748B] inline-block" />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Client "Why Flagged" Trace Drawer */}
        {selectedClient && (
          <div className="border border-[#3B82F6]/60 bg-[#161B22] p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#30363D] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Fingerprint className="w-4 h-4 text-[#3B82F6]" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                    Forensic Forensic Trace
                  </h3>
                </div>
                <div className="font-mono text-[10px] text-[#64748B] mt-0.5">
                  TARGET_ID: {selectedClient.id}
                </div>
              </div>
              <button
                onClick={() => setSelectedClient(null)}
                className="text-[#64748B] hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#0B0D11] border border-[#30363D] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#64748B] font-mono uppercase">Composite Risk</span>
                <div className="mt-1">
                  <RiskScoreBadge score={selectedClient.risk_score} action={selectedClient.status.toUpperCase()} />
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#64748B] font-mono uppercase">Request Volume</span>
                <div className="font-mono text-xs font-bold text-white mt-1">
                  {selectedClient.total_requests} REQS
                </div>
              </div>
            </div>

            {/* Signal Decomposition */}
            <div>
              <h4 className="text-[10px] font-bold text-[#8B949E] uppercase tracking-widest font-mono mb-2">
                Sub-Signal Decomp (0-100)
              </h4>
              <div className="space-y-2 text-[11px] font-mono">
                <div>
                  <div className="flex justify-between text-[#8B949E] mb-1">
                    <span>Burst Z-Score Anomaly</span>
                    <span>{selectedClient.behavior_metrics?.burstZScore ? `Z: ${selectedClient.behavior_metrics.burstZScore}` : 'Nominal'}</span>
                  </div>
                  <div className="w-full bg-[#0B0D11] h-1.5">
                    <div
                      className="bg-[#EF4444] h-1.5"
                      style={{ width: `${Math.min(100, (selectedClient.behavior_metrics?.burstZScore || 0) * 15)}%` }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[#8B949E] mb-1">
                    <span>IP / Token Hopping</span>
                    <span>{selectedClient.ip_history?.length || 1} Distinct IPs</span>
                  </div>
                  <div className="w-full bg-[#0B0D11] h-1.5">
                    <div
                      className="bg-[#F59E0B] h-1.5"
                      style={{ width: `${Math.min(100, (selectedClient.ip_history?.length || 1) * 25)}%` }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[#8B949E] mb-1">
                    <span>Timing Entropy</span>
                    <span>{selectedClient.behavior_metrics?.meanIntervalMs ? `${selectedClient.behavior_metrics.meanIntervalMs}ms mean` : 'Normal'}</span>
                  </div>
                  <div className="w-full bg-[#0B0D11] h-1.5">
                    <div
                      className="bg-[#3B82F6] h-1.5"
                      style={{ width: `${Math.min(100, selectedClient.behavior_metrics?.meanIntervalMs && selectedClient.behavior_metrics.meanIntervalMs < 100 ? 90 : 15)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Evidence & Flag Reasons */}
            <div>
              <h4 className="text-[10px] font-bold text-[#8B949E] uppercase tracking-widest font-mono mb-2">
                Violations &amp; Evidence
              </h4>
              {selectedClient.flag_reasons && selectedClient.flag_reasons.length > 0 ? (
                <div className="space-y-1">
                  {selectedClient.flag_reasons.map((reason, idx) => (
                    <div key={idx} className="text-[10px] font-mono p-2 bg-[#0B0D11] border-l-2 border-[#EF4444] text-[#EF4444] flex items-start gap-1.5">
                      <span>▪</span>
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[10px] text-[#64748B] font-mono p-2 bg-[#0B0D11] border border-[#30363D]">
                  NO ACTIVE POLICY VIOLATIONS. BASELINE BEHAVIOR NOMINAL.
                </div>
              )}
            </div>

            {/* Network & User Agent */}
            <div className="text-[10px] font-mono space-y-1.5 p-2.5 bg-[#0B0D11] border border-[#30363D]">
              <div>
                <span className="text-[#64748B]">FP_HASH:</span>{' '}
                <span className="text-[#8B949E] break-all">{selectedClient.fingerprint_hash}</span>
              </div>
              <div>
                <span className="text-[#64748B]">UA:</span>{' '}
                <span className="text-[#8B949E] break-all">{selectedClient.user_agent || 'Standard HTTP Client'}</span>
              </div>
              {selectedClient.cluster_id && (
                <div>
                  <span className="text-[#64748B]">CLUSTER:</span>{' '}
                  <span className="text-[#EF4444] font-bold">{selectedClient.cluster_id}</span>
                </div>
              )}
            </div>

            {/* Admin Action Buttons */}
            <div className="pt-3 border-t border-[#30363D] flex flex-wrap gap-2">
              {selectedClient.status === 'blocked' ? (
                <button
                  disabled={actionLoading}
                  onClick={() => handleUnblock(selectedClient.id)}
                  className="px-3 py-1.5 rounded-sm bg-[#10B981] hover:bg-[#10B981]/90 text-white text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Reset / Unblock
                </button>
              ) : (
                <button
                  disabled={actionLoading}
                  onClick={() => handleBlock(selectedClient.id)}
                  className="px-3 py-1.5 rounded-sm bg-[#EF4444] hover:bg-[#EF4444]/90 text-white text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition"
                >
                  <Ban className="w-3.5 h-3.5" /> Enforce 403 Block
                </button>
              )}

              {onAddToWhitelist && (
                <button
                  onClick={() => onAddToWhitelist({
                    type: 'fingerprint',
                    value: selectedClient.fingerprint_hash,
                    description: `Manually approved client ${selectedClient.id}`
                  })}
                  className="px-3 py-1.5 rounded-sm bg-[#0B0D11] border border-[#30363D] hover:border-[#3B82F6] text-[#E2E8F0] text-[11px] font-mono font-bold uppercase tracking-wider transition"
                >
                  Add To Whitelist
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ClientExplorer;

