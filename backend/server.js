const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { env, getConfigStatus } = require('./config/env');
const { connectDB, isDBConnected, getDBError } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const documentRoutes = require('./routes/documentRoutes');
const chatRoutes = require('./routes/chatRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Security headers
app.use(helmet());

// // CORS configuration
// const allowedOrigins = new Set([
//   env.CLIENT_URL,
//   'http://localhost:5173',
//   'http://127.0.0.1:5173',
// ]);



const allowedOrigins = new Set([
  env.CLIENT_URL,
  'https://lexorafrontend.onrender.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy.'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Rate limiters
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again in a few minutes.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes.',
  },
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'AI processing rate limit reached. Please wait a few minutes.',
  },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/chat', aiLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  const config = getConfigStatus();
  res.json({
    success: true,
    service: 'LEXORA Legal Research API',
    status: 'running',
    database: {
      connected: isDBConnected(),
      error: isDBConnected() ? null : getDBError(),
    },
    configuration: config,
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/chat', chatRoutes);

// Error handlers
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  const server = app.listen(env.PORT, () => {
    console.log(`[LEXORA] API server listening on http://localhost:${env.PORT}`);
    const status = getConfigStatus();
    if (!status.mongodbConfigured || !status.geminiConfigured || !status.jwtConfigured) {
      console.warn('[LEXORA] Configuration check:', status);
    }
  });
  return server;
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
