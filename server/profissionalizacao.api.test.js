// Testes do pacote de profissionalização (2026-12-26): dashboard do
// autor (só o dono), contador de leitura por capítulo (sem autor/bot),
// agendamento de capítulo (oculto até vencer, sem anunciar antes),
// pavilhão por username com Pix, erros do cliente sanitizados e
// sitemap dinâmico. Mongo em memória; rodar da raiz: npm test
process.env.JWT_SECRET = 'segredo-de-teste-profissionalizacao';
delete process.env.RESEND_API_KEY;
delete process.env.EMAIL_FROM;

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('./models/User');
const ClientError = require('./models/ClientError');
const storiesRouter = require('./routes/stories');
const usersRouter = require('./routes/users');
const clientErrorsRouter = require('./routes/clientErrors');
const { buildSitemap } = require('./utils/sitemap');

let mongo;
let server;
let baseUrl;
const tokens = {};
let authorId;
let storyId;

async function request(path, { method = 'GET', token, body, ua } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(ua ? { 'User-Agent': ua } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const make = async (name, extra = {}) => {
    const user = await User.create({
      username: name, email: `${name}@prof.local`, password: 'senha-de-teste', ...extra,
    });
    tokens[name] = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    return user;
  };
  const author = await make('autora_painel', { role: 'author' });
  authorId = author._id;
  author.profile.pixKey = 'chave-aleatoria-de-teste';
  await author.save();
  await make('leitora_painel');

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());
  app.use('/api/stories', storiesRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/client-errors', clientErrorsRouter);
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const created = await request('/api/stories', {
    method: 'POST',
    token: tokens.autora_painel,
    body: {
      title: 'Obra do painel',
      description: 'Sinopse.',
      genres: ['Fantasia'],
      tags: [],
      status: 'published',
      chapters: [
        { id: 1, title: 'Capítulo 1', content: 'Texto um.' },
        { id: 2, title: 'Capítulo agendado', content: 'Texto futuro.', publishAt: future },
      ],
    },
  });
  assert.equal(created.status, 201);
  storyId = created.data._id;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('capítulo agendado fica oculto para leitor e visível para o autor', async () => {
  const publicStory = await request(`/api/stories/${storyId}`);
  assert.equal(publicStory.data.chapters.length, 1);
  const publicChapter = await request(`/api/stories/${storyId}/chapters/2`);
  assert.equal(publicChapter.status, 404);
  const ownerStory = await request(`/api/stories/${storyId}`, { token: tokens.autora_painel });
  assert.equal(ownerStory.data.chapters.length, 2);
  const ownerChapter = await request(`/api/stories/${storyId}/chapters/2`, { token: tokens.autora_painel });
  assert.equal(ownerChapter.status, 200);
  const list = await request('/api/stories');
  const preview = list.data.stories.find((story) => story._id === storyId);
  assert.equal(preview.chapterCount, 1);
});

test('leitura de capítulo conta leitor, não conta autor nem bot', async () => {
  await request(`/api/stories/${storyId}/chapters/1`, { ua: 'Mozilla/5.0' });
  await request(`/api/stories/${storyId}/chapters/1`, { token: tokens.autora_painel, ua: 'Mozilla/5.0' });
  await request(`/api/stories/${storyId}/chapters/1`, { ua: 'facebookexternalhit/1.1' });
  const dashboard = await request('/api/users/me/dashboard', { token: tokens.autora_painel });
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.data.totals.chapterReads, 1);
  assert.equal(dashboard.data.topChapters[0].reads, 1);
  assert.equal(dashboard.data.stories[0].chapters[1].scheduled, true);
});

test('dashboard é só do dono: sem login 401 e números são os próprios', async () => {
  const anon = await request('/api/users/me/dashboard');
  assert.equal(anon.status, 401);
  const reader = await request('/api/users/me/dashboard', { token: tokens.leitora_painel });
  assert.equal(reader.status, 200);
  assert.equal(reader.data.totals.stories, 0);
  assert.equal(reader.data.totals.chapterReads, 0);
});

test('pavilhão por username traz Pix e não vaza e-mail', async () => {
  const found = await request('/api/users/by-username/AUTORA_PAINEL');
  assert.equal(found.status, 200);
  assert.equal(found.data._id, String(authorId));
  assert.equal(found.data.profile.pixKey, 'chave-aleatoria-de-teste');
  assert.equal(found.data.email, undefined);
  const missing = await request('/api/users/by-username/ninguem-aqui');
  assert.equal(missing.status, 404);
});

test('erro do cliente é sanitizado e leitura é restrita', async () => {
  const posted = await request('/api/client-errors', {
    method: 'POST',
    body: {
      kind: 'api',
      message: 'falhou para leitora@exemplo.com com Bearer abc.def',
      path: '/story/123?token=segredo',
      status: 503,
    },
  });
  assert.equal(posted.data.stored, true);
  const stored = await ClientError.findOne({}).lean();
  assert.equal(stored.path, '/story/123');
  assert.ok(!stored.message.includes('leitora@exemplo.com'));
  assert.ok(!stored.message.includes('abc.def'));
  const forbidden = await request('/api/client-errors', { token: tokens.leitora_painel });
  assert.equal(forbidden.status, 403);
  const invalid = await request('/api/client-errors', {
    method: 'POST', body: { kind: 'outro', message: 'x' },
  });
  assert.equal(invalid.data.stored, false);
});

test('sitemap inclui história, capítulo vencido e autor; exclui agendado', () => {
  const xml = buildSitemap({
    stories: [{
      _id: 'abc123',
      updatedAt: new Date('2026-12-26T00:00:00Z'),
      chapters: [
        { id: 1, publishAt: null },
        { id: 2, publishAt: new Date(Date.now() + 86400000) },
      ],
    }],
    authors: [{ username: 'autora_painel' }],
  });
  assert.ok(xml.includes('/story/abc123</loc>'));
  assert.ok(xml.includes('/story/abc123/chapter/1</loc>'));
  assert.ok(!xml.includes('/chapter/2</loc>'));
  assert.ok(xml.includes('/autor/autora_painel</loc>'));
  assert.ok(xml.includes('<lastmod>2026-12-26</lastmod>'));
});
