const express = require('express');
const PageView = require('../models/PageView');
const User = require('../models/User');
const Story = require('../models/Story');
const { auth } = require('../middleware/auth');

const router = express.Router();

function deviceFromUserAgent(ua) {
  const s = String(ua || '').toLowerCase();
  if (!s) return 'unknown';
  if (/bot|crawler|spider|headless|preview|facebookexternalhit|whatsapp|telegram|discord/.test(s)) return 'bot';
  if (/ipad|tablet/.test(s)) return 'tablet';
  if (/mobi|android|iphone|ipod/.test(s)) return 'mobile';
  return 'desktop';
}

function referrerHostOf(value) {
  if (!value || typeof value !== 'string') return '';
  try {
    const host = new URL(value.slice(0, 500)).hostname.toLowerCase();
    // Navegação interna não conta como origem externa.
    if (host.endsWith('universohistorias.vercel.app') || host === 'localhost') return '';
    return host.slice(0, 120);
  } catch {
    return '';
  }
}

// POST /api/track — público, anônimo, fire-and-forget.
// Aceita só caminho interno; ignora qualquer outro dado enviado.
router.post('/track', async (req, res) => {
  try {
    const rawPath = req.body && typeof req.body.path === 'string' ? req.body.path : '';
    const path = rawPath.split('?')[0].split('#')[0].slice(0, 300);
    if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/api/')) {
      return res.status(400).json({ ok: false, message: 'path inválido' });
    }
    await PageView.create({
      path,
      referrerHost: referrerHostOf(req.body && req.body.referrer),
      device: deviceFromUserAgent(req.headers['user-agent']),
    });
    return res.status(202).json({ ok: true });
  } catch (error) {
    console.error('Track:', error.message);
    // Analytics nunca pode quebrar a experiência: responde ok mesmo assim.
    return res.status(202).json({ ok: false });
  }
});

// GET /api/stats — só admin ou a conta editorial do projeto.
router.get('/stats', auth, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.username !== 'universo_editorial') {
    return res.status(403).json({ message: 'Permissão insuficiente' });
  }
  try {
    const now = Date.now();
    const since = (days) => new Date(now - days * 24 * 60 * 60 * 1000);
    const [last24h, last7d, last30d, byPath, byReferrer, byDevice, byDay, users, stories] =
      await Promise.all([
        PageView.countDocuments({ createdAt: { $gte: since(1) } }),
        PageView.countDocuments({ createdAt: { $gte: since(7) } }),
        PageView.countDocuments({ createdAt: { $gte: since(30) } }),
        PageView.aggregate([
          { $match: { createdAt: { $gte: since(30) } } },
          { $group: { _id: '$path', views: { $sum: 1 } } },
          { $sort: { views: -1 } },
          { $limit: 20 },
        ]),
        PageView.aggregate([
          { $match: { createdAt: { $gte: since(30) }, referrerHost: { $ne: '' } } },
          { $group: { _id: '$referrerHost', views: { $sum: 1 } } },
          { $sort: { views: -1 } },
          { $limit: 20 },
        ]),
        PageView.aggregate([
          { $match: { createdAt: { $gte: since(30) } } },
          { $group: { _id: '$device', views: { $sum: 1 } } },
          { $sort: { views: -1 } },
        ]),
        PageView.aggregate([
          { $match: { createdAt: { $gte: since(14) } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'America/Sao_Paulo' } },
              views: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        User.countDocuments({}),
        Story.countDocuments({ status: 'published' }),
      ]);
    return res.json({
      pageviews: { last24h, last7d, last30d },
      byPath: byPath.map((r) => ({ path: r._id, views: r.views })),
      byReferrer: byReferrer.map((r) => ({ host: r._id, views: r.views })),
      byDevice: byDevice.map((r) => ({ device: r._id, views: r.views })),
      byDay: byDay.map((r) => ({ day: r._id, views: r.views })),
      users,
      stories,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Stats:', error.message);
    return res.status(500).json({ message: 'Erro ao gerar estatísticas' });
  }
});

module.exports = router;
