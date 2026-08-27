import React from 'react';
import { ExternalLink, Zap, ShieldAlert, Clock } from 'lucide-react';
import { RiskScoreBadge } from './RiskScoreBadge.jsx';

export function AlertFeed({ alerts = [], onSelectClient }) {
  if (!alerts || alerts.length === 0) {
    return (
      <div className="p-8 text-center text-[#8B949E] text-xs font-mono border border-[#30363D] bg-[#0D1117]">
        <ShieldAlert className="w-6 h-6 mx-auto mb-2 text-[#64748B] opacity-60" />
        NO ACTIVE SECURITY ANOMALIES RECORDED
      </div>
    );
  }

  return (
    <div className="space-y-2 overflow-y-auto max-h-[420px] pr-1 font-mono text-[11px]">
      {alerts.map((alert) => {
        const isBlock = alert.action === 'BLOCKED' || alert.riskScore >= 80;
        const isTarpit = alert.action === 'TARPITTED';

        return (
          <div
            key={alert.id || `${alert.timestamp}-${Math.random()}`}
            className={`p-3 bg-[#0A0B0E] border-l-2 transition-all ${
              isBlock
                ? 'border-[#EF4444] bg-[#EF4444]/5'
                : isTarpit
                ? 'border-[#F59E0B] bg-[#F59E0B]/5'
                : 'border-[#3B82F6] bg-[#161B22]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[#64748B] text-[10px]">
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </span>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-none uppercase ${
                    isBlock
                      ? 'bg-[#EF4444] text-white'
                      : isTarpit
                      ? 'bg-[#F59E0B] text-black'
                      : 'bg-[#3B82F6] text-white'
                  }`}
                >
                  {isBlock ? '[BLCK]' : isTarpit ? '[THRT]' : '[ALRT]'}
                </span>
                <span className="text-white font-bold">
                  Score: {alert.riskScore}/100
                </span>
              </div>

              {onSelectClient && (
                <button
                  onClick={() => onSelectClient(alert.fingerprint)}
                  className="text-[#3B82F6] hover:underline flex items-center gap-1 font-mono text-[10px]"
                >
                  TRACE <ExternalLink className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#94A3B8]">
              <div>
                <span className="text-[#64748B]">EP:</span>{' '}
                <span className="text-[#E2E8F0]">{alert.endpoint}</span>
              </div>
              <div>
                <span className="text-[#64748B]">IP:</span>{' '}
                <span className="text-[#E2E8F0]">{alert.ip}</span>
              </div>
              <div>
                <span className="text-[#64748B]">FP:</span>{' '}
                <span className="text-[#8B949E]">{alert.fingerprint?.substring(0, 12)}...</span>
              </div>
            </div>

            {alert.reasons && alert.reasons.length > 0 && (
              <div className="mt-1.5 text-[10px] text-[#8B949E] border-t border-[#30363D]/40 pt-1">
                {alert.reasons.slice(0, 2).map((reason, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 text-[#EF4444]">
                    <span className="text-[#EF4444]">▪</span>
                    <span>{reason}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default AlertFeed;

