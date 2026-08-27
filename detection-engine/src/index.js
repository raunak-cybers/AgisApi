import express from 'express';
import dotenv from 'dotenv';
import { config } from './config.js';
import { evaluateRisk } from './analyzers/riskScoreEngine.js';
import { getClusterGraphSummary } from './analyzers/fingerprintCluster.js';

dotenv.config();

const app = express();
app.use(express.json());

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'detection-engine',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// POST /evaluate - Real-time Risk Assessment Endpoint invoked by Gateway
app.post('/evaluate', async (req, res) => {
  try {
    const payload = req.body || {};
    const evaluation = await evaluateRisk(payload);
    return res.status(200).json(evaluation);
  } catch (err) {
    console.error('[DetectionEngine] Error in /evaluate:', err);
    return res.status(500).json({
      riskScore: 0,
      riskLevel: 'LOW',
      action: 'ALLOWED',
      error: 'Evaluation fallback applied',
      message: err.message
    });
  }
});

// GET /clusters/graph - Returns live Sybil Cluster Graph representation
app.get('/clusters/graph', (req, res) => {
  try {
    const summary = getClusterGraphSummary();
    return res.status(200).json(summary);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.listen(config.port, '0.0.0.0', () => {
  console.log(`[Detection Engine] SentinelGate Analyzer Service running on port ${config.port}`);
});

export default app;
