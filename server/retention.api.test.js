// Testes de API da frente "motivos para voltar": aviso de capítulo novo
// para quem favoritou (in-app; e-mail só com Resend configurado — aqui
// o env está ausente de propósito) e "continuar lendo" sem repetir a
// mesma obra. Mongo em memória; rodar da raiz do repo: npm test
process.env.JWT_SECRET = 'segredo-de-teste-retencao';
delete process.env.RESEND_API_KEY;
delete process.env.EMAIL_FROM;

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const Story = require('./models/Story');
const User = require('./models/User');
const Notification = require('./models/Notification');
const storiesRouter = require('./routes/stories');
const usersRouter = require('./routes/users');
const notificationsRouter = require('./routes/notifications');

let mongo;
let server;
let baseUrl;
let author;
let reader;
let authorToken;
let readerToken;

const chapter = (id) => ({ id, title: `Capítulo ${id}`, content: `Texto do capítulo ${id}.` });
const storyPayload = (overrides = {}) => ({
  title: 'Obra de teste',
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

async function createStory(overrides = {}) {
  const created = await request('/api/stories', {
    method: 'POST', token: authorToken, body: storyPayload(overrides)
  });
  assert.equal(created.status, 201);
  return created.data;
}

async function notificationsFor(token, storyId) {
  const list = await request('/api/notifications', { token });
  assert.equal(list.status, 200);
  return {
    ...list.data,
    mine: list.data.notifications.filter((item) => item.storyId === String(storyId))
  };
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  author = await User.create({
    username: 'autora_retencao', email: 'autora@retencao.local',
    password: 'senha-de-teste', role: 'author'
  });
  reader = await User.create({
    username: 'leitor_retencao', email: 'leitor@retencao.local',
    password: 'senha-de-teste', role: 'reader'
  });
  authorToken = jwt.sign({ userId: author._id }, process.env.JWT_SECRET);
  readerToken = jwt.sign({ userId: reader._id }, process.env.JWT_SECRET);

  const app = express();
  app.use(express.json());
  app.use('/api/stories', storiesRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/notifications', notificationsRouter);
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('capítulo novo em obra favoritada avisa o leitor no sino, não o autor', async () => {
  const story = await createStory({ title: 'Obra acompanhada' });
  const favorited = await request(`/api/stories/${story._id}/favorite`, {
    method: 'POST', token: readerToken
  });
  assert.equal(favorited.data.favorited, true);
  // Autor favoritar a própria obra não gera aviso para si mesmo.
  await request(`/api/stories/${story._id}/favorite`, { method: 'POST', token: authorToken });

  const updated = await request(`/api/stories/${story._id}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({ title: 'Obra acompanhada', chapters: [chapter(1), chapter(2)] })
  });
  assert.equal(updated.status, 200);

  const readerList = await notificationsFor(readerToken, story._id);
  assert.equal(readerList.mine.length, 1);
  assert.equal(readerList.mine[0].type, 'new_chapter');
  assert.equal(readerList.mine[0].chapterId, 2);
  assert.equal(readerList.mine[0].storyTitle, 'Obra acompanhada');
  assert.equal(readerList.mine[0].readAt, null);
  assert.ok(readerList.unreadCount >= 1);
  // E-mail de usuário nunca aparece na resposta.
  assert.ok(!JSON.stringify(readerList).includes('@retencao.local'));

  const authorList = await notificationsFor(authorToken, story._id);
  assert.equal(authorList.mine.length, 0);
});

test('editar sem capítulo novo e republicar não duplicam o aviso', async () => {
  const story = await createStory({ title: 'Obra estável' });
  await request(`/api/stories/${story._id}/favorite`, { method: 'POST', token: readerToken });

  await request(`/api/stories/${story._id}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({ title: 'Obra estável', chapters: [chapter(1), chapter(2)] })
  });
  // Correção de texto no mesmo capítulo: nenhum aviso novo.
  await request(`/api/stories/${story._id}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({
      title: 'Obra estável',
      chapters: [chapter(1), { id: 2, title: 'Capítulo 2', content: 'Texto corrigido.' }]
    })
  });
  // Selar como rascunho e republicar sem capítulo novo: idem.
  await request(`/api/stories/${story._id}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({ title: 'Obra estável', status: 'draft', chapters: [chapter(1), chapter(2)] })
  });
  await request(`/api/stories/${story._id}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({ title: 'Obra estável', chapters: [chapter(1), chapter(2)] })
  });

  const list = await notificationsFor(readerToken, story._id);
  assert.equal(list.mine.length, 1);
  assert.equal(list.mine[0].chapterId, 2);
});

test('capítulo adicionado em rascunho só avisa quando a obra é publicada', async () => {
  const story = await createStory({ title: 'Obra em rascunho', status: 'draft' });
  await request(`/api/stories/${story._id}/favorite`, { method: 'POST', token: readerToken });

  await request(`/api/stories/${story._id}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({ title: 'Obra em rascunho', status: 'draft', chapters: [chapter(1), chapter(2)] })
  });
  let list = await notificationsFor(readerToken, story._id);
  assert.equal(list.mine.length, 0, 'rascunho não avisa ninguém');

  await request(`/api/stories/${story._id}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({ title: 'Obra em rascunho', chapters: [chapter(1), chapter(2)] })
  });
  list = await notificationsFor(readerToken, story._id);
  assert.deepEqual(list.mine.map((item) => item.chapterId).sort(), [1, 2]);
});

test('obra antiga publicada sem notifiedChapterIds não avisa o catálogo inteiro', async () => {
  // insertOne cru: simula obra anterior ao campo, já favoritada.
  const inserted = await Story.collection.insertOne({
    title: 'Obra antiga acompanhada', description: 'Sinopse.',
    author: author._id, chapters: [chapter(1), chapter(2), chapter(3)],
    genres: ['Fantasia'], tags: [], status: 'published', origin: 'human',
    ratings: { average: 0, count: 0 }, comments: [], popularity: 0,
    views: 0, likes: [], favorites: [reader._id],
    createdAt: new Date(), updatedAt: new Date()
  });
  const storyId = inserted.insertedId;

  // Primeira edição (só título): nenhum aviso dos capítulos existentes.
  await request(`/api/stories/${storyId}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({ title: 'Obra antiga acompanhada', chapters: [chapter(1), chapter(2), chapter(3)] })
  });
  let list = await notificationsFor(readerToken, storyId);
  assert.equal(list.mine.length, 0);

  // Capítulo 4 de verdade: um aviso, só dele.
  await request(`/api/stories/${storyId}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({
      title: 'Obra antiga acompanhada',
      chapters: [chapter(1), chapter(2), chapter(3), chapter(4)]
    })
  });
  list = await notificationsFor(readerToken, storyId);
  assert.equal(list.mine.length, 1);
  assert.equal(list.mine[0].chapterId, 4);
});

test('marcar lida: uma, todas, e aviso de outro usuário é 404', async () => {
  const story = await createStory({ title: 'Obra para marcar lida' });
  await request(`/api/stories/${story._id}/favorite`, { method: 'POST', token: readerToken });
  await request(`/api/stories/${story._id}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({ title: 'Obra para marcar lida', chapters: [chapter(1), chapter(2)] })
  });

  const before = await notificationsFor(readerToken, story._id);
  const target = before.mine[0];
  assert.ok(target);

  const foreign = await request(`/api/notifications/${target._id}/read`, {
    method: 'POST', token: authorToken
  });
  assert.equal(foreign.status, 404);

  const read = await request(`/api/notifications/${target._id}/read`, {
    method: 'POST', token: readerToken
  });
  assert.equal(read.status, 200);
  assert.equal(read.data.unreadCount, before.unreadCount - 1);

  const readAll = await request('/api/notifications/read-all', {
    method: 'POST', token: readerToken
  });
  assert.equal(readAll.data.unreadCount, 0);
  const after = await notificationsFor(readerToken, story._id);
  assert.ok(after.mine.every((item) => item.readAt));
});

