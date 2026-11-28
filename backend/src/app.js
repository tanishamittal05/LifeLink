/**
 * LifeLink - Express Application Assembly
 * Configures middleware, security, routes, and global error handling.
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config/env');
const { formatSuccess } = require('./utils/responseFormatter');
const { generalLimiter } = require('./middleware/rateLimiter');
const csrfProtection = require('./middleware/csrfMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const { store } = require('./repositories/inMemoryStore');

const app = express();

// Security Headers via Helmet
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Cross-Origin Resource Sharing
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, Postman)
      if (!origin) return callback(null, true);
      if (
        config.corsOrigins.includes(origin) ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:')
      ) {
        return callback(null, true);
      }
      callback(new Error(`Origin '${origin}' not allowed by LifeLink CORS policy.`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-CSRF-Token',
      'x-guest-access-token',
    ],
  })
);

// Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// General Rate Limiting
app.use('/api/', generalLimiter);

// CSRF Mitigation
app.use('/api/', csrfProtection);

// Root Health & Telemetry Status Endpoint
app.get('/api/v1/health', (req, res) => {
  return formatSuccess(res, 200, 'LifeLink Health Intelligence API is operational', {
    status: 'ONLINE',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
    version: '1.0.0-phase3',
    inMemoryStore: {
      usersCount: store.getUsers().length,
      hospitalsCount: store.getHospitals().length,
      doctorsCount: store.getDoctors().length,
      ambulancesCount: store.getAmbulances().length,
      emergenciesCount: store.getEmergencies().length,
      auditLogsCount: store.getAuditLogs().length,
      revokedTokensCount: store.getRevokedTokens().size,
      note: 'In-memory data resets when backend process restarts.',
    },
    disclaimer: 'LifeLink is an academic capstone prototype. In real-life emergencies, dial 112 / 102 immediately.',
  });
});

const authRoutes = require('./routes/authRoutes');
const emergencyRoutes = require('./routes/emergencyRoutes');
const hospitalRoutes = require('./routes/hospitalRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const ambulanceRoutes = require('./routes/ambulanceRoutes');

const dashboardRoutes = require('./routes/dashboardRoutes');
const auditLogRoutes = require('./routes/auditLogRoutes');
const aiRoutes = require('./routes/aiRoutes');

// Feature Module Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/emergencies', emergencyRoutes);
app.use('/api/v1/hospitals', hospitalRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/ambulances', ambulanceRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/audit-logs', auditLogRoutes);
app.use('/api/v1/ai', aiRoutes);

// 404 Handler
app.use(notFoundHandler);

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
