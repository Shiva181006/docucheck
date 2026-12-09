const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const documentRoutes = require('./routes/documentRoutes');
const reportRoutes = require('./routes/reportRoutes');
const meRoutes = require('./routes/meRoutes');
const { apiLimiter, authLimiter } = require('./middleware/rateLimitMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Set security-related HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'same-site' },
    referrerPolicy: { policy: 'no-referrer' },
  })
);

// Restrict cross-origin requests strictly to the configured frontend origin
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Parse JSON payloads with a strict size limit to prevent memory exhaustion
app.use(express.json({ limit: '100kb' }));

// Baseline API rate limiting
app.use('/api', apiLimiter);

// Health check endpoint for uptime monitoring and quick diagnostics
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'docucheck-api',
    retentionHours: env.RETENTION_HOURS,
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes protected by strict rate limiting
app.use('/api/auth', authLimiter, authRoutes);

// Protected user, application, document & report routes
app.use('/api/me', meRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/reports', reportRoutes);

// 404 and global error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