test('continuar lendo: um item por obra, no capítulo mais recente', async () => {
  const story = await createStory({
    title: 'Obra em andamento', chapters: [chapter(1), chapter(2), chapter(3)]
  });
  await request(`/api/stories/${story._id}/chapters/1/read`, { method: 'POST', token: readerToken });
  await request(`/api/stories/${story._id}/chapters/2/read`, { method: 'POST', token: readerToken });

  const recent = await request('/api/users/me/recent-reads', { token: readerToken });
  assert.equal(recent.status, 200);
  const mine = recent.data.recentReads.filter((item) => item.storyId === String(story._id));
  assert.equal(mine.length, 1, 'a mesma obra não se repete na lista');
  assert.equal(mine[0].chapterId, '2');
  assert.equal(mine[0].chapterNumber, 2);
  assert.equal(mine[0].chapterCount, 3);
});

test('sem favoritos, publicar capítulo não cria aviso nem quebra', async () => {
  const story = await createStory({ title: 'Obra sem leitores ainda' });
  const updated = await request(`/api/stories/${story._id}`, {
    method: 'PUT', token: authorToken,
    body: storyPayload({ title: 'Obra sem leitores ainda', chapters: [chapter(1), chapter(2)] })
  });
  assert.equal(updated.status, 200);
  assert.equal(await Notification.countDocuments({ story: story._id }), 0);
});
