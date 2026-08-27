import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.DETECTION_ENGINE_PORT || '8001', 10),
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  databaseUrl: process.env.DATABASE_URL || 'postgres://sentinel:gatepass2026@localhost:5432/sentinelgate',
  adminApiUrl: process.env.ADMIN_API_URL || 'http://localhost:8002',
  thresholds: {
    burstZScoreThreshold: parseFloat(process.env.BURST_Z_SCORE_THRESHOLD || '2.5'),
    burstReqPerSecHardLimit: 40,
    rotationWindowSeconds: parseInt(process.env.ROTATION_WINDOW_SECONDS || '30', 10),
    clusterSimilarityThreshold: parseFloat(process.env.CLUSTER_SIMILARITY_THRESHOLD || '0.82'),
    timingMinVariance: parseFloat(process.env.TIMING_ENTROPY_MIN_VARIANCE || '0.05'),
    riskBands: {
      allowMax: 40,
      tarpitMax: 65,
      challengeMax: 84,
      blockMin: 85
    }
  }
};
