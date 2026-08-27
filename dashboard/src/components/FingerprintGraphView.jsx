import React, { useState } from 'react';
import { Network, Server, Shield, Share2, Layers } from 'lucide-react';
import { RiskScoreBadge } from './RiskScoreBadge.jsx';

export function FingerprintGraphView({ graphData, onSelectNode }) {
  const [selectedCluster, setSelectedCluster] = useState(null);

  const nodes = graphData?.nodes || [];
  const clusters = graphData?.clusters || [];
  const links = graphData?.links || [];

  return (
    <div className="border border-[#1E293B] bg-[#0D1117] overflow-hidden">
      <div className="p-3 border-b border-[#1E293B] bg-[#161B22] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Network className="w-4 h-4 text-[#3B82F6]" />
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#94A3B8]">
              Coordinated Sybil Cluster Graph (Jaccard &ge; 0.82)
            </h3>
            <p className="text-[10px] text-[#64748B] font-mono">
              Graph-linked connected components across rotating exit proxies
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-[10px] font-mono">
          <div className="flex items-center gap-1.5 bg-[#0B0D11] px-2.5 py-1 rounded-sm border border-[#30363D]">
            <Share2 className="w-3 h-3 text-[#3B82F6]" />
            <span className="text-[#E2E8F0]">{nodes.length} Nodes</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#0B0D11] px-2.5 py-1 rounded-sm border border-[#30363D]">
            <Layers className="w-3 h-3 text-[#F59E0B]" />
            <span className="text-[#E2E8F0]">{clusters.length} Active Swarms</span>
          </div>
        </div>
      </div>

      <div className="p-4">
        {clusters.length === 0 ? (
          <div className="py-10 text-center text-[#8B949E] text-xs font-mono border border-dashed border-[#30363D] bg-[#0B0D11]/60">
            <Network className="w-8 h-8 mx-auto mb-2 text-[#64748B] opacity-50" />
            NO MULTI-NODE SYBIL BOTNETS DETECTED IN OBSERVATION WINDOW
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clusters.map((cluster) => {
              const isSelected = selectedCluster === cluster.clusterId;
              return (
                <div
                  key={cluster.clusterId}
                  onClick={() => setSelectedCluster(isSelected ? null : cluster.clusterId)}
                  className={`p-4 border transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#161B22] border-[#3B82F6] shadow-lg shadow-[#3B82F6]/10'
                      : 'bg-[#161B22] border-[#30363D] hover:border-[#3B82F6]/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-none bg-[#EF4444] animate-pulse"></span>
                      <span className="font-mono text-xs font-bold text-white uppercase">
                        {cluster.clusterId}
                      </span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-sm bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/40 font-mono font-bold">
                      {cluster.size} CONNECTED NODES
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <div className="text-[10px] uppercase font-bold text-[#8B949E]">
                      Graph Member Fingerprints:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {cluster.members.map((memberFp, idx) => (
                        <span
                          key={idx}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onSelectNode) onSelectNode(memberFp);
                          }}
                          className="px-2 py-0.5 rounded-sm bg-[#0B0D11] text-[#E2E8F0] font-mono text-[10px] border border-[#30363D] hover:border-[#3B82F6] hover:text-[#3B82F6] transition"
                        >
                          {memberFp.substring(0, 14)}...
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#30363D] flex items-center justify-between text-[10px] font-mono text-[#64748B]">
                    <span>JACCARD SIMILARITY &ge; 82%</span>
                    <span className="text-[#EF4444] font-bold">SWARM BLOCKED</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default FingerprintGraphView;

