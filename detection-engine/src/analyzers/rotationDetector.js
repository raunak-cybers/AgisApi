import { redisClient } from '../db/redisClient.js';
import { config } from '../config.js';

// In-memory sliding history for (Fingerprint -> Set of IPs & Tokens) and (Token -> Set of IPs)
const rotationHistory = new Map();

/**
 * IP & Token Rotation Detector
 * Identifies clients cycling through multiple IP addresses or authentication tokens
 * in short succession to bypass per-IP or per-token rate limits.
 */
export async function detectRotation({ fingerprintHash, ipAddress, token = null, timestamp = Date.now() }) {
  const windowMs = config.thresholds.rotationWindowSeconds * 1000;
  const now = timestamp;

  // Key tracking by fingerprint
  if (!rotationHistory.has(fingerprintHash)) {
    rotationHistory.set(fingerprintHash, {
      ips: [],
      tokens: [],
      lastUpdated: now
    });
  }

  const record = rotationHistory.get(fingerprintHash);
  record.lastUpdated = now;

  // Add current IP & Token with timestamps
  record.ips.push({ ip: ipAddress, time: now });
  if (token) {
    record.tokens.push({ token, time: now });
  }

  // Prune entries older than sliding window
  const cutoff = now - windowMs;
  record.ips = record.ips.filter(entry => entry.time >= cutoff);
  record.tokens = record.tokens.filter(entry => entry.time >= cutoff);

  // Calculate unique counts in current sliding window
  const uniqueIPs = Array.from(new Set(record.ips.map(e => e.ip)));
  const uniqueTokens = Array.from(new Set(record.tokens.map(e => e.token)));

  const ipCount = uniqueIPs.length;
  const tokenCount = uniqueTokens.length;

  let rotationScore = 0;
  let isRotating = false;
  const reasons = [];

  // If a single fingerprint cycles through >= 3 distinct IPs in 30 seconds
  if (ipCount >= 3) {
    isRotating = true;
    rotationScore = Math.min(100, Math.round((ipCount - 1) * 30 + (tokenCount > 1 ? 20 : 0)));
    reasons.push(`Rapid IP hopping: Client fingerprint traversed ${ipCount} distinct IP addresses in ${config.thresholds.rotationWindowSeconds}s`);
  } else if (ipCount === 2 && record.ips.length >= 6) {
    rotationScore = 45;
    reasons.push(`Alternating dual-IP pattern detected across consecutive requests`);
  }

  // If multiple distinct auth tokens are cycled by the same fingerprint
  if (tokenCount >= 3) {
    isRotating = true;
    rotationScore = Math.max(rotationScore, Math.min(100, Math.round(tokenCount * 25)));
    reasons.push(`Token cycling evasion: ${tokenCount} different authorization tokens cycled within ${config.thresholds.rotationWindowSeconds}s`);
  }

  return {
    rotationScore,
    isRotating,
    uniqueIpCount: ipCount,
    uniqueTokenCount: tokenCount,
    ipList: uniqueIPs,
    tokenList: uniqueTokens,
    reasons
  };
}

export default { detectRotation };
