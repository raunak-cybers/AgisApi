import { config } from '../config.js';

// Cache recent request timestamps per client: fingerprint -> [t1, t2, t3, ...]
const clientTimingHistory = new Map();

/**
 * Computes Shannon Entropy over discrete interval bins (in ms)
 */
function computeEntropy(intervals) {
  if (intervals.length < 3) return 1.0;

  // Bin intervals into buckets: [0-50, 51-150, 151-400, 401-1000, 1001-3000, >3000]
  const bins = [0, 0, 0, 0, 0, 0];
  for (const val of intervals) {
    if (val <= 50) bins[0]++;
    else if (val <= 150) bins[1]++;
    else if (val <= 400) bins[2]++;
    else if (val <= 1000) bins[3]++;
    else if (val <= 3000) bins[4]++;
    else bins[5]++;
  }

  let entropy = 0;
  const n = intervals.length;
  for (const count of bins) {
    if (count > 0) {
      const p = count / n;
      entropy -= p * Math.log2(p);
    }
  }

  // Max entropy for 6 bins is log2(6) ≈ 2.585
  return entropy / 2.585;
}

/**
 * Behavioral Biometrics & Timing Entropy Scorer
 */
export async function scoreBehavior({ fingerprintHash, timestamp = Date.now(), userAgent = '' }) {
  if (!clientTimingHistory.has(fingerprintHash)) {
    clientTimingHistory.set(fingerprintHash, []);
  }

  const times = clientTimingHistory.get(fingerprintHash);
  times.push(timestamp);

  // Keep last 25 timestamps
  if (times.length > 25) {
    times.shift();
  }

  // If insufficient sample size, assign neutral score
  if (times.length < 4) {
    return {
      entropyScore: 0,
      isBotTiming: false,
      meanIntervalMs: null,
      coefficientOfVariation: null,
      shannonEntropy: 1.0,
      reasons: []
    };
  }

  // Compute inter-request delta intervals
  const intervals = [];
  for (let i = 1; i < times.length; i++) {
    intervals.push(Math.max(1, times[i] - times[i - 1]));
  }

  const sum = intervals.reduce((a, b) => a + b, 0);
  const mean = sum / intervals.length;

  const sqDiffs = intervals.map(v => Math.pow(v - mean, 2));
  const variance = sqDiffs.reduce((a, b) => a + b, 0) / intervals.length;
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? stdDev / mean : 0; // Coefficient of Variation

  const normalizedEntropy = computeEntropy(intervals);

  let entropyScore = 0;
  let isBotTiming = false;
  const reasons = [];

  // Superhuman speed check (< 40ms continuous interval)
  if (mean < 40) {
    isBotTiming = true;
    entropyScore = 95;
    reasons.push(`Superhuman request cadence: Mean interval ${Math.round(mean)}ms across ${intervals.length} requests`);
  }
  // Robotic periodic timer check (Near-zero jitter, e.g. exactly every 100ms or 200ms)
  else if (cv < config.thresholds.timingMinVariance && intervals.length >= 6) {
    isBotTiming = true;
    entropyScore = 90;
    reasons.push(`Zero-jitter execution loop: Periodic coefficient of variation ${(cv).toFixed(3)} (strict automated loop)`);
  }
  // Low entropy script loop
  else if (normalizedEntropy < 0.25 && intervals.length >= 6) {
    isBotTiming = true;
    entropyScore = 75;
    reasons.push(`Low timing entropy (${normalizedEntropy.toFixed(2)}): Concentrated deterministic interval distribution`);
  } else if (mean < 150) {
    entropyScore = 40;
    reasons.push(`Rapid sequential navigation: Mean interval ${Math.round(mean)}ms`);
  }

  // User-Agent suspicious bot signatures
  const uaLower = (userAgent || '').toLowerCase();
  if (uaLower.includes('python') || uaLower.includes('curl') || uaLower.includes('postman') || uaLower.includes('axios') || uaLower.includes('go-http')) {
    entropyScore = Math.min(100, entropyScore + 30);
    reasons.push(`Automated HTTP client library User-Agent: '${userAgent}'`);
  }

  return {
    entropyScore,
    isBotTiming,
    meanIntervalMs: Math.round(mean),
    coefficientOfVariation: parseFloat(cv.toFixed(3)),
    shannonEntropy: parseFloat(normalizedEntropy.toFixed(2)),
    reasons
  };
}

export default { scoreBehavior };
