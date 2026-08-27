import { config } from '../config.js';

/**
 * Logs intercepted requests and dispatches telemetry to the Detection Engine / Live Sockets
 */
export function requestLogger(req, res, next) {
  const start = Date.now();
  const fp = req.sentinelFingerprint || {};

  res.on('finish', () => {
    const duration = Date.now() - start;
    const logEvent = {
      timestamp: new Date().toISOString(),
      method: req.method,
      endpoint: req.originalUrl || req.url,
      statusCode: res.statusCode,
      durationMs: duration,
      ip: fp.ipAddress || req.ip,
      fingerprint: fp.hash,
      riskScore: req.sentinelEvaluation?.riskScore ?? 0,
      actionTaken: req.sentinelEvaluation?.action ?? 'ALLOWED',
      userAgent: fp.userAgent
    };

    // Forward telemetry asynchronously to admin-api or broadcast bus if live
    if (global.__sentinelLiveBus) {
      global.__sentinelLiveBus.emit('request_logged', logEvent);
    }
  });

  next();
}

export default requestLogger;
