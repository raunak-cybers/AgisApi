import { detectBurst } from './burstDetector.js';
import { detectRotation } from './rotationDetector.js';
import { analyzeFingerprintCluster } from './fingerprintCluster.js';
import { scoreBehavior } from './behaviorScorer.js';
import { WhitelistEntry } from '../models/WhitelistEntry.js';
import { ClientProfile } from '../models/ClientProfile.js';
import { Incident } from '../models/Incident.js';
import { config } from '../config.js';

/**
 * SentinelGate Composite Risk Score Engine
 * Fuses multi-layer signals, checks whitelist rules, updates client profiles,
 * and yields definitive action and explanatory trace.
 */
export async function evaluateRisk({
  fingerprintHash,
  ipAddress,
  userAgent = '',
  headerSignature = '',
  rawHeaders = [],
  apiKey = null,
  token = null,
  endpoint = '/',
  method = 'GET',
  timestamp = Date.now()
}) {
  // 1. Whitelist Evaluation (First Line of Defense)
  const whitelistCheck = await WhitelistEntry.isWhitelisted({
    apiKey,
    ipAddress,
    fingerprintHash
  });

  if (whitelistCheck.whitelisted) {
    return {
      riskScore: 0,
      riskLevel: 'WHITELISTED',
      action: 'ALLOWED',
      isWhitelisted: true,
      whitelistRule: whitelistCheck.rule,
      signals: {
        burstScore: 0,
        rotationScore: 0,
        clusterScore: 0,
        entropyScore: 0
      },
      telemetry: {
        qps: 1,
        zScore: 0,
        uniqueIps: 1,
        clusterSize: 1,
        meanIntervalMs: 1000
      },
      reasons: [`Whitelisted by ${whitelistCheck.matchType} rule: '${whitelistCheck.rule.value}' (${whitelistCheck.rule.description || 'Verified'})`]
    };
  }

  // 2. Parallel Signal Evaluation across 4 Analyzers
  const [burstResult, rotationResult, clusterResult, behaviorResult] = await Promise.all([
    detectBurst({ fingerprintHash, ipAddress, timestamp }),
    detectRotation({ fingerprintHash, ipAddress, token, timestamp }),
    analyzeFingerprintCluster({ fingerprintHash, ipAddress, userAgent, headerSignature, rawHeaders }),
    scoreBehavior({ fingerprintHash, timestamp, userAgent })
  ]);

  // 3. Composite Weighted Risk Math
  // Weights: Burst: 0.30, Rotation: 0.25, Cluster: 0.25, Entropy: 0.20
  const weightedScore = (
    burstResult.burstScore * 0.30 +
    rotationResult.rotationScore * 0.25 +
    clusterResult.clusterScore * 0.25 +
    behaviorResult.entropyScore * 0.20
  );

  // Check previous client history penalties
  let clientProfile = await ClientProfile.findByFingerprint(fingerprintHash);
  let historyPenalty = 0;
  if (clientProfile && clientProfile.status === 'blocked') {
    historyPenalty = 30;
  } else if (clientProfile && clientProfile.blocked_requests > 10) {
    historyPenalty = 15;
  }

  const finalRiskScore = Math.min(100, Math.round(weightedScore + historyPenalty));

  // 4. Graduated Enforcement Action Mapping
  let action = 'ALLOWED';
  let riskLevel = 'LOW';

  if (finalRiskScore >= config.thresholds.riskBands.blockMin) {
    action = 'BLOCKED';
    riskLevel = 'CRITICAL';
  } else if (finalRiskScore > config.thresholds.riskBands.tarpitMax) {
    action = 'CHALLENGED';
    riskLevel = 'HIGH';
  } else if (finalRiskScore > config.thresholds.riskBands.allowMax) {
    action = 'TARPITTED';
    riskLevel = 'MODERATE';
  }

  // Aggregate explainability reasons
  const combinedReasons = [
    ...burstResult.reasons,
    ...rotationResult.reasons,
    ...clusterResult.reasons,
    ...behaviorResult.reasons
  ];

  if (historyPenalty > 0) {
    combinedReasons.push(`Prior violation history penalty (+${historyPenalty} pts)`);
  }

  // 5. Update Persistent Client State
  if (!clientProfile) {
    clientProfile = new ClientProfile({
      fingerprint_hash: fingerprintHash,
      ip_address: ipAddress,
      user_agent: userAgent,
      header_signature: headerSignature,
      status: action === 'BLOCKED' ? 'blocked' : (finalRiskScore > 40 ? 'flagged' : 'monitored'),
      risk_score: finalRiskScore,
      total_requests: 1,
      blocked_requests: action === 'BLOCKED' ? 1 : 0,
      ip_history: [ipAddress],
      token_history: token ? [token] : [],
      behavior_metrics: {
        meanIntervalMs: behaviorResult.meanIntervalMs,
        timingEntropy: behaviorResult.shannonEntropy,
        burstZScore: burstResult.zScore
      },
      flag_reasons: combinedReasons,
      cluster_id: clusterResult.clusterId
    });
  } else {
    clientProfile.total_requests += 1;
    if (action === 'BLOCKED') {
      clientProfile.blocked_requests += 1;
      clientProfile.status = 'blocked';
    } else if (finalRiskScore > 40) {
      clientProfile.status = 'flagged';
    }
    clientProfile.risk_score = finalRiskScore;
    if (!clientProfile.ip_history.includes(ipAddress)) {
      clientProfile.ip_history.push(ipAddress);
    }
    if (token && !clientProfile.token_history.includes(token)) {
      clientProfile.token_history.push(token);
    }
    clientProfile.behavior_metrics = {
      meanIntervalMs: behaviorResult.meanIntervalMs,
      timingEntropy: behaviorResult.shannonEntropy,
      burstZScore: burstResult.zScore
    };
    clientProfile.flag_reasons = combinedReasons;
    clientProfile.cluster_id = clusterResult.clusterId;
  }
  await clientProfile.save();

  // 6. Log incident if suspicious / action taken
  if (action !== 'ALLOWED') {
    await Incident.log({
      client_id: clientProfile.id,
      fingerprint_hash: fingerprintHash,
      ip_address: ipAddress,
      risk_score: finalRiskScore,
      action_taken: action,
      endpoint,
      method,
      anomaly_signals: {
        burstScore: burstResult.burstScore,
        rotationScore: rotationResult.rotationScore,
        clusterScore: clusterResult.clusterScore,
        entropyScore: behaviorResult.entropyScore,
        reasons: combinedReasons
      },
      cluster_id: clusterResult.clusterId
    });
  }

  return {
    riskScore: finalRiskScore,
    riskLevel,
    action,
    isWhitelisted: false,
    clientId: clientProfile.id,
    signals: {
      burstScore: burstResult.burstScore,
      rotationScore: rotationResult.rotationScore,
      clusterScore: clusterResult.clusterScore,
      entropyScore: behaviorResult.entropyScore
    },
    telemetry: {
      qps: burstResult.qps,
      zScore: burstResult.zScore,
      uniqueIps: rotationResult.uniqueIpCount,
      clusterId: clusterResult.clusterId,
      clusterSize: clusterResult.clusterSize,
      meanIntervalMs: behaviorResult.meanIntervalMs,
      timingEntropy: behaviorResult.shannonEntropy
    },
    reasons: combinedReasons
  };
}

export default { evaluateRisk };
