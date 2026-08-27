import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Layers,
  Ban,
  Activity,
  ShieldCheck,
  Zap,
  TrendingUp
} from 'lucide-react';
import { apiService } from '../services/api.js';

export function Reports() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [windowHours, setWindowHours] = useState('24');

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const res = await apiService.getReportsSummary(windowHours);
      setSummary(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [windowHours]);

  const handleExport = (format) => {
    const apiBase = import.meta.env.VITE_ADMIN_API_URL || '';
    window.open(`${apiBase}/api/reports/export?format=${format}`, '_blank');
  };

  const stats = summary?.stats || {};
  const topOffenders = summary?.topOffenders || [];
  const clusterBreakdown = summary?.clusterBreakdown || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white uppercase tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#3B82F6]" />
            Post-Incident Traffic Analysis &amp; Forensic Reports
          </h2>
          <p className="text-[10px] text-[#64748B] font-mono uppercase tracking-widest mt-1">
            Aggregated institutional attack forensics, cluster summaries, and data export suite
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={windowHours}
            onChange={(e) => setWindowHours(e.target.value)}
            className="bg-[#161B22] border border-[#30363D] rounded-sm px-3 py-1.5 text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#3B82F6]"
          >
            <option value="1">WINDOW: LAST 1 HOUR</option>
            <option value="6">WINDOW: LAST 6 HOURS</option>
            <option value="24">WINDOW: LAST 24 HOURS</option>
            <option value="168">WINDOW: LAST 7 DAYS</option>
          </select>

          <button
            onClick={() => handleExport('json')}
            className="px-3 py-1.5 rounded-sm bg-[#161B22] border border-[#30363D] hover:border-[#3B82F6] text-[#E2E8F0] text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5 text-[#3B82F6]" /> Export JSON
          </button>

          <button
            onClick={() => handleExport('csv')}
            className="px-3 py-1.5 rounded-sm bg-[#3B82F6] hover:bg-[#3B82F6]/90 text-white text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Aggregate Forensic Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#161B22] border border-[#30363D] p-4 relative">
          <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#3B82F6]/40" />
          <span className="text-[10px] text-[#8B949E] uppercase font-mono tracking-wider font-bold">Total Intercepted</span>
          <div className="mt-1 font-mono text-2xl font-bold text-white">
            {stats.totalRequests ?? 0}
          </div>
          <div className="mt-1 text-[10px] text-[#64748B] font-mono">OBSERVATION WINDOW</div>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] p-4 relative">
          <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#EF4444]/40" />
          <span className="text-[10px] text-[#8B949E] uppercase font-mono tracking-wider font-bold">Hard Blocked (403)</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[#EF4444]">
            {stats.blockedRequests ?? 0}
          </div>
          <div className="mt-1 text-[10px] text-[#EF4444] font-mono font-bold">
            {stats.blockRatePct ?? '0.00'}% ENFORCEMENT RATE
          </div>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] p-4 relative">
          <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#F59E0B]/40" />
          <span className="text-[10px] text-[#8B949E] uppercase font-mono tracking-wider font-bold">Tarpitted Requests</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[#F59E0B]">
            {stats.tarpittedCount ?? 0}
          </div>
          <div className="mt-1 text-[10px] text-[#64748B] font-mono">JITTER DELAY INJECTIONS</div>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] p-4 relative">
          <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#3B82F6]/40" />
          <span className="text-[10px] text-[#8B949E] uppercase font-mono tracking-wider font-bold">Sybil Bot Clusters</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[#3B82F6]">
            {stats.activeSybilClustersCount ?? 0}
          </div>
          <div className="mt-1 text-[10px] text-[#64748B] font-mono">COORDINATED GRAPH SWARMS</div>
        </div>
      </div>

      {/* Top Offending Clients and Clusters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Offending Clients */}
        <div className="border border-[#1E293B] bg-[#0D1117] p-5">
          <div className="flex items-center justify-between border-b border-[#1E293B] pb-3 mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#EF4444]" />
              Top Offending Identities
            </h3>
            <span className="text-[10px] text-[#64748B] font-mono uppercase">BY RISK SCORE</span>
          </div>

          {topOffenders.length === 0 ? (
            <div className="py-8 text-center text-[#8B949E] font-mono text-xs">
              NO HIGH-RISK CLIENTS IDENTIFIED IN THIS WINDOW.
            </div>
          ) : (
            <div className="space-y-2">
              {topOffenders.map((offender, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-[#161B22] border border-[#30363D] flex items-center justify-between font-mono"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs text-white">
                      <span className="text-[#EF4444] font-bold">#{idx + 1}</span>
                      <span className="font-bold">{offender.ip}</span>
                      <span className="text-[#64748B]">({offender.fingerprint?.substring(0, 10)}...)</span>
                    </div>
                    <div className="text-[10px] text-[#8B949E] truncate max-w-xs sm:max-w-md">
                      {offender.primaryReason}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-bold text-[#EF4444]">
                      RISK: {offender.riskScore}
                    </div>
                    <div className="text-[10px] text-[#64748B]">
                      {offender.blockedRequests} DROPPED
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Coordinated Sybil Cluster Breakdown */}
        <div className="border border-[#1E293B] bg-[#0D1117] p-5">
          <div className="flex items-center justify-between border-b border-[#1E293B] pb-3 mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#3B82F6]" />
              Sybil Cluster Summary
            </h3>
            <span className="text-[10px] text-[#64748B] font-mono uppercase">GRAPH CONNECTED</span>
          </div>

          {clusterBreakdown.length === 0 ? (
            <div className="py-8 text-center text-[#8B949E] font-mono text-xs">
              NO ACTIVE MULTI-NODE CLUSTERS RECORDED.
            </div>
          ) : (
            <div className="space-y-2">
              {clusterBreakdown.map((cluster, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-[#161B22] border border-[#30363D] flex items-center justify-between font-mono"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-[#EF4444]"></span>
                      {cluster.clusterId}
                    </div>
                    <div className="text-[10px] text-[#8B949E]">
                      Evasion botnet swarm traversing rotating proxy gateways
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-bold text-[#3B82F6]">
                      {cluster.memberCount} NODES
                    </div>
                    <div className="text-[10px] text-[#EF4444]">
                      {cluster.totalBlocked} DROPS
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Reports;

