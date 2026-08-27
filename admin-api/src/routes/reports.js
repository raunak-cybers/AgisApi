import express from 'express';
import { ClientProfile } from '../../../detection-engine/src/models/ClientProfile.js';
import { Incident } from '../../../detection-engine/src/models/Incident.js';
import { WhitelistEntry } from '../../../detection-engine/src/models/WhitelistEntry.js';

const router = express.Router();

// GET /api/reports/summary - Computes summary statistics over a selected time window
router.get('/summary', async (req, res) => {
  try {
    const { windowHours = 24 } = req.query;
    const clients = await ClientProfile.getAll(200);
    const incidents = await Incident.getRecent(200);
    const whitelist = await WhitelistEntry.getAll();

    const totalRequests = clients.reduce((sum, c) => sum + (c.total_requests || 0), 0);
    const blockedRequests = clients.reduce((sum, c) => sum + (c.blocked_requests || 0), 0);
    const tarpittedCount = incidents.filter(i => i.action_taken === 'TARPITTED').length;
    const challengedCount = incidents.filter(i => i.action_taken === 'CHALLENGED').length;
    const blockedIncidentsCount = incidents.filter(i => i.action_taken === 'BLOCKED').length;

    const blockRatePct = totalRequests > 0 ? ((blockedRequests / totalRequests) * 100).toFixed(2) : '0.00';

    // Group offending clusters
    const clusterMap = {};
    for (const c of clients) {
      if (c.cluster_id) {
        if (!clusterMap[c.cluster_id]) {
          clusterMap[c.cluster_id] = { clusterId: c.cluster_id, memberCount: 0, totalBlocked: 0, highestRisk: 0 };
        }
        clusterMap[c.cluster_id].memberCount += 1;
        clusterMap[c.cluster_id].totalBlocked += (c.blocked_requests || 0);
        clusterMap[c.cluster_id].highestRisk = Math.max(clusterMap[c.cluster_id].highestRisk, c.risk_score || 0);
      }
    }

    const topOffenders = clients
      .filter(c => c.risk_score >= 40)
      .sort((a, b) => b.risk_score - a.risk_score)
      .slice(0, 10)
      .map(c => ({
        id: c.id,
        fingerprint: c.fingerprint_hash,
        ip: c.ip_address,
        riskScore: c.risk_score,
        status: c.status,
        totalRequests: c.total_requests,
        blockedRequests: c.blocked_requests,
        clusterId: c.cluster_id,
        primaryReason: c.flag_reasons[0] || 'Behavioral anomaly'
      }));

    return res.status(200).json({
      success: true,
      timeWindowHours: Number(windowHours),
      reportGeneratedAt: new Date().toISOString(),
      stats: {
        totalRequests,
        blockedRequests,
        tarpittedCount,
        challengedCount,
        blockedIncidentsCount,
        blockRatePct: parseFloat(blockRatePct),
        activeClientsCount: clients.length,
        whitelistedRulesCount: whitelist.filter(w => w.is_active).length,
        activeSybilClustersCount: Object.keys(clusterMap).length
      },
      topOffenders,
      clusterBreakdown: Object.values(clusterMap)
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/export - Export report as JSON or CSV
router.get('/export', async (req, res) => {
  try {
    const { format = 'json' } = req.query;
    const clients = await ClientProfile.getAll(500);
    const incidents = await Incident.getRecent(500);

    if (format === 'csv') {
      const csvHeader = 'IncidentID,Timestamp,Fingerprint,IP,RiskScore,ActionTaken,Endpoint,Method,ClusterID,Reasons\n';
      const csvRows = incidents.map(i => {
        const reasons = (i.anomaly_signals?.reasons || []).join('; ').replace(/"/g, '""');
        return `"${i.id}","${i.created_at}","${i.fingerprint_hash}","${i.ip_address}","${i.risk_score}","${i.action_taken}","${i.endpoint}","${i.method}","${i.cluster_id || ''}","${reasons}"`;
      }).join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="sentinelgate-incidents-report.csv"');
      return res.status(200).send(csvHeader + csvRows);
    }

    return res.status(200).json({
      reportTitle: 'SentinelGate Post-Incident Forensic Telemetry Export',
      generatedAt: new Date().toISOString(),
      incidents,
      clients
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
