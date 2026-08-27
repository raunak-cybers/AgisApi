import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';

export function TrafficChart({ data = [] }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-[#8B949E] text-xs font-mono">
        AWAITING TELEMETRY STREAM...
      </div>
    );
  }

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorAllowed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="colorTarpitted" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="colorBlocked" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#EF4444" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#EF4444" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 2" stroke="#1E293B" opacity={0.8} />
          <XAxis dataKey="timestamp" stroke="#64748B" fontSize={10} fontFamily="monospace" tickLine={false} />
          <YAxis stroke="#64748B" fontSize={10} fontFamily="monospace" tickLine={false} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#161B22',
              borderColor: '#30363D',
              borderRadius: '2px',
              color: '#E2E8F0',
              fontSize: '11px',
              fontFamily: 'monospace',
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
            }}
          />
          <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingTop: '10px' }} />
          <Area
            type="monotone"
            dataKey="allowedQps"
            name="Allowed QPS"
            stroke="#3B82F6"
            strokeWidth={1.5}
            fillOpacity={1}
            fill="url(#colorAllowed)"
          />
          <Area
            type="monotone"
            dataKey="tarpittedQps"
            name="Tarpitted / Delay"
            stroke="#F59E0B"
            strokeWidth={1.5}
            fillOpacity={1}
            fill="url(#colorTarpitted)"
          />
          <Area
            type="monotone"
            dataKey="blockedQps"
            name="Blocked (403)"
            stroke="#EF4444"
            strokeWidth={1.5}
            fillOpacity={1}
            fill="url(#colorBlocked)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default TrafficChart;

