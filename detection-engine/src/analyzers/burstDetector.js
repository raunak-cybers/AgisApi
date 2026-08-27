import { redisClient } from '../db/redisClient.js';
import { config } from '../config.js';

// Rolling baseline tracker per fingerprint: { mean, variance, count, lastUpdated }
const baselineCache = new Map();

/**
 * Burst Anomaly Detector
 * Tracks sliding-window request volume per fingerprint / IP.
 * Computes Z-score against an Exponential Moving Average (EMA) baseline.
 */
export async function detectBurst({ fingerprintHash, ipAddress, timestamp = Date.now() }) {
  const window1sKey = `sliding:1s:${fingerprintHash}`;
  const window10sKey = `sliding:10s:${fingerprintHash}`;

  const now = timestamp;
  const cutoff1s = now - 1000;
  const cutoff10s = now - 10000;

  // Add current request to sliding windows
  const uniqueMember = `${now}:${Math.random().toString(36).substring(2, 7)}`;
  await redisClient.zadd(window1sKey, now, uniqueMember);
  await redisClient.zadd(window10sKey, now, uniqueMember);

  // Clean old window records
  await redisClient.zremrangebyscore(window1sKey, '-inf', cutoff1s);
  await redisClient.zremrangebyscore(window10sKey, '-inf', cutoff10s);

  // Count requests in current windows
  const qps = await redisClient.zcount(window1sKey, cutoff1s, now);
  const count10s = await redisClient.zcount(window10sKey, cutoff10s, now);
  const qps10s = count10s / 10.0;

  // Compute or update baseline EMA for this client
  let baseline = baselineCache.get(fingerprintHash);
  if (!baseline) {
    baseline = { mean: 1.0, variance: 0.5, count: 1, lastUpdated: now };
    baselineCache.set(fingerprintHash, baseline);
  } else {
    const alpha = 0.15;
    const diff = qps - baseline.mean;
    baseline.mean = baseline.mean + alpha * diff;
    baseline.variance = (1 - alpha) * baseline.variance + alpha * (diff * diff);
    baseline.count += 1;
    baseline.lastUpdated = now;
  }

  const stdDev = Math.max(Math.sqrt(baseline.variance), 0.8);
  const zScore = parseFloat(((qps - baseline.mean) / stdDev).toFixed(2));

  // Compute 0-100 Burst Anomaly Score
  let burstScore = 0;
  let isBurst = false;
  const reasons = [];

  if (qps >= config.thresholds.burstReqPerSecHardLimit) {
    burstScore = 100;
    isBurst = true;
    reasons.push(`Extreme QPS limit breached: ${qps} req/s (hard ceiling: ${config.thresholds.burstReqPerSecHardLimit})`);
  } else if (zScore >= config.thresholds.burstZScoreThreshold && qps > 3) {
    isBurst = true;
    burstScore = Math.min(100, Math.round((zScore - 1.5) * 22 + qps * 2.5));
    reasons.push(`Statistical rate anomaly: Z-Score ${zScore} (baseline: ${baseline.mean.toFixed(1)} req/s, actual: ${qps} req/s)`);
  } else if (qps > 8) {
    burstScore = Math.min(60, Math.round(qps * 5));
    reasons.push(`Elevated continuous throughput: ${qps} req/s`);
  }

  return {
    burstScore,
    isBurst,
    qps,
    qps10s,
    zScore,
    baselineMean: parseFloat(baseline.mean.toFixed(2)),
    reasons
  };
}

export default { detectBurst };
