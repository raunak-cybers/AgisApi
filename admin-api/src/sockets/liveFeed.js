import { EventEmitter } from 'events';
import { getClusterGraphSummary } from '../../../detection-engine/src/analyzers/fingerprintCluster.js';
import { ClientProfile } from '../../../detection-engine/src/models/ClientProfile.js';

export const liveFeedBus = new EventEmitter();
global.__sentinelLiveBus = liveFeedBus;

let activeQpsCounter = 0;
let activeBlockedCounter = 0;
let activeTarpittedCounter = 0;

export function setupSocketServer(io) {
  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Dashboard client connected: ${socket.id}`);

    // Send initial handshake state
    socket.emit('connection_established', {
      connectedAt: new Date().toISOString(),
      service: 'SentinelGate Live Telemetry Feed'
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  // Listen to traffic events from Gateway
  liveFeedBus.on('traffic_event', (event) => {
    activeQpsCounter++;
    if (event.action === 'BLOCKED') activeBlockedCounter++;
    if (event.action === 'TARPITTED') activeTarpittedCounter++;

    // Broadcast traffic event
    io.emit('traffic_event', event);

    // If suspicious or action taken, emit high-priority alert
    if (event.action !== 'ALLOWED' || event.riskScore >= 40) {
      io.emit('alert_event', {
        id: `alt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        timestamp: event.timestamp,
        riskScore: event.riskScore,
        riskLevel: event.riskLevel,
        action: event.action,
        fingerprint: event.fingerprint,
        ip: event.ip,
        endpoint: event.endpoint,
        reasons: event.reasons,
        telemetry: event.telemetry
      });
    }
  });

  // Emit 1-second rolling metrics tick
  setInterval(async () => {
    const currentQps = activeQpsCounter;
    const currentBlocked = activeBlockedCounter;
    const currentTarpitted = activeTarpittedCounter;

    // Reset 1-second interval accumulators
    activeQpsCounter = 0;
    activeBlockedCounter = 0;
    activeTarpittedCounter = 0;

    const graphSummary = getClusterGraphSummary();
    const topClients = await ClientProfile.getAll(10);

    io.emit('metrics_tick', {
      timestamp: new Date().toLocaleTimeString(),
      qps: currentQps,
      blockedQps: currentBlocked,
      tarpittedQps: currentTarpitted,
      allowedQps: Math.max(0, currentQps - currentBlocked),
      activeClusters: graphSummary.clustersCount,
      topRiskScore: topClients[0]?.risk_score || 0
    });
  }, 1000);
}

export default { setupSocketServer, liveFeedBus };
