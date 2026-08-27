import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import clientsRoutes from './routes/clients.js';
import whitelistRoutes from './routes/whitelist.js';
import incidentsRoutes from './routes/incidents.js';
import reportsRoutes from './routes/reports.js';
import { setupSocketServer } from './sockets/liveFeed.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// Setup Socket.IO broadcast handlers
setupSocketServer(io);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'sentinelgate-admin-api',
    uptime: process.uptime()
  });
});

// REST Routes
app.use('/api/auth', authRoutes);
app.use('/api/clients', clientsRoutes);
app.use('/api/whitelist', whitelistRoutes);
app.use('/api/incidents', incidentsRoutes);
app.use('/api/reports', reportsRoutes);

// Simulation Controller Engine (Direct Dashboard & CLI integration)
let activeSimulations = {
  legit: null,
  burst: null,
  rotation: null
};

app.post('/api/simulation/start', (req, res) => {
  const { type = 'legit', durationSeconds = 15, intensity = 'normal' } = req.body || {};

  // Stop existing if running
  if (activeSimulations[type]) {
    clearInterval(activeSimulations[type]);
    activeSimulations[type] = null;
  }

  const gatewayUrl = process.env.GATEWAY_URL || `http://localhost:${process.env.PORT || 3000}/gateway`;
  const endpoints = ['/api/results/query?rollNo=ENG-2026-001', '/api/tickets/availability', '/api/tickets/reserve'];

  if (type === 'legit') {
    // Normal human behavior with random delays and varied endpoints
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
    }, 800);

    activeSimulations.legit = interval;
    setTimeout(() => {
      if (activeSimulations.legit) {
        clearInterval(activeSimulations.legit);
        activeSimulations.legit = null;
      }
    }, durationSeconds * 1000);
  } else if (type === 'burst') {
    // Rapid-fire requests from a single identity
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
    // Sybil botnet cycling rotating IPs with matching header fingerprint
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

server.listen(config.port, '0.0.0.0', () => {
  console.log(`[SentinelGate Admin API] REST & Socket.IO running on port ${config.port}`);
});

export { app, server, io };
export default server;
