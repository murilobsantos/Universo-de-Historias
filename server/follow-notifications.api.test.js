// Testes do pacote "fechar o ciclo leitor-autor": seguidor do autor é
// avisado de obra nova e de capítulo novo (sem duplicar para quem também
// favoritou, sem avisar o autor, sem reavisar em republicação), pergunta
// do autor por capítulo e a barreira de rate-limit compartilhada.
// Mongo em memória; rodar da raiz do repo: npm test
process.env.JWT_SECRET = 'segredo-de-teste-seguidores';
delete process.env.RESEND_API_KEY;
delete process.env.EMAIL_FROM;

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('./models/User');
const storiesRouter = require('./routes/stories');
const usersRouter = require('./routes/users');
const notificationsRouter = require('./routes/notifications');
const { rateLimit } = require('./utils/rateLimit');

let mongo;
let server;
let baseUrl;
const tokens = {};
let authorId;

const chapter = (id, extra = {}) => ({ id, title: `Capítulo ${id}`, content: `Texto do capítulo ${id}.`, ...extra });
const storyPayload = (overrides = {}) => ({
  title: 'Obra seguida',
  description: 'Sinopse de teste.',
  genres: ['Fantasia'],
  tags: [],
  status: 'published',
  chapters: [chapter(1)],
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

async function noticesFor(who, storyId) {
  const list = await request('/api/notifications', { token: tokens[who] });
  assert.equal(list.status, 200);
  return list.data.notifications.filter((item) => item.storyId === String(storyId));
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  const make = async (name) => {
    const user = await User.create({
      username: name, email: `${name}@seguidores.local`,
      password: 'senha-de-teste-123', role: 'author'
    });
    tokens[name] = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    return user;
  };
  const author = await make('autora_seguida');
  authorId = author._id;
  await make('seguidora');
  await make('seguidora_favorita');
  await make('distante');

  const app = express();
  app.use(express.json());
  app.use('/api/stories', storiesRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/notifications', notificationsRouter);
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  for (const who of ['seguidora', 'seguidora_favorita']) {
    const followed = await request(`/api/users/${authorId}/follow`, {
      method: 'POST', token: tokens[who]
    });
    assert.equal(followed.data.following, true);
  }
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('obra nova publicada avisa seguidores, não o autor nem quem não segue', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: tokens.autora_seguida, body: storyPayload()
  });
  assert.equal(created.status, 201);

  const follower = await noticesFor('seguidora', created.data._id);
  assert.equal(follower.length, 1);
  assert.equal(follower[0].type, 'new_story');
  assert.equal(follower[0].chapterId, null);
  assert.equal(follower[0].authorName, 'autora_seguida');
  assert.equal((await noticesFor('autora_seguida', created.data._id)).length, 0);
  assert.equal((await noticesFor('distante', created.data._id)).length, 0);
});

test('capítulo novo avisa seguidor e não duplica para quem favoritou e segue', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: tokens.autora_seguida,
    body: storyPayload({ title: 'Obra acompanhada de perto' })
  });
  assert.equal(created.status, 201);
  const storyId = created.data._id;
  await request(`/api/stories/${storyId}/favorite`, {
    method: 'POST', token: tokens.seguidora_favorita
  });

  const updated = await request(`/api/stories/${storyId}`, {
    method: 'PUT', token: tokens.autora_seguida,
    body: storyPayload({ title: 'Obra acompanhada de perto', chapters: [chapter(1), chapter(2)] })
  });
  assert.equal(updated.status, 200);

  const followerChapters = (await noticesFor('seguidora', storyId))
    .filter((item) => item.type === 'new_chapter');
  assert.equal(followerChapters.length, 1);
  assert.equal(followerChapters[0].chapterId, 2);

  const bothChapters = (await noticesFor('seguidora_favorita', storyId))
    .filter((item) => item.type === 'new_chapter');
  assert.equal(bothChapters.length, 1, 'favoritar + seguir gera um aviso só');
  assert.equal((await noticesFor('autora_seguida', storyId)).length, 0);
});

test('rascunho não avisa; publicar avisa obra nova uma vez; republicar não reavisa', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: tokens.autora_seguida,
    body: storyPayload({ title: 'Obra em gestação', status: 'draft', chapters: [chapter(1), chapter(2)] })
  });
  assert.equal(created.status, 201);
  const storyId = created.data._id;
  assert.equal((await noticesFor('seguidora', storyId)).length, 0);

  const published = await request(`/api/stories/${storyId}`, {
    method: 'PUT', token: tokens.autora_seguida,
    body: storyPayload({ title: 'Obra em gestação', chapters: [chapter(1), chapter(2)] })
  });
  assert.equal(published.status, 200);
  const afterPublish = await noticesFor('seguidora', storyId);
  assert.equal(afterPublish.length, 1, 'um aviso de obra nova, não um por capítulo');
  assert.equal(afterPublish[0].type, 'new_story');

  // Editar sem capítulo novo, arquivar e republicar: nenhum aviso novo.
  await request(`/api/stories/${storyId}`, {
    method: 'PUT', token: tokens.autora_seguida,
    body: storyPayload({ title: 'Obra em gestação (revisada)', chapters: [chapter(1), chapter(2)] })
  });
  await request(`/api/stories/${storyId}`, {
    method: 'PUT', token: tokens.autora_seguida,
    body: storyPayload({ title: 'Obra em gestação (revisada)', status: 'archived', chapters: [chapter(1), chapter(2)] })
  });
  await request(`/api/stories/${storyId}`, {
    method: 'PUT', token: tokens.autora_seguida,
    body: storyPayload({ title: 'Obra em gestação (revisada)', chapters: [chapter(1), chapter(2)] })
  });
  assert.equal((await noticesFor('seguidora', storyId)).length, 1);
});

test('pergunta do autor salva, volta no capítulo e respeita o teto de 300', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: tokens.autora_seguida,
    body: storyPayload({
      title: 'Obra com pergunta',
      chapters: [chapter(1, { authorQuestion: 'Você perdoaria o mestre?' })]
    })
  });
  assert.equal(created.status, 201);

  const fetched = await request(`/api/stories/${created.data._id}/chapters/1`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.data.authorQuestion, 'Você perdoaria o mestre?');

  const tooLong = await request('/api/stories', {
    method: 'POST', token: tokens.autora_seguida,
    body: storyPayload({
      title: 'Pergunta longa demais',
      chapters: [chapter(1, { authorQuestion: 'a'.repeat(301) })]
    })
  });
  assert.equal(tooLong.status, 400);
});

test('rate-limit compartilhado barra acima do teto da janela', async () => {
  const key = `teste:${Date.now()}`;
  assert.equal(await rateLimit(key, 2, 60 * 1000), true);
  assert.equal(await rateLimit(key, 2, 60 * 1000), true);
  assert.equal(await rateLimit(key, 2, 60 * 1000), false);
});
