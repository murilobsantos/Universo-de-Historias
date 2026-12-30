const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/auth');
const storyRoutes = require('./routes/stories');
const userRoutes = require('./routes/users');
const analyticsRoutes = require('./routes/analytics');
const reportRoutes = require('./routes/reports');
const notificationRoutes = require('./routes/notifications');
const contactRoutes = require('./routes/contact');
const retentionRoutes = require('./routes/retention');
const clientErrorRoutes = require('./routes/clientErrors');
dotenv.config();

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;
const requiredEnvironment = ['MONGODB_URI', 'JWT_SECRET'];
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]);

if (missingEnvironment.length > 0) {
  throw new Error(`Variáveis obrigatórias ausentes: ${missingEnvironment.join(', ')}`);
}

// Middleware
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const isVercelProjectOrigin = (origin) => /^https:\/\/universohistorias(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || isVercelProjectOrigin(origin)) return callback(null, true);
    return callback(new Error('Origem não permitida pelo CORS'));
  },
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400,
}));
app.use((_req, res, next) => { res.vary('Origin'); next(); });
app.use(express.json({ limit: '5mb' }));

// Conexão MongoDB (mesmos timeouts curtos da função serverless)
const { sanitizeMongoError } = require('./utils/dbDiagnostics');
mongoose.connect(process.env.MONGODB_URI.trim(), {
  serverSelectionTimeoutMS: 4000,
  connectTimeoutMS: 4000,
  socketTimeoutMS: 10000,
  maxPoolSize: 5,
  minPoolSize: 0,
  dbName: 'universo-historias',
  authSource: 'admin',
})
.then(() => console.log('Conectado ao MongoDB'))
.catch(err => console.error(
  'Erro ao conectar ao MongoDB:',
  JSON.stringify(sanitizeMongoError(err, process.env.MONGODB_URI)),
));

// Rotas
app.use('/api/auth', authRoutes);
app.use('/api', retentionRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/client-errors', clientErrorRoutes);app.use('/api', analyticsRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'connecting' });
});

// Rota de teste
app.get('/', (req, res) => {
  res.json({ message: 'API do Universo de Historias funcionando!' });
});

// Middleware de erro
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Algo deu errado!' });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
