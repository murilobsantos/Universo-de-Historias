// Testes do apoio direto via Pix do autor (Mongo em memória).
// Rodar da raiz do repo: npm test
process.env.JWT_SECRET = process.env.JWT_SECRET || 'segredo-de-teste-pix';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const Story = require('./models/Story');
const User = require('./models/User');
const usersRouter = require('./routes/users');
const storiesRouter = require('./routes/stories');

let mongo;
let server;
let baseUrl;
let author;
let story;
let token;

async function request(path, { method = 'GET', body, auth } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  author = await User.create({
    username: 'autora_pix', email: 'autora_pix@teste.local',
    password: 'senha-de-teste', role: 'author',
  });
  token = jwt.sign({ userId: author._id }, process.env.JWT_SECRET);
  story = await Story.create({
    title: 'Obra com apoio',
    description: 'Sinopse.',
    author: author._id,
    status: 'published',
    genres: ['Fantasia'],
    chapters: [{ id: 1, title: 'Um', content: 'Texto.' }],
  });

  const app = express();
  app.use(express.json());
  app.use('/api/users', usersRouter);
  app.use('/api/stories', storiesRouter);
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('sem chave configurada, a história não expõe pixKey', async () => {
  const { status, data } = await request(`/api/stories/${story._id}`);
  assert.equal(status, 200);
  assert.ok(!data.author.profile?.pixKey);
});

test('autor salva a chave, ela aparece na história e some do perfil público', async () => {
  const saved = await request('/api/users/profile', {
    method: 'PUT', auth: token,
    body: { profile: { pixKey: '  chave-aleatoria-de-teste  ' } },
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.profile.pixKey, 'chave-aleatoria-de-teste');

  const detail = await request(`/api/stories/${story._id}`);
  assert.equal(detail.data.author.profile.pixKey, 'chave-aleatoria-de-teste');

  const publicProfile = await request(`/api/users/${author._id}`);
  assert.equal(publicProfile.status, 200);
  assert.equal(publicProfile.data.profile.pixKey, undefined);
});

test('validação leve: espaços, tamanho e tipo são recusados', async () => {
  for (const pixKey of ['chave com espaco', 'x'.repeat(121), 12345]) {
    const { status } = await request('/api/users/profile', {
      method: 'PUT', auth: token, body: { profile: { pixKey } },
    });
    assert.equal(status, 400, `deveria recusar: ${String(pixKey).slice(0, 20)}`);
  }
});

test('apagar o campo remove a chave da história', async () => {
  const cleared = await request('/api/users/profile', {
    method: 'PUT', auth: token, body: { profile: { pixKey: '' } },
  });
  assert.equal(cleared.status, 200);
  const detail = await request(`/api/stories/${story._id}`);
  assert.ok(!detail.data.author.profile?.pixKey);
});
