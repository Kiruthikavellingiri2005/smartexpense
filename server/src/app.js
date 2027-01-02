const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const groupRoutes = require('./routes/groupRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const settlementRoutes = require('./routes/settlementRoutes');
const videoRoutes = require('./routes/videoRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const createApp = () => {
  const app = express();

  app.use(helmet());

  const normalizeOrigin = (origin) => String(origin || '').trim().replace(/\/+$/, '');

  const defaultAllowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://client-knuoex54g-kovai-cars.vercel.app',
    'https://client-iota-mocha-12.vercel.app',
  ];

  const allowedOriginPatterns = [
    /^https:\/\/(client|smart[-_]?expense|expense[-_]?splitter)[a-z0-9-]*\.vercel\.app$/i,
    /^https:\/\/[a-z0-9-]+-kovai-cars\.vercel\.app$/i,
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i,
  ];

  const envAllowedOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  const allowedOrigins = Array.from(new Set([...defaultAllowedOrigins, ...envAllowedOrigins]));

  const corsOptions = {
    origin: (origin, callback) => {
      const cleanOrigin = normalizeOrigin(origin);
      if (
        !cleanOrigin ||
        allowedOrigins.includes(cleanOrigin) ||
        allowedOrigins.includes('*') ||
        allowedOriginPatterns.some((pattern) => pattern.test(cleanOrigin))
      ) {
        return callback(null, true);
      }
      console.warn(`[CORS Blocked] Origin not allowed: ${cleanOrigin}`);
      const err = new Error(`Not allowed by CORS: ${cleanOrigin}`);
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  app.use(express.json({ limit: '1mb' }));

  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      service: 'Smart Expense Splitter & Group Wallet API',
      status: 'running',
      health: '/api/health',
    });
  });

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      success: true,
      service: 'Smart Expense Splitter & Group Wallet API',
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/groups', groupRoutes);
  app.use('/api/expenses', expenseRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/settlements', settlementRoutes);
  app.use('/api/videos', videoRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
