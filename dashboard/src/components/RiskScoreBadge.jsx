import React from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle, Ban } from 'lucide-react';

export function RiskScoreBadge({ score = 0, action = 'ALLOWED', showAction = true }) {
  let colorBg = 'bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30';
  let label = 'Low Risk';
  let Icon = ShieldCheck;

  if (action === 'BLOCKED' || score >= 85) {
    colorBg = 'bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/40';
    label = 'Critical Abuse';
    Icon = Ban;
  } else if (action === 'CHALLENGED' || score >= 66) {
    colorBg = 'bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/40';
    label = 'High Risk';
    Icon = ShieldAlert;
  } else if (action === 'TARPITTED' || score >= 41) {
    colorBg = 'bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/40';
    label = 'Throttled / Tarpit';
    Icon = AlertTriangle;
  }

  return (
    <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold border ${colorBg}`}>
      <Icon className="w-3 h-3" />
      <span className="font-mono font-bold">{score}</span>
      {showAction && (
        <span className="opacity-90 uppercase tracking-wider text-[9px] font-mono">
          [{action}]
        </span>
      )}
    </div>
  );
}

export default RiskScoreBadge;

