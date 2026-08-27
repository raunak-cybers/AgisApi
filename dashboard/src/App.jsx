import React, { useState, useEffect } from 'react';
import {
  Shield,
  Activity,
  Users,
  Clock,
  FileText,
  ShieldCheck,
  Server,
  Layers,
  Lock,
  LogOut,
  Radio,
  ExternalLink
} from 'lucide-react';
import { LiveMonitor } from './pages/LiveMonitor.jsx';
import { ClientExplorer } from './pages/ClientExplorer.jsx';
import { Whitelist } from './pages/Whitelist.jsx';
import { IncidentHistory } from './pages/IncidentHistory.jsx';
import { Reports } from './pages/Reports.jsx';
import { getSocket } from './services/socket.js';
import { apiService } from './services/api.js';

export function App() {
  const [activeTab, setActiveTab] = useState('live');
  const [clientSearchQuery, setClientSearchQuery] = useState('');
  const [metricsHistory, setMetricsHistory] = useState([]);
  const [currentMetrics, setCurrentMetrics] = useState({
    qps: 0,
    blockedQps: 0,
    tarpittedQps: 0,
    allowedQps: 0,
    activeClusters: 0,
    topRiskScore: 0
  });
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [graphData, setGraphData] = useState({ nodes: [], clusters: [], links: [] });
  const [socketConnected, setSocketConnected] = useState(false);

  // Initialize Socket.IO connection
  useEffect(() => {
    const socket = getSocket();

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('metrics_tick', (tick) => {
      setCurrentMetrics(tick);
      setMetricsHistory((prev) => {
        const next = [...prev, tick];
        if (next.length > 30) return next.slice(next.length - 30);
        return next;
      });
    });

    socket.on('alert_event', (alert) => {
      setLiveAlerts((prev) => [alert, ...prev.slice(0, 19)]);
    });

    return () => {
      socket.off('metrics_tick');
      socket.off('alert_event');
    };
  }, []);

  // Fetch initial graph state
  useEffect(() => {
    const fetchGraph = async () => {
      try {
        const res = await apiService.getClusterGraph();
        if (res.graph) {
          setGraphData(res.graph);
        }
      } catch (e) {}
    };
    fetchGraph();
    const interval = setInterval(fetchGraph, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectClient = (fingerprint) => {
    setClientSearchQuery(fingerprint);
    setActiveTab('clients');
  };

  const handleAddToWhitelist = async (entry) => {
    try {
      await apiService.createWhitelistEntry(entry);
      setActiveTab('whitelist');
    } catch (e) {
      alert('Error: ' + e.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#E2E8F0] flex flex-col font-sans selection:bg-[#3B82F6] selection:text-white">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-[#0B0D11]/95 backdrop-blur-md border-b border-[#1E293B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 bg-[#3B82F6] flex items-center justify-center rounded-sm shadow-md shadow-[#3B82F6]/20 shrink-0">
                <div className="w-5 h-5 border-2 border-white rotate-45"></div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tighter text-white uppercase">
                    SentinelGate <span className="text-[#3B82F6] text-xs font-mono font-medium lowercase">v2.4.0</span>
                  </h1>
                  <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded-sm bg-[#3B82F6]/10 text-[#3B82F6] border border-[#3B82F6]/30 font-semibold tracking-wider">
                    Institutional Defense
                  </span>
                </div>
                <p className="text-[10px] font-mono text-[#64748B] uppercase tracking-widest">
                  Institutional API Abuse &amp; Rate-Limit Evasion Detector
                </p>
              </div>
            </div>

            {/* System Status Indicators */}
            <div className="flex items-center flex-wrap gap-6 text-right font-mono">
              <div className="flex flex-col">
                <span className="text-[9px] text-[#64748B] uppercase font-bold tracking-wider">System Status</span>
                <span className={`text-xs font-bold flex items-center gap-1.5 ${socketConnected ? 'text-[#10B981]' : 'text-[#EF4444]'}`}>
                  <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-[#10B981] animate-pulse' : 'bg-[#EF4444]'}`}></span>
                  {socketConnected ? 'ALL SYSTEMS NOMINAL' : 'CONNECTING...'}
                </span>
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-[9px] text-[#64748B] uppercase font-bold tracking-wider">Global Uptime</span>
                <span className="text-white text-xs">99.998%</span>
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-[9px] text-[#64748B] uppercase font-bold tracking-wider">Protected Gateway</span>
                <span className="text-white text-xs underline underline-offset-4 decoration-[#3B82F6]">
                  internal-portal-prod
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex overflow-x-auto space-x-2 pt-5 border-t border-[#1E293B]/70 mt-4 scrollbar-none">
            <button
              onClick={() => setActiveTab('live')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-sm transition uppercase tracking-wider ${
                activeTab === 'live'
                  ? 'bg-[#3B82F6] text-white shadow-sm'
                  : 'bg-[#161B22] text-[#8B949E] border border-[#30363D] hover:text-white hover:border-[#3B82F6]/50'
              }`}
            >
              <Activity className="w-3.5 h-3.5" /> Live Monitor
            </button>

            <button
              onClick={() => setActiveTab('clients')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-sm transition uppercase tracking-wider ${
                activeTab === 'clients'
                  ? 'bg-[#3B82F6] text-white shadow-sm'
                  : 'bg-[#161B22] text-[#8B949E] border border-[#30363D] hover:text-white hover:border-[#3B82F6]/50'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Client Explorer
            </button>

            <button
              onClick={() => setActiveTab('whitelist')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-sm transition uppercase tracking-wider ${
                activeTab === 'whitelist'
                  ? 'bg-[#3B82F6] text-white shadow-sm'
                  : 'bg-[#161B22] text-[#8B949E] border border-[#30363D] hover:text-white hover:border-[#3B82F6]/50'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Institutional Whitelist
            </button>

            <button
              onClick={() => setActiveTab('incidents')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-sm transition uppercase tracking-wider ${
                activeTab === 'incidents'
                  ? 'bg-[#3B82F6] text-white shadow-sm'
                  : 'bg-[#161B22] text-[#8B949E] border border-[#30363D] hover:text-white hover:border-[#3B82F6]/50'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> Incident History
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-sm transition uppercase tracking-wider ${
                activeTab === 'reports'
                  ? 'bg-[#3B82F6] text-white shadow-sm'
                  : 'bg-[#161B22] text-[#8B949E] border border-[#30363D] hover:text-white hover:border-[#3B82F6]/50'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Forensic Reports
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'live' && (
          <LiveMonitor
            metricsHistory={metricsHistory}
            currentMetrics={currentMetrics}
            liveAlerts={liveAlerts}
            graphData={graphData}
            onSelectClient={handleSelectClient}
          />
        )}

        {activeTab === 'clients' && (
          <ClientExplorer
            initialSearch={clientSearchQuery}
            onAddToWhitelist={handleAddToWhitelist}
          />
        )}

        {activeTab === 'whitelist' && <Whitelist />}

        {activeTab === 'incidents' && (
          <IncidentHistory onSelectClient={handleSelectClient} />
        )}

        {activeTab === 'reports' && <Reports />}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1E293B] bg-[#0B0D11] py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] text-[#64748B] font-mono">
          <div>GATEWAY_NODE: cluster_node_02_prod_ingress</div>
          <div className="flex items-center gap-4 uppercase tracking-widest">
            <span className="text-[#3B82F6]">Real-Time Data Streams Encrypted (AES-256)</span>
            <span>●</span>
            <span>ADMIN: superuser_sentinel</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
