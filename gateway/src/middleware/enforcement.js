import { config } from '../config.js';

/**
 * Evaluates Risk via Detection Engine and executes Graduated Enforcement
 */
export async function enforcementMiddleware(req, res, next) {
  const fp = req.sentinelFingerprint;

  try {
    let evaluation = null;

    // Check if in-process detection engine is available, else call HTTP service
    if (global.__sentinelDetectionEngine?.evaluateRisk) {
      evaluation = await global.__sentinelDetectionEngine.evaluateRisk({
        fingerprintHash: fp.hash,
        ipAddress: fp.ipAddress,
        userAgent: fp.userAgent,
        headerSignature: fp.headerSignature,
        rawHeaders: fp.rawHeaders,
        apiKey: fp.apiKey,
        token: fp.token,
        endpoint: req.originalUrl || req.url,
        method: req.method,
        timestamp: Date.now()
      });
    } else {
      // Fetch from Detection Engine HTTP API
      const response = await fetch(`${config.detectionEngineUrl}/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fingerprintHash: fp.hash,
          ipAddress: fp.ipAddress,
          userAgent: fp.userAgent,
          headerSignature: fp.headerSignature,
          rawHeaders: fp.rawHeaders,
          apiKey: fp.apiKey,
          token: fp.token,
          endpoint: req.originalUrl || req.url,
          method: req.method,
          timestamp: Date.now()
        })
      });
      evaluation = await response.json();
    }

    req.sentinelEvaluation = evaluation;
    res.setHeader('X-SentinelGate-Action', evaluation.action);
    res.setHeader('X-SentinelGate-Score', evaluation.riskScore);
    res.setHeader('X-SentinelGate-Fingerprint', fp.hash);

    // Broadcast live event to Admin Dashboard
    if (global.__sentinelLiveBus) {
      global.__sentinelLiveBus.emit('traffic_event', {
        timestamp: new Date().toISOString(),
        method: req.method,
        endpoint: req.originalUrl || req.url,
        ip: fp.ipAddress,
        fingerprint: fp.hash,
        riskScore: evaluation.riskScore,
        riskLevel: evaluation.riskLevel,
        action: evaluation.action,
        reasons: evaluation.reasons,
        signals: evaluation.signals,
        telemetry: evaluation.telemetry,
        userAgent: fp.userAgent
      });
    }

    // 1. HARD BLOCK (Risk 85 - 100)
    if (evaluation.action === 'BLOCKED') {
      return res.status(403).json({
        error: 'Forbidden',
        status: 403,
        sentinelGate: 'BLOCKED',
        message: 'SentinelGate: Traffic blocked due to high-confidence institutional abuse pattern.',
        riskScore: evaluation.riskScore,
        fingerprint: fp.hash,
        incidentTimestamp: new Date().toISOString(),
        evidence: evaluation.reasons
      });
    }

    // 2. CHALLENGE (Risk 66 - 84)
    if (evaluation.action === 'CHALLENGED') {
      // Stub verification response or pass with challenge header
      res.setHeader('X-SentinelGate-Challenge', 'captcha_verification_required');
      if (req.headers['x-bypass-challenge'] !== 'verified') {
        return res.status(429).json({
          error: 'Verification Required',
          status: 429,
          sentinelGate: 'CHALLENGE',
          message: 'SentinelGate: Suspicious pattern detected. Automated validation required.',
          riskScore: evaluation.riskScore,
          retryAfterSeconds: 5,
          evidence: evaluation.reasons
        });
      }
    }

    // 3. TARPIT (Risk 41 - 65) - Artificial Delay Injection
    if (evaluation.action === 'TARPITTED') {
      // Compute delay proportional to risk score (e.g. 300ms to 1200ms)
      const delayMs = Math.round(200 + (evaluation.riskScore - 40) * 35);
      res.setHeader('X-SentinelGate-Tarpit-Delay-Ms', delayMs);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }

    // 4. ALLOWED (Risk 0 - 40 or Whitelisted)
    next();
  } catch (err) {
    console.error('[Gateway Enforcement] Error during evaluation:', err.message);
    // Fail-open for safety with header flag
    res.setHeader('X-SentinelGate-Status', 'FAIL_OPEN_FALLBACK');
    next();
  }
}

export default enforcementMiddleware;
