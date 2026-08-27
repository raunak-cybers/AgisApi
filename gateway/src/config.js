import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.GATEWAY_PORT || '8000', 10),
  targetUrl: process.env.GATEWAY_TARGET_URL || 'http://localhost:8003',
  detectionEngineUrl: process.env.DETECTION_ENGINE_URL || 'http://localhost:8001',
  adminApiUrl: process.env.ADMIN_API_URL || 'http://localhost:8002',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379'
};
