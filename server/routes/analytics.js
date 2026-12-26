const express = require('express');
const PageView = require('../models/PageView');
const User = require('../models/User');
const Story = require('../models/Story');
const { auth } = require('../middleware/auth');
const { rateLimit, clientKey } = require('../utils/rateLimit');

const router = express.Router();

const TIMEZONE = 'America/Sao_Paulo';
const FUNNEL_WINDOW_DAYS = 30;
// Página de história ou capítulo dela (chegar direto num capítulo também
// conta como "abriu história" — o funil não perde quem veio por link fundo).
const STORY_PATH = '^/story/[^/]+(/chapter/[^/]+)?$';
const CHAPTER_PATH = '^/story/[^/]+/chapter/[^/]+$';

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

// Identificador anônimo aleatório gerado no cliente. Formato fechado para
// não virar depósito de dado arbitrário; inválido = sem identificador
// (o pageview conta nos totais, mas fica fora do funil).
function visitorIdOf(value) {
  if (typeof value !== 'string') return '';
  const id = value.trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(id) ? id : '';
}

// UTM é rótulo de campanha, não texto livre: minúsculas, charset fechado.
function utmOf(value) {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase().replace(/[^a-z0-9._ -]/g, '').slice(0, 80).trim();
}

function eventOf(value) {
  return value === 'signup_completed' ? 'signup_completed' : 'pageview';
}

// POST /api/track — público, anônimo, fire-and-forget.
// Aceita só caminho interno e os campos de medição abaixo; ignora o resto.
// Nunca recebe nem guarda IP, fingerprint ou dado de conta.
router.post('/track', async (req, res) => {
  try {
    const body = req.body || {};
    const rawPath = typeof body.path === 'string' ? body.path : '';
    const path = rawPath.split('?')[0].split('#')[0].slice(0, 300);
    if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/api/')) {
      return res.status(400).json({ ok: false, message: 'path inválido' });
    }
    // Teto generoso por IP contra flood de pageviews falsos. Acima
    // dele, responde ok sem registrar: analytics nunca quebra a
    // experiência de quem está navegando de verdade.
    if (!(await rateLimit(clientKey(req, 'track', ''), 600, 5 * 60 * 1000))) {
      return res.status(202).json({ ok: true });
    }
    await PageView.create({
      path,
      event: eventOf(body.event),
      visitorId: visitorIdOf(body.visitorId),
      referrerHost: referrerHostOf(body.referrer),
      utmSource: utmOf(body.utmSource),
      utmMedium: utmOf(body.utmMedium),
      utmCampaign: utmOf(body.utmCampaign),
      device: deviceFromUserAgent(req.headers['user-agent']),
    });
    return res.status(202).json({ ok: true });
  } catch (error) {
    console.error('Track:', error.message);
    // Analytics nunca pode quebrar a experiência: responde ok mesmo assim.
    return res.status(202).json({ ok: false });
  }
});

const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);

