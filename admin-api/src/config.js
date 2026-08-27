import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.ADMIN_API_PORT || '8002', 10),
  jwtSecret: process.env.JWT_SECRET || 'sentinelgate_jwt_secret_key_2026_production_safe_super_secure',
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'sentinelgate2026!',
  corsOrigin: process.env.CORS_ORIGIN || '*'
};
