import express from 'express';
import dotenv from 'dotenv';
import { config } from './config.js';
import { buildFingerprint } from './middleware/fingerprint.js';
import { requestLogger } from './middleware/requestLogger.js';
import { enforcementMiddleware } from './middleware/enforcement.js';
import { dynamicRateLimiterMiddleware } from './middleware/rateLimiter.js';
import { createGatewayProxy } from './proxy.js';

dotenv.config();

const app = express();

// Gateway Health Endpoint
app.get('/gateway/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'sentinelgate-gateway',
    target: config.targetUrl,
    uptime: process.uptime()
  });
});

// Middleware pipeline applied to all intercepted traffic
app.use(buildFingerprint);
app.use(requestLogger);
app.use(enforcementMiddleware);
app.use(dynamicRateLimiterMiddleware);

// Proxy pipeline
app.use('/', createGatewayProxy());

app.listen(config.port, '0.0.0.0', () => {
  console.log(`[SentinelGate Gateway] Intercepting traffic on port ${config.port} -> ${config.targetUrl}`);
});

export default app;