// Funil agregado dos últimos 30 dias, só de eventos com visitorId
// (pageviews antigos, sem identificador, ficam fora — migração suave).
// Etapas por visitante único: visitou → abriu história → iniciou capítulo
// → concluiu cadastro → voltou em outro dia (dias America/Sao_Paulo).
// Bots fora. Origem = primeira chegada atribuível na janela (UTM tem
// prioridade sobre referrer; sem nenhum dos dois = "direto").
async function buildFunnel(sinceDate) {
  const baseMatch = {
    createdAt: { $gte: sinceDate },
    visitorId: { $type: 'string', $ne: '' },
    device: { $ne: 'bot' },
  };
  const isPageview = { $in: [{ $ifNull: ['$event', 'pageview'] }, ['pageview']] };

  const [visitors, firstTouch, legacyPageviews, firstIdentified] = await Promise.all([
    PageView.aggregate([
      { $match: baseMatch },
      {
        $group: {
          _id: '$visitorId',
          days: {
            $addToSet: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE },
            },
          },
          openedStory: {
            $max: {
              $cond: [
                { $and: [isPageview, { $regexMatch: { input: '$path', regex: STORY_PATH } }] },
                1, 0,
              ],
            },
          },
          startedChapter: {
            $max: {
              $cond: [
                { $and: [isPageview, { $regexMatch: { input: '$path', regex: CHAPTER_PATH } }] },
                1, 0,
              ],
            },
          },
          // Capítulos lidos = capítulos distintos abertos pelo visitante.
          chapters: {
            $addToSet: {
              $cond: [
                { $and: [isPageview, { $regexMatch: { input: '$path', regex: CHAPTER_PATH } }] },
                '$path', null,
              ],
            },
          },
          signedUp: {
            $max: { $cond: [{ $eq: ['$event', 'signup_completed'] }, 1, 0] },
          },
        },
      },
    ]),
    PageView.aggregate([
      {
        $match: {
          ...baseMatch,
          $or: [{ utmSource: { $type: 'string', $ne: '' } }, { referrerHost: { $type: 'string', $ne: '' } }],
        },
      },
      // _id desempata eventos do mesmo milissegundo na ordem de
      // inserção: sem isso o "primeiro toque" podia pegar um evento
      // seguinte, sem UTM, e a origem perdia medium/campaign.
      { $sort: { createdAt: 1, _id: 1 } },
      {
        $group: {
          _id: '$visitorId',
          utmSource: { $first: { $ifNull: ['$utmSource', ''] } },
          utmMedium: { $first: { $ifNull: ['$utmMedium', ''] } },
          utmCampaign: { $first: { $ifNull: ['$utmCampaign', ''] } },
          referrerHost: { $first: { $ifNull: ['$referrerHost', ''] } },
        },
      },
    ]),
    // Pageviews da janela sem identificador (antes do funil ou sem JS de
    // medição): explicam a diferença entre pageviews totais e o funil.
    PageView.countDocuments({
      createdAt: { $gte: sinceDate },
      $and: [
        { $or: [{ event: 'pageview' }, { event: { $exists: false } }] },
        { $or: [{ visitorId: { $in: ['', null] } }, { visitorId: { $exists: false } }] },
      ],
    }),
    PageView.findOne({ visitorId: { $type: 'string', $ne: '' } })
      .sort({ createdAt: 1 })
      .select('createdAt')
      .lean(),
  ]);

  const originByVisitor = new Map(firstTouch.map((row) => [row._id, row]));
  const totals = { visitors: 0, openedStory: 0, startedChapter: 0, signedUp: 0, returned: 0 };
  let chaptersReadTotal = 0;
  let maxChaptersPerVisitor = 0;
  const byOriginMap = new Map();

  for (const visitor of visitors) {
    const chaptersRead = visitor.chapters.filter(Boolean).length;
    const flags = {
      visitors: 1,
      openedStory: visitor.openedStory ? 1 : 0,
      startedChapter: visitor.startedChapter ? 1 : 0,
      signedUp: visitor.signedUp ? 1 : 0,
      returned: visitor.days.length >= 2 ? 1 : 0,
    };
    for (const key of Object.keys(totals)) totals[key] += flags[key];
    chaptersReadTotal += chaptersRead;
    maxChaptersPerVisitor = Math.max(maxChaptersPerVisitor, chaptersRead);

    const touch = originByVisitor.get(visitor._id) || {};
    const utmSource = touch.utmSource || '';
    const referrerHost = touch.referrerHost || '';
    const origin = utmSource || referrerHost || 'direto';
    const key = utmSource
      ? `utm:${utmSource}|${touch.utmMedium || ''}|${touch.utmCampaign || ''}`
      : `ref:${referrerHost}`;
    if (!byOriginMap.has(key)) {
      byOriginMap.set(key, {
        origin,
        utmSource,
        utmMedium: touch.utmMedium || '',
        utmCampaign: touch.utmCampaign || '',
        referrerHost,
        visitors: 0, openedStory: 0, startedChapter: 0, signedUp: 0, returned: 0,
      });
    }
    const bucket = byOriginMap.get(key);
    for (const flagKey of Object.keys(flags)) bucket[flagKey] += flags[flagKey];
  }

  const stageDefs = [
    ['visitors', 'Visitantes únicos'],
    ['openedStory', 'Abriram uma história'],
    ['startedChapter', 'Iniciaram um capítulo'],
    ['signedUp', 'Concluíram cadastro'],
    ['returned', 'Voltaram em outro dia'],
  ];
  const stages = stageDefs.map(([key, label], index) => ({
    key,
    label,
    visitors: totals[key],
    pctOfPrevious: index === 0 ? null : pct(totals[key], totals[stageDefs[index - 1][0]]),
    pctOfVisitors: pct(totals[key], totals.visitors),
  }));

  const byOrigin = [...byOriginMap.values()]
    .map((bucket) => ({
      ...bucket,
      chapterRate: pct(bucket.startedChapter, bucket.visitors),
      signupRate: pct(bucket.signedUp, bucket.visitors),
      returnRate: pct(bucket.returned, bucket.visitors),
    }))
    .sort((a, b) => b.visitors - a.visitors)
    .slice(0, 20);

  return {
    windowDays: FUNNEL_WINDOW_DAYS,
    // Desde quando existe medição com identificador (o funil vale daí em
    // diante; pageviews anteriores não têm como entrar).
    since: firstIdentified ? firstIdentified.createdAt.toISOString() : null,
    uniqueVisitors: totals.visitors,
    stages,
    chaptersRead: {
      total: chaptersReadTotal,
      readers: totals.startedChapter,
      avgPerReader: totals.startedChapter > 0
        ? Math.round((chaptersReadTotal / totals.startedChapter) * 10) / 10
        : null,
      avgPerVisitor: totals.visitors > 0
        ? Math.round((chaptersReadTotal / totals.visitors) * 10) / 10
        : null,
      maxPerVisitor: maxChaptersPerVisitor,
    },
    returnedVisitors: totals.returned,
    returnRate: pct(totals.returned, totals.visitors),
    byOrigin,
    legacyPageviews,
  };
}

