const express = require('express');
const ClientError = require('../models/ClientError');
const { auth } = require('../middleware/auth');
const { rateLimit, clientKey } = require('../utils/rateLimit');

const router = express.Router();
const KINDS = ['render', 'window', 'promise', 'api'];

// Mascara qualquer coisa com cara de e-mail/token antes de gravar.
const scrub = (value, max) => String(value || '')
  .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]')
  .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [token]')
  .replace(/([?&](token|code)=)[^&\s]+/gi, '$1[oculto]')
  .slice(0, max);

const deviceOf = (ua = '') => {
  if (/ipad|tablet/i.test(ua)) return 'tablet';
  if (/mobi|android|iphone/i.test(ua)) return 'mobile';
  if (ua) return 'desktop';
  return 'unknown';
};

// POST /api/client-errors — público, fire-and-forget, com teto por IP.
// Responde ok mesmo quando descarta (o front não deve reagir a isto).
router.post('/', async (req, res) => {
  try {
    if (!(await rateLimit(clientKey(req, 'client-error', ''), 30, 10 * 60 * 1000))) {
      return res.json({ ok: true, stored: false });
    }
    const { kind, message, stack, path, status } = req.body || {};
    if (!KINDS.includes(kind)) return res.json({ ok: true, stored: false });
    const cleanPath = scrub(String(path || '').split('?')[0], 300);
    await ClientError.create({
      kind,
      message: scrub(message, 500),
      stack: scrub(stack, 2000),
      path: cleanPath.startsWith('/') ? cleanPath : '',
      status: Number.isInteger(status) && status >= 100 && status < 600 ? status : null,
      device: deviceOf(req.headers['user-agent'] || ''),
    });
    return res.json({ ok: true, stored: true });
  } catch (error) {
    console.error('Falha ao registrar erro do cliente:', error.message);
    return res.json({ ok: true, stored: false });
  }
});

// Leitura só para admin/editorial (mesmo critério de /api/stats).
router.get('/', auth, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.username !== 'universo_editorial') {
    return res.status(403).json({ message: 'Permissão insuficiente' });
  }
  const errors = await ClientError.find({})
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return res.json({ errors });
});

module.exports = router;
