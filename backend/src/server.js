require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { init } = require('./db');

const app = express();
const PORT = process.env.PORT || 8080;

// ─── CORS ──────────────────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://localhost:4173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin) || origin.endsWith('.azurestaticapps.net')) {
        return callback(null, true);
      }
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json());

// ─── Health check (before DB init so Azure can ping it) ────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', service: 'TaskFlow Pro API', timestamp: new Date().toISOString() });
});

// ─── Initialise database then mount routes ─────────────────────────────────
init()
  .then(() => {
    // Routes are required after DB is ready so they can use the db module
    const authRoutes    = require('./routes/auth');
    const projectRoutes = require('./routes/projects');
    const taskRoutes    = require('./routes/tasks');

    app.use('/api/auth',     authRoutes);
    app.use('/api/projects', projectRoutes);
    app.use('/api/tasks',    taskRoutes);

    // 404
    app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

    // Global error handler
    app.use((err, req, res, next) => {
      console.error('Unhandled error:', err.stack);
      res.status(500).json({ error: 'Internal server error' });
    });

    app.listen(PORT, () => {
      console.log(`🚀 TaskFlow Pro API running on http://localhost:${PORT}`);
      console.log(`📊 Health: http://localhost:${PORT}/api/health`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to initialise database:', err);
    process.exit(1);
  });
