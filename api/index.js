const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('../server/routes/auth');
const storyRoutes = require('../server/routes/stories');
const userRoutes = require('../server/routes/users');

const app = express();
let connectionPromise;

function connectDatabase() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI não configurada');

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    }).catch((error) => {
      connectionPromise = undefined;
      throw error;
    });
  }

  return connectionPromise;
}

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(async (_req, _res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/users', userRoutes);
app.get('/api/health', (_req, res) => res.json({
  status: 'ok',
  database: mongoose.connection.readyState === 1 ? 'connected' : 'connecting',
  runtime: 'vercel',
}));

app.use((error, _req, res, _next) => {
  console.error('Erro não tratado:', error);
  res.status(500).json({ message: 'Erro interno do servidor' });
});

module.exports = app;