// GET /api/stats — só admin ou a conta editorial do projeto.
// Campos históricos (pageviews/byPath/byReferrer/byDevice/byDay/users/
// stories) mantidos como estavam — jobs de monitoramento consomem isso.
// `funnel` é adição: funil agregado por visitante anônimo (buildFunnel).
router.get('/stats', auth, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.username !== 'universo_editorial') {
    return res.status(403).json({ message: 'Permissão insuficiente' });
  }
  try {
    const now = Date.now();
    const since = (days) => new Date(now - days * 24 * 60 * 60 * 1000);
    // Totais históricos contam só pageview (documentos antigos não têm
    // campo event); signup_completed não infla pageview.
    const pageviewOnly = { $or: [{ event: 'pageview' }, { event: { $exists: false } }] };
    const [last24h, last7d, last30d, byPath, byReferrer, byDevice, byDay, users, stories, funnel] =
      await Promise.all([
        PageView.countDocuments({ createdAt: { $gte: since(1) }, ...pageviewOnly }),
        PageView.countDocuments({ createdAt: { $gte: since(7) }, ...pageviewOnly }),
        PageView.countDocuments({ createdAt: { $gte: since(30) }, ...pageviewOnly }),
        PageView.aggregate([
          { $match: { createdAt: { $gte: since(30) }, ...pageviewOnly } },
          { $group: { _id: '$path', views: { $sum: 1 } } },
          { $sort: { views: -1 } },
          { $limit: 20 },
        ]),
        PageView.aggregate([
          { $match: { createdAt: { $gte: since(30) }, referrerHost: { $ne: '' }, ...pageviewOnly } },
          { $group: { _id: '$referrerHost', views: { $sum: 1 } } },
          { $sort: { views: -1 } },
          { $limit: 20 },
        ]),
        PageView.aggregate([
          { $match: { createdAt: { $gte: since(30) }, ...pageviewOnly } },
          { $group: { _id: '$device', views: { $sum: 1 } } },
          { $sort: { views: -1 } },
        ]),
        PageView.aggregate([
          { $match: { createdAt: { $gte: since(14) }, ...pageviewOnly } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } },
              views: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        User.countDocuments({}),
        Story.countDocuments({ status: 'published' }),
        buildFunnel(since(FUNNEL_WINDOW_DAYS)),
      ]);
    return res.json({
      pageviews: { last24h, last7d, last30d },
      byPath: byPath.map((r) => ({ path: r._id, views: r.views })),
      byReferrer: byReferrer.map((r) => ({ host: r._id, views: r.views })),
      byDevice: byDevice.map((r) => ({ device: r._id, views: r.views })),
      byDay: byDay.map((r) => ({ day: r._id, views: r.views })),
      users,
      stories,
      funnel,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Stats:', error.message);
    return res.status(500).json({ message: 'Erro ao gerar estatísticas' });
  }
});

module.exports = router;
