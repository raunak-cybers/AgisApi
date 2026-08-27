import React, { useState } from 'react';
import {
  Activity,
  ShieldCheck,
  Ban,
  Clock,
  Zap,
  Play,
  Square,
  Sparkles,
  Layers,
  TrendingUp
} from 'lucide-react';
import { TrafficChart } from '../components/TrafficChart.jsx';
import { AlertFeed } from '../components/AlertFeed.jsx';
import { FingerprintGraphView } from '../components/FingerprintGraphView.jsx';
import { apiService } from '../services/api.js';

export function LiveMonitor({
  metricsHistory = [],
  currentMetrics = {},
  liveAlerts = [],
  graphData = {},
  onSelectClient
}) {
  const [simRunning, setSimRunning] = useState(null);
  const [simMessage, setSimMessage] = useState('');

  const handleStartSim = async (type) => {
    try {
      setSimRunning(type);
      setSimMessage(`Triggering ${type} abuse simulation pattern...`);
      const res = await apiService.startSimulation(type, 15);
      setSimMessage(res.message || `Running ${type} simulation`);
      setTimeout(() => {
        setSimRunning(null);
        setSimMessage('');
      }, 15000);
    } catch (e) {
      setSimMessage('Simulation error: ' + e.message);
      setSimRunning(null);
    }
  };

  const handleStopSim = async () => {
    try {
      await apiService.stopSimulation();
      setSimRunning(null);
      setSimMessage('Simulation stopped');
      setTimeout(() => setSimMessage(''), 3000);
    } catch (e) {}
  };

  return (
    <div className="space-y-6">
      {/* Top Metric Cards - Geometric Balance style with bottom progress meters */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
        <div className="bg-[#161B22] border border-[#30363D] p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#8B949E] uppercase font-medium">Throughput (QPS)</span>
            <Activity className="w-3.5 h-3.5 text-[#3B82F6]" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-white">
              {currentMetrics.qps ?? 0}
            </span>
            <span className="text-[10px] font-mono text-[#64748B]">req/s</span>
          </div>
          <div className="w-full bg-[#0D1117] h-1 mt-2">
            <div
              className="bg-[#3B82F6] h-full transition-all duration-300"
              style={{ width: `${Math.min(100, (currentMetrics.qps || 0) * 2)}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#8B949E] uppercase font-medium">Hard Blocks (403)</span>
            <Ban className="w-3.5 h-3.5 text-[#EF4444]" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-[#EF4444]">
              {currentMetrics.blockedQps ?? 0}
            </span>
            <span className="text-[10px] font-mono text-[#64748B]">req/s</span>
          </div>
          <div className="w-full bg-[#0D1117] h-1 mt-2">
            <div
              className="bg-[#EF4444] h-full transition-all duration-300"
              style={{ width: `${Math.min(100, (currentMetrics.blockedQps || 0) * 4)}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#8B949E] uppercase font-medium">Active Throttles</span>
            <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-[#F59E0B]">
              {currentMetrics.tarpittedQps ?? 0}
            </span>
            <span className="text-[10px] font-mono text-[#64748B]">req/s</span>
          </div>
          <div className="w-full bg-[#0D1117] h-1 mt-2">
            <div
              className="bg-[#F59E0B] h-full transition-all duration-300"
              style={{ width: `${Math.min(100, (currentMetrics.tarpittedQps || 0) * 5)}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#8B949E] uppercase font-medium">Sybil Clusters</span>
            <Layers className="w-3.5 h-3.5 text-[#3B82F6]" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-white">
              {currentMetrics.activeClusters ?? graphData?.clustersCount ?? 0}
            </span>
            <span className="text-[10px] font-mono text-[#64748B]">swarms</span>
          </div>
          <div className="w-full bg-[#0D1117] h-1 mt-2">
            <div
              className="bg-[#3B82F6] h-full transition-all duration-300"
              style={{ width: `${Math.min(100, ((currentMetrics.activeClusters || 0) + 1) * 20)}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-[#161B22] border border-[#30363D] p-3.5 flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#8B949E] uppercase font-medium">Peak Risk Score</span>
            <Zap className="w-3.5 h-3.5 text-[#EF4444]" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className={`text-3xl font-mono font-bold ${
              (currentMetrics.topRiskScore || 0) >= 80 ? 'text-[#EF4444]' : 'text-[#10B981]'
            }`}>
              {currentMetrics.topRiskScore ?? 0}
            </span>
            <span className="text-[10px] font-mono text-[#64748B]">/ 100</span>
          </div>
          <div className="w-full bg-[#0D1117] h-1 mt-2">
            <div
              className={`h-full transition-all duration-300 ${
                (currentMetrics.topRiskScore || 0) >= 80 ? 'bg-[#EF4444]' : 'bg-[#10B981]'
              }`}
              style={{ width: `${currentMetrics.topRiskScore || 0}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Traffic Chart & Live Alert Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 border border-[#1E293B] bg-[#0D1117] flex flex-col">
          <div className="p-3 border-b border-[#1E293B] bg-[#161B22] flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#94A3B8] flex items-center gap-2">
                <Activity className="w-3.5 h-3.5 text-[#3B82F6]" />
                Live Reverse Proxy Traffic Telemetry
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-[#10B981]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-ping"></span>
              ACTIVE PROXY STREAM
            </div>
          </div>
          <div className="p-4 flex-1">
            <TrafficChart data={metricsHistory} />
          </div>
        </div>

        <div className="lg:col-span-4 border border-[#1E293B] bg-[#0D1117] flex flex-col">
          <div className="p-3 border-b border-[#1E293B] bg-[#161B22] flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest text-[#94A3B8] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
              Live Detection Feed
            </span>
            <span className="text-[10px] px-2 py-0.5 bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/30 rounded-full animate-pulse font-bold font-mono">
              LIVE
            </span>
          </div>
          <div className="p-3 flex-1 overflow-hidden">
            <AlertFeed alerts={liveAlerts} onSelectClient={onSelectClient} />
          </div>
        </div>
      </div>

      {/* Attack Simulator Control Panel - Geometric Balance Theme */}
      <div className="border border-[#1E293B] bg-[#0D1117]">
        <div className="p-3 border-b border-[#1E293B] bg-[#161B22] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#3B82F6]" />
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#94A3B8]">
                End-to-End Abuse Simulator Suite
              </h3>
              <p className="text-[10px] font-mono text-[#64748B]">
                Trigger automated test streams against the SentinelGate gateway proxy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {simRunning && (
              <button
                onClick={handleStopSim}
                className="px-3 py-1.5 bg-[#EF4444] hover:bg-[#EF4444]/90 text-white text-[11px] font-bold font-mono uppercase tracking-wider rounded-sm flex items-center gap-1.5 transition"
              >
                <Square className="w-3 h-3" /> Stop Test
              </button>
            )}
          </div>
        </div>

        <div className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <button
              disabled={Boolean(simRunning)}
              onClick={() => handleStartSim('legit')}
              className={`p-3.5 border text-left transition flex flex-col justify-between ${
                simRunning === 'legit'
                  ? 'bg-[#161B22] border-[#10B981] ring-1 ring-[#10B981]'
                  : 'bg-[#161B22] border-[#30363D] hover:border-[#10B981]/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#10B981] uppercase tracking-wider flex items-center gap-1 font-mono">
                  <ShieldCheck className="w-3.5 h-3.5" /> Scenario 01
                </span>
                <span className="text-[10px] text-[#64748B] font-mono">15s BURST</span>
              </div>
              <div className="my-2.5">
                <div className="text-xs font-bold text-white">Legitimate Student Traffic</div>
                <div className="text-[11px] text-[#8B949E] mt-1 leading-relaxed">
                  Normal human timing entropy &amp; valid sessions. 100% Allowed proxy passthrough.
                </div>
              </div>
              <div className="text-[10px] text-[#10B981] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                <Play className="w-3 h-3" /> Launch Scenario
              </div>
            </button>

            <button
              disabled={Boolean(simRunning)}
              onClick={() => handleStartSim('burst')}
              className={`p-3.5 border text-left transition flex flex-col justify-between ${
                simRunning === 'burst'
                  ? 'bg-[#161B22] border-[#EF4444] ring-1 ring-[#EF4444]'
                  : 'bg-[#161B22] border-[#30363D] hover:border-[#EF4444]/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#EF4444] uppercase tracking-wider flex items-center gap-1 font-mono">
                  <Ban className="w-3.5 h-3.5" /> Scenario 02
                </span>
                <span className="text-[10px] text-[#64748B] font-mono">15s BURST</span>
              </div>
              <div className="my-2.5">
                <div className="text-xs font-bold text-white">Rapid-Fire Bot Burst</div>
                <div className="text-[11px] text-[#8B949E] mt-1 leading-relaxed">
                  40-80 QPS automated ticket scalper. Triggers Z-score anomaly &amp; 403 hard block.
                </div>
              </div>
              <div className="text-[10px] text-[#EF4444] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                <Play className="w-3 h-3" /> Launch Scenario
              </div>
            </button>

            <button
              disabled={Boolean(simRunning)}
              onClick={() => handleStartSim('rotation')}
              className={`p-3.5 border text-left transition flex flex-col justify-between ${
                simRunning === 'rotation'
                  ? 'bg-[#161B22] border-[#F59E0B] ring-1 ring-[#F59E0B]'
                  : 'bg-[#161B22] border-[#30363D] hover:border-[#F59E0B]/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#F59E0B] uppercase tracking-wider flex items-center gap-1 font-mono">
                  <Layers className="w-3.5 h-3.5" /> Scenario 03
                </span>
                <span className="text-[10px] text-[#64748B] font-mono">15s BURST</span>
              </div>
              <div className="my-2.5">
                <div className="text-xs font-bold text-white">Sybil IP &amp; Token Rotation</div>
                <div className="text-[11px] text-[#8B949E] mt-1 leading-relaxed">
                  Evasive botnet cycling 20+ residential IPs. Triggers graph similarity &amp; swarm block.
                </div>
              </div>
              <div className="text-[10px] text-[#F59E0B] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                <Play className="w-3 h-3" /> Launch Scenario
              </div>
            </button>
          </div>

          {simMessage && (
            <div className="mt-3 text-[11px] text-[#3B82F6] bg-[#161B22] border border-[#30363D] p-2.5 font-mono">
              [SIM_ENGINE]: {simMessage}
            </div>
          )}
        </div>
      </div>

      {/* Sybil Cluster Graph View */}
      <FingerprintGraphView graphData={graphData} onSelectNode={onSelectClient} />
    </div>
  );
}

export default LiveMonitor;

