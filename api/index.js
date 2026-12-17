const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('../server/routes/auth');
const storyRoutes = require('../server/routes/stories');
const userRoutes = require('../server/routes/users');

const app = express();

// Cache da conexão entre invocações quentes da função serverless.
let connectionPromise = global.__universoMongoPromise;

function connectDatabase() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!process.env.MONGODB_URI) {
    const error = new Error('MONGODB_URI não configurada no ambiente');
    error.code = 'DB_NOT_CONFIGURED';
    return Promise.reject(error);
  }
  if (!connectionPromise) {
    mongoose.set('bufferCommands', false);
    connectionPromise = mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 5,
    }).catch((error) => {
      connectionPromise = undefined;
      global.__universoMongoPromise = undefined;
      throw error;
    });
    global.__universoMongoPromise = connectionPromise;
  }
  return connectionPromise;
}

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));

// Health ANTES do middleware de banco: diagnostica sem depender do Mongo.
// Antes ele ficava atrás do middleware e retornava 500 genérico, escondendo
// justamente a causa (banco inacessível / variável ausente).
app.get('/api/health', async (_req, res) => {
  const config = {
    mongodbUri: Boolean(process.env.MONGODB_URI),
    jwtSecret: Boolean(process.env.JWT_SECRET),
    email: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
  };
  let database = 'disconnected';
  try {
    await connectDatabase();
    database = 'connected';
  } catch (error) {
    database = error.code === 'DB_NOT_CONFIGURED' ? 'not-configured' : 'unreachable';
    console.error('Health: banco indisponível:', error.message);
  }
  const ok = database === 'connected' && config.jwtSecret;
  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    database,
    config,
    runtime: 'vercel',
  });
});

app.use(async (_req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    console.error('Banco indisponível:', error.message);
    res.status(503).json({
      code: 'DATABASE_UNAVAILABLE',
      message: 'O serviço está temporariamente indisponível. Tente novamente em alguns minutos.',
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/users', userRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Rota não encontrada' });
});

app.use((error, _req, res, _next) => {
  console.error('Erro não tratado:', error);
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Corpo da requisição inválido' });
  }
  res.status(500).json({ message: 'Erro interno do servidor' });
});

module.exports = app;
