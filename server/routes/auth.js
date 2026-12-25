const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RateLimit = require('../models/RateLimit');
const { auth } = require('../middleware/auth');
const { sendPasswordResetEmail } = require('../utils/email');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Rate-limit no Mongo: em serverless cada instancia tem memoria propria,
// entao a contagem local nao segurava forca bruta entre invocacoes.
// Se o banco falhar, cai para a contagem em memoria (nunca trava o login
// legitimo por falha da barreira).
const attempts = new Map();
function rateLimitMemory(key, max, windowMs) {
  const now = Date.now();
  const entry = attempts.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) { entry.count = 0; entry.resetAt = now + windowMs; }
  entry.count += 1;
  attempts.set(key, entry);
  return entry.count <= max;
}
async function rateLimit(key, max, windowMs) {
  try {
    const now = new Date();
    const active = await RateLimit.findOneAndUpdate(
      { key, resetAt: { $gt: now } },
      { $inc: { count: 1 } },
      { new: true },
    );
    if (active) return active.count <= max;
    await RateLimit.findOneAndUpdate(
      { key },
      { $set: { count: 1, resetAt: new Date(now.getTime() + windowMs) } },
      { upsert: true },
    );
    return true;
  } catch (error) {
    console.error('Rate-limit no banco falhou, usando memoria:', error.message);
    return rateLimitMemory(key, max, windowMs);
  }
}
const clientKey = (req, scope, email) => `${scope}:${req.ip || 'unknown'}:${email || ''}`;

function requireJwtSecret(res) {
  if (process.env.JWT_SECRET) return true;
  console.error('JWT_SECRET não configurada no ambiente');
  res.status(503).json({
    code: 'AUTH_NOT_CONFIGURED',
    message: 'O serviço de contas está temporariamente indisponível. Tente novamente em alguns minutos.',
  });
  return false;
}

function signToken(user) {
  return jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function handleAuthError(error, res, context) {
  console.error(`Erro em ${context}:`, error);
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'email';
    return res.status(409).json({
      code: 'ACCOUNT_FIELD_IN_USE',
      field,
      message: field === 'email'
        ? 'Este e-mail já está associado a uma conta. Tente entrar ou recuperar a senha.'
        : 'Este nome de usuário já está em uso. Escolha outro.',
    });
  }
  if (error.name === 'ValidationError') {
    const first = Object.values(error.errors)[0];
    return res.status(400).json({ message: first ? first.message : 'Dados inválidos' });
  }
  return res.status(500).json({ message: 'Erro interno do servidor. Tente novamente.' });
}

// Registrar usuário
router.post('/register', async (req, res) => {
  try {
    if (!requireJwtSecret(res)) return;
    const { username, email, password, role = 'reader', ageConfirmed } = req.body || {};
    const normalizedUsername = typeof username === 'string' ? username.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!(await rateLimit(clientKey(req, 'register', normalizedEmail), 10, 15 * 60 * 1000))) {
      return res.status(429).json({ message: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' });
    }
    if (normalizedUsername.length < 3 || normalizedUsername.length > 50) {
      return res.status(400).json({ message: 'Escolha um nome de exibição entre 3 e 50 caracteres.' });
    }
    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Informe um e-mail válido.' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'A senha precisa ter pelo menos 8 caracteres.' });
    }
    if (ageConfirmed !== true) {
      return res.status(400).json({ message: 'Para criar a conta, confirme que você tem 13 anos ou mais.' });
    }
    if (!['reader', 'author'].includes(role)) {
      return res.status(400).json({ message: 'Papel de usuário inválido.' });
    }

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });
    if (existingUser) {
      const duplicateField = existingUser.email === normalizedEmail ? 'email' : 'username';
      return res.status(409).json({
        code: 'ACCOUNT_FIELD_IN_USE',
        field: duplicateField,
        message: duplicateField === 'email'
          ? 'Este e-mail já está associado a uma conta. Tente entrar ou recuperar a senha.'
          : 'Este nome de usuário já está em uso. Escolha outro.',
      });
    }

    const user = new User({ username: normalizedUsername, email: normalizedEmail, password, role, ageConfirmedAt: new Date() });
    await user.save();

    res.status(201).json({
      message: 'Conta criada com sucesso. Bem-vindo(a) ao Universo!',
      token: signToken(user),
      user: user.getPublicProfile(),
    });
  } catch (error) {
    handleAuthError(error, res, 'registro');
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    if (!requireJwtSecret(res)) return;
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ message: 'Informe e-mail e senha.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!(await rateLimit(clientKey(req, 'login', normalizedEmail), 15, 15 * 60 * 1000))) {
      return res.status(429).json({ message: 'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    // Mensagem única para e-mail inexistente e senha errada (não revela cadastro).
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        message: 'E-mail ou senha não conferem. Confira os dados ou use "Esqueci minha senha".',
      });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Esta conta está desativada. Fale com o suporte.' });
    }

    res.json({
      message: 'Login realizado com sucesso',
      token: signToken(user),
      user: user.getPublicProfile(),
    });
  } catch (error) {
    handleAuthError(error, res, 'login');
  }
});

// Solicitar recuperação de senha (resposta sempre genérica)
router.post('/forgot-password', async (req, res) => {
  const generic = {
    message: 'Se este e-mail tiver uma conta, enviamos um link para redefinir a senha. Confira sua caixa de entrada e o spam.',
  };
  try {
    const { email } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Informe um e-mail válido.' });
    }
    if (!(await rateLimit(clientKey(req, 'forgot', normalizedEmail), 5, 60 * 60 * 1000))) {
      return res.status(429).json({ message: 'Muitos pedidos de recuperação. Aguarde um pouco e tente de novo.' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (user && user.isActive) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      user.resetPasswordTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();
      const appUrl = (process.env.APP_URL || 'https://universohistorias.vercel.app').replace(/\/$/, '');
      await sendPasswordResetEmail(normalizedEmail, `${appUrl}/login?mode=reset&token=${rawToken}`);
    }
    return res.json(generic);
  } catch (error) {
    console.error('Erro em recuperação de senha:', error);
    return res.json(generic);
  }
});

// Redefinir senha com o token do e-mail
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body || {};
    if (typeof token !== 'string' || !token) {
      return res.status(400).json({ message: 'Link de recuperação inválido. Peça um novo em "Esqueci minha senha".' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'A nova senha precisa ter pelo menos 8 caracteres.' });
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordTokenHash +resetPasswordExpires');
    if (!user) {
      return res.status(400).json({ message: 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".' });
    }
    user.password = password;
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    return res.json({ message: 'Senha redefinida com sucesso. Agora é só entrar.' });
  } catch (error) {
    handleAuthError(error, res, 'redefinição de senha');
  }
});

// Verificar token
router.get('/verify', auth, async (req, res) => {
  res.json({ user: req.user.getPublicProfile() });
});

// Logout (cliente remove token)
router.post('/logout', (_req, res) => {
  res.json({ message: 'Logout realizado com sucesso' });
});

module.exports = router;
