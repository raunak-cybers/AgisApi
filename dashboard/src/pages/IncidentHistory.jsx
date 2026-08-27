import React, { useState, useEffect } from 'react';
import {
  Clock,
  ShieldAlert,
  Ban,
  Search,
  Filter,
  Zap,
  ExternalLink,
  ChevronDown,
  RefreshCw
} from 'lucide-react';
import { RiskScoreBadge } from '../components/RiskScoreBadge.jsx';
import { apiService } from '../services/api.js';

export function IncidentHistory({ onSelectClient }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const fetchIncidents = async () => {
    try {
      setLoading(true);
      const res = await apiService.getIncidents({
        action: actionFilter || undefined,
        limit: 100
      });
      setIncidents(res.incidents || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, [actionFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white uppercase tracking-tight flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#3B82F6]" />
            Security Incident History &amp; Enforcement Log
          </h2>
          <p className="text-[10px] text-[#64748B] font-mono uppercase tracking-widest mt-1">
            Complete audit trail of throttled, tarpitted, challenged, and blocked requests
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-[#161B22] border border-[#30363D] rounded-sm px-3 py-1.5 text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#3B82F6]"
          >
            <option value="">ACTION: ALL ENFORCEMENTS</option>
            <option value="BLOCKED">ACTION: HARD BLOCKED (403)</option>
            <option value="TARPITTED">ACTION: TARPITTED (DELAY)</option>
            <option value="CHALLENGED">ACTION: CHALLENGED (429)</option>
          </select>

          <button
            onClick={fetchIncidents}
            className="p-2 rounded-sm bg-[#161B22] border border-[#30363D] hover:border-[#3B82F6] text-[#8B949E] hover:text-white transition"
            title="Refresh Incident Log"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="border border-[#1E293B] bg-[#0D1117] overflow-hidden">
        <table className="w-full text-left text-xs text-[#E2E8F0]">
          <thead className="bg-[#161B22] text-[#8B949E] uppercase tracking-wider font-mono text-[10px] border-b border-[#1E293B]">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Risk Score</th>
              <th className="px-4 py-3">Endpoint &amp; Method</th>
              <th className="px-4 py-3">IP Address</th>
              <th className="px-4 py-3">Fingerprint Hash</th>
              <th className="px-4 py-3 text-right">Evidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E293B]/60 font-mono text-[11px]">
            {loading ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-[#8B949E]">
                  FETCHING INCIDENT LOGS...
                </td>
              </tr>
            ) : incidents.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-[#8B949E]">
                  NO SECURITY INCIDENTS RECORDED MATCHING CRITERIA.
                </td>
              </tr>
            ) : (
              incidents.map((incident) => {
                const isExpanded = expandedId === incident.id;
                return (
                  <React.Fragment key={incident.id}>
                    <tr
                      onClick={() => setExpandedId(isExpanded ? null : incident.id)}
                      className={`hover:bg-[#161B22]/60 transition cursor-pointer ${
                        isExpanded ? 'bg-[#161B22] border-l-2 border-[#3B82F6]' : ''
                      }`}
                    >
                      <td className="px-4 py-3 text-[#64748B] text-[10px] whitespace-nowrap">
                        {new Date(incident.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-sm text-[10px] font-bold tracking-wider ${
                          incident.action_taken === 'BLOCKED'
                            ? 'bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/30'
                            : incident.action_taken === 'TARPITTED'
                            ? 'bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/30'
                            : 'bg-[#3B82F6]/20 text-[#3B82F6] border border-[#3B82F6]/30'
                        }`}>
                          [{incident.action_taken}]
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <RiskScoreBadge score={incident.risk_score} showAction={false} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 bg-[#0B0D11] border border-[#30363D] text-[#8B949E] text-[9px] font-bold">
                            {incident.method}
                          </span>
                          <span className="text-white">{incident.endpoint}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#E2E8F0]">
                        {incident.ip_address}
                      </td>
                      <td className="px-4 py-3 text-[#64748B] text-[10px]">
                        {incident.fingerprint_hash?.substring(0, 16)}...
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ChevronDown className={`w-3.5 h-3.5 text-[#64748B] inline-block transition-transform ${
                          isExpanded ? 'rotate-180 text-[#3B82F6]' : ''
                        }`} />
                      </td>
                    </tr>

                    {/* Expanded Anomaly Evidence Row */}
                    {isExpanded && (
                      <tr className="bg-[#0B0D11]">
                        <td colSpan="7" className="px-6 py-4 border-b border-[#1E293B]">
                          <div className="space-y-3 font-mono">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
                                <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
                                Multi-Signal Anomaly Diagnostics
                              </span>
                              {onSelectClient && (
                                <button
                                  onClick={() => onSelectClient(incident.fingerprint_hash)}
                                  className="text-[#3B82F6] hover:underline flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider"
                                >
                                  Client Forensic Profile
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                              <div className="p-2.5 bg-[#161B22] border border-[#30363D]">
                                <span className="text-[#64748B] block text-[9px] uppercase">Burst Score</span>
                                <span className="font-bold text-white text-xs">
                                  {incident.anomaly_signals?.burstScore ?? '0'}/100
                                </span>
                              </div>
                              <div className="p-2.5 bg-[#161B22] border border-[#30363D]">
                                <span className="text-[#64748B] block text-[9px] uppercase">Rotation Score</span>
                                <span className="font-bold text-white text-xs">
                                  {incident.anomaly_signals?.rotationScore ?? '0'}/100
                                </span>
                              </div>
                              <div className="p-2.5 bg-[#161B22] border border-[#30363D]">
                                <span className="text-[#64748B] block text-[9px] uppercase">Cluster Score</span>
                                <span className="font-bold text-white text-xs">
                                  {incident.anomaly_signals?.clusterScore ?? '0'}/100
                                </span>
                              </div>
                              <div className="p-2.5 bg-[#161B22] border border-[#30363D]">
                                <span className="text-[#64748B] block text-[9px] uppercase">Entropy Jitter</span>
                                <span className="font-bold text-white text-xs">
                                  {incident.anomaly_signals?.entropyScore ?? '0'}/100
                                </span>
                              </div>
                            </div>

                            {incident.anomaly_signals?.reasons && (
                              <div className="space-y-1 text-xs">
                                <span className="text-[#8B949E] uppercase text-[10px] font-bold">Policy Rules Triggered:</span>
                                {incident.anomaly_signals.reasons.map((r, idx) => (
                                  <div key={idx} className="p-2 bg-[#161B22] text-[#EF4444] border-l-2 border-[#EF4444] text-[10px]">
                                    ▪ {r}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default IncidentHistory;

