// In-memory token buckets keyed by fingerprint: { tokens, lastRefill, capacity, refillRate }
const tokenBuckets = new Map();

/**
 * Dynamic Token-Bucket Rate Limiter
 * Refill rate and maximum burst capacity scale dynamically based on the client's current risk score.
 */
export function checkDynamicRateLimit(fingerprintHash, riskScore = 0, isWhitelisted = false) {
  if (isWhitelisted) {
    return { allowed: true, remainingTokens: 999, capacity: 999, refillRate: 999 };
  }

  const now = Date.now();

  // Dynamic parameters based on Risk Score Bands
  let capacity = 60;
  let refillRate = 20.0; // tokens per second

  if (riskScore >= 85) {
    // Critical risk: zero capacity
    capacity = 0;
    refillRate = 0;
  } else if (riskScore >= 66) {
    // High risk: minimal bucket
    capacity = 5;
    refillRate = 1.0;
  } else if (riskScore >= 41) {
    // Moderate risk: constricted bucket
    capacity = 20;
    refillRate = 5.0;
  }

  let bucket = tokenBuckets.get(fingerprintHash);
  if (!bucket) {
    bucket = {
      tokens: capacity,
      lastRefill: now,
      capacity,
      refillRate
    };
    tokenBuckets.set(fingerprintHash, bucket);
  } else {
    // Adjust bucket parameters if risk score changed
    bucket.capacity = capacity;
    bucket.refillRate = refillRate;

    // Refill tokens according to elapsed time
    const elapsedSec = (now - bucket.lastRefill) / 1000.0;
    bucket.tokens = Math.min(bucket.capacity, bucket.tokens + elapsedSec * bucket.refillRate);
    bucket.lastRefill = now;
  }

  if (bucket.tokens >= 1.0) {
    bucket.tokens -= 1.0;
    return {
      allowed: true,
      remainingTokens: Math.floor(bucket.tokens),
      capacity: bucket.capacity,
      refillRate: bucket.refillRate
    };
  }

  return {
    allowed: false,
    remainingTokens: 0,
    capacity: bucket.capacity,
    refillRate: bucket.refillRate,
    retryAfterSec: bucket.refillRate > 0 ? Math.ceil((1.0 - bucket.tokens) / bucket.refillRate) : 60
  };
}

export function dynamicRateLimiterMiddleware(req, res, next) {
  const fp = req.sentinelFingerprint?.hash || 'anonymous';
  const evaluation = req.sentinelEvaluation || { riskScore: 0, isWhitelisted: false };

  const rateCheck = checkDynamicRateLimit(fp, evaluation.riskScore, evaluation.isWhitelisted);
  req.sentinelRateLimit = rateCheck;

  // Add rate limit headers
  res.setHeader('X-RateLimit-Limit', rateCheck.capacity);
  res.setHeader('X-RateLimit-Remaining', rateCheck.remainingTokens);
  res.setHeader('X-SentinelGate-RiskScore', evaluation.riskScore);

  if (!rateCheck.allowed && !evaluation.isWhitelisted) {
    res.setHeader('Retry-After', rateCheck.retryAfterSec || 1);
    return res.status(429).json({
      error: 'Too Many Requests',
      message: 'SentinelGate dynamic rate limit exceeded for your current risk tier.',
      riskScore: evaluation.riskScore,
      action: 'RATE_LIMITED',
      retryAfterSeconds: rateCheck.retryAfterSec || 1
    });
  }

  next();
}

export default dynamicRateLimiterMiddleware;
