const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('../server/routes/auth');
const storyRoutes = require('../server/routes/stories');
const userRoutes = require('../server/routes/users');
const analyticsRoutes = require('../server/routes/analytics');
const reportRoutes = require('../server/routes/reports');
const notificationRoutes = require('../server/routes/notifications');
const contactRoutes = require('../server/routes/contact');
const retentionRoutes = require('../server/routes/retention');
const clientErrorRoutes = require('../server/routes/clientErrors');const {
  inspectMongoUri,
  sanitizeMongoError,
  classifyError,
  RETRYABLE_CATEGORIES,
} = require('../server/utils/dbDiagnostics');

const app = express();
// Atras do proxy da Vercel: sem isso req.ip e o IP do proxy e o
// rate-limit de login vira um balde unico para todo mundo.
app.set('trust proxy', 1);

// Timeouts pensados para função serverless (limite curto por invocação):
// seleção/conexão em 4s permitem um retry único dentro do orçamento,
// em vez de um timeout longo virar "unreachable" genérico ou estourar
// o limite da função.
const MONGO_OPTIONS = {
  serverSelectionTimeoutMS: 4000,
  connectTimeoutMS: 4000,
  socketTimeoutMS: 10000,
  maxPoolSize: 5,
  minPoolSize: 0,
  // Banco fixo no código: URI sem nome cairia no banco padrao 'test'.
  // authSource admin: o Database User do Atlas vive no banco admin;
  // sem isso, nomear o banco na URI gera 'bad auth'.
  dbName: 'universo-historias',
  authSource: 'admin',
};

// Cache da conexão entre invocações quentes da função serverless.
let connectionPromise = global.__universoMongoPromise;

function resetConnectionCache() {
  connectionPromise = undefined;
  global.__universoMongoPromise = undefined;
}

async function attemptConnect() {
  mongoose.set('bufferCommands', false);
  // Trim defensivo: espaço/quebra de linha colados na variável da Vercel
  // são causa clássica de falha; o diagnóstico ainda reporta o problema.
  await mongoose.connect(process.env.MONGODB_URI.trim(), MONGO_OPTIONS);
}

function connectDatabase({ retry = false } = {}) {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve({ attempts: 0, cached: true });
  }
  if (!process.env.MONGODB_URI) {
    const error = new Error('MONGODB_URI não configurada no ambiente');
    error.code = 'DB_NOT_CONFIGURED';
    error.attempts = 0;
    return Promise.reject(error);
  }
  if (!connectionPromise) {
    connectionPromise = (async () => {
      let attempts = 0;
      try {
        attempts += 1;
        await attemptConnect();
      } catch (firstError) {
        // Retry único e curto só para falhas transitórias de rede/seleção;
        // autenticação e URI inválida não melhoram tentando de novo.
        if (!retry || !RETRYABLE_CATEGORIES.has(classifyError(firstError))) {
          firstError.attempts = attempts;
          throw firstError;
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
        attempts += 1;
        try {
          await attemptConnect();
        } catch (secondError) {
          secondError.attempts = attempts;
          throw secondError;
        }
      }
      return { attempts, cached: false };
    })().catch((error) => {
      resetConnectionCache();
      throw error;
    });
    global.__universoMongoPromise = connectionPromise;
  }
  return connectionPromise;
}

// Ping real com teto curto: readyState 1 pode ser conexão morta em
// invocação quente reaproveitada.
async function pingDatabase(timeoutMs = 3000) {
  const ping = mongoose.connection.db.admin().ping();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error('Ping ao MongoDB excedeu o tempo limite');
      error.name = 'MongoServerSelectionError';
      reject(error);
    }, timeoutMs);
  });
  try {
    await Promise.race([ping, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));

// Health ANTES do middleware de banco: diagnostica sem depender do Mongo.
// Quando degradado, inclui diagnóstico sanitizado (formato da URI em
// booleanos + nome/código/categoria do erro), nunca a connection string.
app.get('/api/health', async (_req, res) => {
  const startedAt = Date.now();
  const config = {
    mongodbUri: Boolean(process.env.MONGODB_URI),
    jwtSecret: Boolean(process.env.JWT_SECRET),
    email: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
    // Sem expor valores: 'reader-ready' = domínio próprio verificado no
    // remetente; 'owner-only' = remetente de teste do Resend (só chega
    // ao dono da conta); 'not-configured' = sem chave/remetente.
    emailMode: !(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)
      ? 'not-configured'
      : /@resend\.dev>?\s*$/i.test(process.env.EMAIL_FROM.trim())
        ? 'owner-only'
        : 'reader-ready',
  };
  const diagnostics = {
    uri: inspectMongoUri(process.env.MONGODB_URI),
    error: null,
    attempts: 0,
    latencyMs: null,
  };
  let database = 'disconnected';
  try {
    const result = await connectDatabase({ retry: true });
    diagnostics.attempts = result.attempts;
    await pingDatabase();
    database = 'connected';
  } catch (error) {
    diagnostics.attempts = error.attempts ?? diagnostics.attempts;
    diagnostics.error = sanitizeMongoError(error, process.env.MONGODB_URI);
    database = error.code === 'DB_NOT_CONFIGURED' ? 'not-configured' : 'unreachable';
    console.error('Health: banco indisponível:', JSON.stringify(diagnostics.error));
    // Conexão morta não pode ficar cacheada para a próxima invocação.
    resetConnectionCache();
    mongoose.disconnect().catch(() => {});
  }
  diagnostics.latencyMs = Date.now() - startedAt;
  const ok = database === 'connected' && config.jwtSecret;
  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    database,
    config,
    diagnostics,
    runtime: 'vercel',
  });
});

app.use(async (_req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    console.error(
      'Banco indisponível:',
      JSON.stringify(sanitizeMongoError(error, process.env.MONGODB_URI)),
    );
    res.status(503).json({
      code: 'DATABASE_UNAVAILABLE',
      message: 'O serviço está temporariamente indisponível. Tente novamente em alguns minutos.',
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api', retentionRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/client-errors', clientErrorRoutes);app.use('/api', analyticsRoutes);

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
