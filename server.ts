import express from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';

// Admin API routes & sockets
import authRoutes from './admin-api/src/routes/auth.js';
import clientsRoutes from './admin-api/src/routes/clients.js';
import whitelistRoutes from './admin-api/src/routes/whitelist.js';
import incidentsRoutes from './admin-api/src/routes/incidents.js';
import reportsRoutes from './admin-api/src/routes/reports.js';
import { setupSocketServer, liveFeedBus } from './admin-api/src/sockets/liveFeed.js';

// Detection Engine & Gateway modules
import { evaluateRisk } from './detection-engine/src/analyzers/riskScoreEngine.js';
import { getClusterGraphSummary } from './detection-engine/src/analyzers/fingerprintCluster.js';
import buildFingerprint from './gateway/src/middleware/fingerprint.js';
import requestLogger from './gateway/src/middleware/requestLogger.js';
import dynamicRateLimiterMiddleware from './gateway/src/middleware/rateLimiter.js';
import enforcementMiddleware from './gateway/src/middleware/enforcement.js';

// Demo institutional backend handlers
import resultsRouter from './demo-backend/src/routes/results.js';
import ticketsRouter from './demo-backend/src/routes/tickets.js';

dotenv.config();

// Expose in-process detection engine globally so gateway middleware evaluates in-memory directly
global.__sentinelDetectionEngine = { evaluateRisk };

const PORT = 3000;

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  // Setup Socket.IO
  const io = new SocketIOServer(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
  });
  setupSocketServer(io);

  app.use(cors());
  app.use(express.json());

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'SentinelGate Unified Server',
      timestamp: new Date().toISOString()
    });
  });

  // Admin API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/clients', clientsRoutes);
  app.use('/api/whitelist', whitelistRoutes);
  app.use('/api/incidents', incidentsRoutes);
  app.use('/api/reports', reportsRoutes);

  // Cluster graph endpoint
  app.get('/clusters/graph', (req, res) => {
    const summary = getClusterGraphSummary();
    res.json({ success: true, graph: summary });
  });

  // Simulation Controller Engine
  let activeSimulations: { [key: string]: NodeJS.Timeout | null } = {
    legit: null,
    burst: null,
    rotation: null
  };

  app.post('/api/simulation/start', (req, res) => {
    const { type = 'legit', durationSeconds = 15 } = req.body || {};

    if (activeSimulations[type]) {
      clearInterval(activeSimulations[type]!);
      activeSimulations[type] = null;
    }

    const gatewayUrl = `http://localhost:${PORT}/gateway`;
    const endpoints = [
      '/api/results/query?rollNo=ENG-2026-001',
      '/api/results/query?rollNo=ENG-2026-002',
      '/api/tickets/availability',
      '/api/tickets/reserve'
    ];

    if (type === 'legit') {
      const interval = setInterval(async () => {
        const ep = endpoints[Math.floor(Math.random() * endpoints.length)];
        try {
          await fetch(`${gatewayUrl}${ep}`, {
            method: ep.includes('reserve') ? 'POST' : 'GET',
            headers: {
              'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
              'Accept-Language': 'en-US,en;q=0.9',
              'x-forwarded-for': '198.51.100.42',
              'x-sentinel-fingerprint': 'fp_legit_student_mac_01',
              ...(ep.includes('reserve') ? { 'Content-Type': 'application/json' } : {})
            },
            body: ep.includes('reserve') ? JSON.stringify({ attendeeName: 'Legit Student', seatsRequested: 1 }) : undefined
          });
        } catch (e) {}
      }, 700);

      activeSimulations.legit = interval;
      setTimeout(() => {
        if (activeSimulations.legit) {
          clearInterval(activeSimulations.legit);
          activeSimulations.legit = null;
        }
      }, durationSeconds * 1000);
    } else if (type === 'burst') {
      const interval = setInterval(async () => {
        for (let i = 0; i < 6; i++) {
          try {
            fetch(`${gatewayUrl}/api/tickets/reserve`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'Python-urllib/3.11 bot-burst-runner',
                'x-forwarded-for': '203.0.113.88',
                'x-sentinel-fingerprint': 'fp_burst_scalper_bot_99'
              },
              body: JSON.stringify({ attendeeName: 'Ticket Scalper Bot', seatsRequested: 4 })
            }).catch(() => {});
          } catch (e) {}
        }
      }, 80);

      activeSimulations.burst = interval;
      setTimeout(() => {
        if (activeSimulations.burst) {
          clearInterval(activeSimulations.burst);
          activeSimulations.burst = null;
        }
      }, durationSeconds * 1000);
    } else if (type === 'rotation') {
      let ipCounter = 1;
      const interval = setInterval(async () => {
        const rotatingIp = `185.220.101.${(ipCounter % 30) + 10}`;
        const token = `tok_rotating_${Math.floor(ipCounter / 3)}`;
        ipCounter++;

        try {
          fetch(`${gatewayUrl}/api/results/query?rollNo=ENG-2026-003`, {
            method: 'GET',
            headers: {
              'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/119.0',
              'Accept-Language': 'en-US,en;q=0.5',
              'Authorization': `Bearer ${token}`,
              'x-forwarded-for': rotatingIp,
              'x-sentinel-fingerprint': 'fp_sybil_exit_node_swarm'
            }
          }).catch(() => {});
        } catch (e) {}
      }, 150);

      activeSimulations.rotation = interval;
      setTimeout(() => {
        if (activeSimulations.rotation) {
          clearInterval(activeSimulations.rotation);
          activeSimulations.rotation = null;
        }
      }, durationSeconds * 1000);
    }

    return res.status(200).json({
      success: true,
      message: `Started ${type} attack simulation for ${durationSeconds} seconds`,
      activeSimulations: {
        legit: Boolean(activeSimulations.legit),
        burst: Boolean(activeSimulations.burst),
        rotation: Boolean(activeSimulations.rotation)
      }
    });
  });

  app.post('/api/simulation/stop', (req, res) => {
    if (activeSimulations.legit) clearInterval(activeSimulations.legit);
    if (activeSimulations.burst) clearInterval(activeSimulations.burst);
    if (activeSimulations.rotation) clearInterval(activeSimulations.rotation);
    activeSimulations = { legit: null, burst: null, rotation: null };

    return res.status(200).json({
      success: true,
      message: 'All simulations halted',
      activeSimulations
    });
  });

  app.get('/api/simulation/status', (req, res) => {
    return res.status(200).json({
      activeSimulations: {
        legit: Boolean(activeSimulations.legit),
        burst: Boolean(activeSimulations.burst),
        rotation: Boolean(activeSimulations.rotation)
      }
    });
  });

  // Protected Gateway Proxy Router
  const gatewayRouter = express.Router();
  gatewayRouter.use(buildFingerprint);
  gatewayRouter.use(requestLogger);
  gatewayRouter.use(enforcementMiddleware);
  gatewayRouter.use(dynamicRateLimiterMiddleware);

  // Mount demo endpoints inside gateway router
  gatewayRouter.use('/api/results', resultsRouter);
  gatewayRouter.use('/api/tickets', ticketsRouter);

  app.use('/gateway', gatewayRouter);

  // Vite middleware for development & Static hosting for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[SentinelGate] Server running on http://localhost:${PORT}`);
  });
}

startServer();
