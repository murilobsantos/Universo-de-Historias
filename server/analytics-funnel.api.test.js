// Testes do funil de leitura: visitorId anônimo + UTM no POST /api/track,
// etapas/origem/capítulos/retorno no GET /api/stats, compatibilidade dos
// campos históricos e migração suave (pageview antigo sem visitorId conta
// nos totais, fora do funil). Mongo em memória; rodar da raiz: npm test
process.env.JWT_SECRET = process.env.JWT_SECRET || 'segredo-de-teste-funil';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const PageView = require('./models/PageView');
const User = require('./models/User');
const analyticsRouter = require('./routes/analytics');

let mongo;
let server;
let baseUrl;
let editorialToken;
let readerToken;

async function request(path, { method = 'GET', token, body, userAgent } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(userAgent ? { 'User-Agent': userAgent } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

const track = (body, userAgent) => request('/api/track', { method: 'POST', body, userAgent });

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  const editorial = await User.create({
    username: 'universo_editorial', email: 'editorial@funil.local', password: 'senha-de-teste',
  });
  const reader = await User.create({
    username: 'leitora_funil', email: 'leitora@funil.local', password: 'senha-de-teste',
  });
  editorialToken = jwt.sign({ userId: editorial._id }, process.env.JWT_SECRET);
  readerToken = jwt.sign({ userId: reader._id }, process.env.JWT_SECRET);

  const app = express();
  app.use(express.json());
  app.use('/api', analyticsRouter);
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('funil conta únicos, etapas, capítulos distintos, cadastro, retorno e origem', async () => {
  const ontem = new Date(Date.now() - 26 * 60 * 60 * 1000);
  const utmReddit = { utmSource: 'Reddit', utmMedium: 'Post', utmCampaign: 'Relancamento' };

  // Visitante A (UTM): chegou ontem, leu 2 capítulos, cadastrou, voltou hoje.
  await PageView.create([
    { path: '/welcome', visitorId: 'visitante-a', ...utmReddit, utmSource: 'reddit', utmMedium: 'post', utmCampaign: 'relancamento', createdAt: ontem },
    { path: '/story/abc', visitorId: 'visitante-a', utmSource: 'reddit', createdAt: ontem },
    { path: '/story/abc/chapter/1', visitorId: 'visitante-a', utmSource: 'reddit', createdAt: ontem },
    { path: '/story/abc/chapter/2', visitorId: 'visitante-a', utmSource: 'reddit', createdAt: ontem },
    // Reabrir o mesmo capítulo não infla "capítulos lidos".
    { path: '/story/abc/chapter/2', visitorId: 'visitante-a', utmSource: 'reddit', createdAt: ontem },
    { path: '/login', event: 'signup_completed', visitorId: 'visitante-a', utmSource: 'reddit', createdAt: ontem },
    { path: '/home', visitorId: 'visitante-a', utmSource: 'reddit' },
  ]);
  // Visitante B (referrer): só pousou na welcome.
  await PageView.create({
    path: '/welcome', visitorId: 'visitante-b', referrerHost: 'www.reddit.com',
  });
  // Visitante C (direto, link fundo): caiu direto num capítulo.
  await PageView.create({ path: '/story/xyz/chapter/1', visitorId: 'visitante-c' });
  // Bot com identificador não entra no funil.
  await PageView.create({ path: '/story/abc', visitorId: 'bot-visitante', device: 'bot' });
  // Pageview antigo, sem os campos novos (documento cru, como está em produção).
  await PageView.collection.insertOne({
    path: '/welcome', referrerHost: 'www.reddit.com', device: 'mobile', createdAt: new Date(),
  });

  const { status, data } = await request('/api/stats', { token: editorialToken });
  assert.equal(status, 200);

  // Campos históricos intactos; signup_completed não infla pageview
  // (7 de A sem o cadastro = 6, + B + C + bot + legado = 10).
  assert.equal(data.pageviews.last30d, 10);
  assert.ok(Array.isArray(data.byPath) && Array.isArray(data.byReferrer));
  assert.ok(Array.isArray(data.byDevice) && Array.isArray(data.byDay));
  assert.equal(data.users, 2);
  assert.equal(typeof data.stories, 'number');

  const funnel = data.funnel;
  assert.equal(funnel.windowDays, 30);
  assert.ok(funnel.since);
  assert.equal(funnel.uniqueVisitors, 3);
  assert.deepEqual(
    funnel.stages.map((s) => [s.key, s.visitors]),
    [
      ['visitors', 3],
      ['openedStory', 2], // A abriu; C chegou direto no capítulo
      ['startedChapter', 2],
      ['signedUp', 1],
      ['returned', 1],
    ],
  );
  assert.equal(funnel.stages[1].pctOfPrevious, 66.7);
  assert.equal(funnel.stages[3].pctOfVisitors, 33.3);
  assert.equal(funnel.chaptersRead.total, 3); // 2 de A + 1 de C, distintos
  assert.equal(funnel.chaptersRead.readers, 2);
  assert.equal(funnel.chaptersRead.avgPerReader, 1.5);
  assert.equal(funnel.chaptersRead.maxPerVisitor, 2);
  assert.equal(funnel.returnedVisitors, 1);
  assert.equal(funnel.legacyPageviews, 1);

  const byOrigin = Object.fromEntries(funnel.byOrigin.map((b) => [b.origin, b]));
  assert.equal(byOrigin.reddit.visitors, 1);
  assert.equal(byOrigin.reddit.utmMedium, 'post');
  assert.equal(byOrigin.reddit.utmCampaign, 'relancamento');
  assert.equal(byOrigin.reddit.signedUp, 1);
  assert.equal(byOrigin.reddit.returned, 1);
  assert.equal(byOrigin.reddit.signupRate, 100);
  assert.equal(byOrigin['www.reddit.com'].visitors, 1);
  assert.equal(byOrigin['www.reddit.com'].startedChapter, 0);
  assert.equal(byOrigin.direto.visitors, 1);
  assert.equal(byOrigin.direto.chapterRate, 100);
});

test('track sanitiza visitorId/UTM, rejeita path externo e stats exige permissão', async () => {
  const ok = await track({
    path: '/welcome?utm_source=teste',
    visitorId: 'visitante-teste-1',
    utmSource: ' Teste! ',
    utmMedium: 'Manual',
    utmCampaign: 'Verificação',
    referrer: 'https://www.reddit.com/r/Livros/',
  }, 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36');
  assert.equal(ok.status, 202);

  const stored = await PageView.findOne({ visitorId: 'visitante-teste-1' }).lean();
  assert.equal(stored.path, '/welcome'); // query fora do path
  assert.equal(stored.utmSource, 'teste');
  assert.equal(stored.utmMedium, 'manual');
  assert.equal(stored.referrerHost, 'www.reddit.com');
  assert.equal(stored.device, 'desktop');

  // visitorId fora do formato é descartado (pageview conta, funil não).
  const badId = await track({ path: '/home', visitorId: 'x"; DROP' });
  assert.equal(badId.status, 202);
  assert.equal(await PageView.countDocuments({ path: '/home', visitorId: '' }), 1);

  const badPath = await track({ path: 'https://exemplo.com/roubo' });
  assert.equal(badPath.status, 400);

  assert.equal((await request('/api/stats')).status, 401);
  assert.equal((await request('/api/stats', { token: readerToken })).status, 403);
});
