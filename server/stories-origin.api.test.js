// Testes de API do selo de origem (humano × IA) com Mongo em memória.
// Rodar da raiz do repo: npm test
process.env.JWT_SECRET = process.env.JWT_SECRET || 'segredo-so-de-teste';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const Story = require('./models/Story');
const User = require('./models/User');
const storiesRouter = require('./routes/stories');

let mongo;
let server;
let baseUrl;
let authorToken;
let adminToken;
let authorId;

const storyPayload = (overrides = {}) => ({
  title: 'Obra de teste',
  description: 'Sinopse de teste.',
  genres: ['Romance'],
  tags: [],
  status: 'published',
  chapters: [{ id: 1, title: 'Capítulo 1', content: 'Era uma vez um teste.' }],
  ...overrides
});

async function request(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  const author = await User.create({
    username: 'autora_teste', email: 'autora@teste.local',
    password: 'senha-de-teste', role: 'author'
  });
  const admin = await User.create({
    username: 'admin_teste', email: 'admin@teste.local',
    password: 'senha-de-teste', role: 'admin'
  });
  authorId = author._id;
  authorToken = jwt.sign({ userId: author._id }, process.env.JWT_SECRET);
  adminToken = jwt.sign({ userId: admin._id }, process.env.JWT_SECRET);

  const app = express();
  app.use(express.json());
  app.use('/api/stories', storiesRouter);
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('criar sem origem nasce humana e a listagem expõe o campo', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: authorToken,
    body: storyPayload({ title: 'Obra humana' })
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.origin, 'human');

  const list = await request('/api/stories?origin=human');
  const found = list.data.stories.find((story) => story.title === 'Obra humana');
  assert.ok(found, 'obra humana aparece no filtro origin=human');
  assert.equal(found.origin, 'human');
});

test('criar com origin=ai persiste, aparece só no filtro de IA e no detalhe', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: authorToken,
    body: storyPayload({ title: 'Novelinha de IA', origin: 'ai' })
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.origin, 'ai');

  const aiList = await request('/api/stories?origin=ai');
  assert.ok(aiList.data.stories.some((story) => story.title === 'Novelinha de IA' && story.origin === 'ai'));

  const humanList = await request('/api/stories?origin=human');
  assert.ok(!humanList.data.stories.some((story) => story.title === 'Novelinha de IA'));

  const detail = await request(`/api/stories/${created.data._id}`);
  assert.equal(detail.data.origin, 'ai');
});

test('obra antiga gravada sem o campo é tratada como humana', async () => {
  // insertOne cru: simula documento anterior ao campo origin.
  await Story.collection.insertOne({
    title: 'Obra antiga', description: 'Sem campo origin.',
    author: authorId, chapters: [{ id: 1, title: 'Capítulo 1', content: 'Texto.' }],
    genres: ['Drama'], tags: [], status: 'published',
    ratings: { average: 0, count: 0 }, comments: [], popularity: 0,
    views: 0, likes: [], favorites: [],
    createdAt: new Date(), updatedAt: new Date()
  });

  const humanList = await request('/api/stories?origin=human');
  const found = humanList.data.stories.find((story) => story.title === 'Obra antiga');
  assert.ok(found, 'obra antiga entra no filtro de humanas');
  assert.equal(found.origin, 'human');

  const detail = await request(`/api/stories/${found._id}`);
  assert.equal(detail.data.origin, 'human');
});

test('origem inválida é recusada na criação e no filtro', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: authorToken,
    body: storyPayload({ origin: 'ia' })
  });
  assert.equal(created.status, 400);

  const list = await request('/api/stories?origin=ia');
  assert.equal(list.status, 400);
});

test('catraca: dono marca IA, não desmarca; admin desmarca', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: authorToken,
    body: storyPayload({ title: 'Vai virar IA' })
  });
  const id = created.data._id;

  const marked = await request(`/api/stories/${id}`, {
    method: 'PUT', token: authorToken, body: { origin: 'ai' }
  });
  assert.equal(marked.status, 200);
  assert.equal(marked.data.origin, 'ai');

  const unmarkByOwner = await request(`/api/stories/${id}`, {
    method: 'PUT', token: authorToken, body: { origin: 'human' }
  });
  assert.equal(unmarkByOwner.status, 403);
  assert.equal((await Story.findById(id)).origin, 'ai', 'selo continua após tentativa do dono');

  const unmarkByAdmin = await request(`/api/stories/${id}`, {
    method: 'PUT', token: adminToken, body: { origin: 'human' }
  });
  assert.equal(unmarkByAdmin.status, 200);
  assert.equal(unmarkByAdmin.data.origin, 'human');
});
