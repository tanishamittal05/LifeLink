/**
 * LifeLink Backend - Environment Configuration
 * Centralized, validated environment configuration with reliable fallbacks.
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'lifelink_fallback_dev_secret_2026_xyz',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  corsOrigins: process.env.CORS_ORIGIN 
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) 
    : ['http://localhost:5173', 'http://localhost:5174'],
  osrmBaseUrl: process.env.OSRM_BASE_URL || 'https://router.project-osrm.org',
  fastApiAiUrl: process.env.FASTAPI_AI_URL || 'http://localhost:8000/api/v1',
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
  sosRateLimitMax: parseInt(process.env.SOS_RATE_LIMIT_MAX, 10) || 20,
};

module.exports = config;
