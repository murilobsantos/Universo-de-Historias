// Testes de API de denúncia/moderação + classificação etária, com
// Mongo em memória (nada toca produção). Rodar da raiz do repo: npm test
process.env.JWT_SECRET = 'segredo-de-teste';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const Story = require('./models/Story');
const User = require('./models/User');
const storiesRouter = require('./routes/stories');
const reportsRouter = require('./routes/reports');
const authRouter = require('./routes/auth');

let mongo;
let server;
let baseUrl;
let authorToken;
let readerToken;
let editorialToken;
let authorId;
let readerId;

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

const storyPayload = (overrides = {}) => ({
  title: 'Obra denunciável',
  description: 'Sinopse de teste.',
  genres: ['Romance'],
  tags: [],
  status: 'published',
  chapters: [{ id: 1, title: 'Capítulo 1', content: 'Era uma vez um teste.' }],
  ...overrides
});

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  const author = await User.create({
    username: 'autora_teste', email: 'autora@teste.local',
    password: 'senha-de-teste', role: 'author'
  });
  const reader = await User.create({
    username: 'leitor_teste', email: 'leitor@teste.local',
    password: 'senha-de-teste', role: 'reader'
  });
  const editorial = await User.create({
    username: 'universo_editorial', email: 'editorial@teste.local',
    password: 'senha-de-teste', role: 'author'
  });
  authorId = author._id;
  readerId = reader._id;
  authorToken = jwt.sign({ userId: author._id }, process.env.JWT_SECRET);
  readerToken = jwt.sign({ userId: reader._id }, process.env.JWT_SECRET);
  editorialToken = jwt.sign({ userId: editorial._id }, process.env.JWT_SECRET);

  const app = express();
  app.use(express.json());
  app.use('/api/stories', storiesRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/auth', authRouter);
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('classificação: default Livre, valor válido persiste, inválido é recusado', async () => {
  const padrao = await request('/api/stories', {
    method: 'POST', token: authorToken, body: storyPayload({ title: 'Obra livre' })
  });
  assert.equal(padrao.status, 201);
  assert.equal(padrao.data.ageRating, 'Livre');

  const adulta = await request('/api/stories', {
    method: 'POST', token: authorToken, body: storyPayload({ title: 'Obra adulta', ageRating: '18' })
  });
  assert.equal(adulta.status, 201);
  assert.equal(adulta.data.ageRating, '18');

  const invalida = await request('/api/stories', {
    method: 'POST', token: authorToken, body: storyPayload({ title: 'Obra inválida', ageRating: '13' })
  });
  assert.equal(invalida.status, 400);

  const list = await request('/api/stories');
  assert.equal(list.data.stories.find((s) => s.title === 'Obra adulta').ageRating, '18');

  // Obra antiga gravada sem o campo é exibida como Livre.
  const antiga = await Story.collection.insertOne({
    title: 'Obra antiga', description: 'Sem ageRating.', author: authorId,
    chapters: [{ id: 1, title: 'Capítulo 1', content: 'Texto.' }],
    genres: [], tags: [], comments: [], status: 'published', origin: 'human',
    ratings: { average: 0, count: 0 }, popularity: 0, views: 0, likes: [], favorites: [],
    createdAt: new Date(), updatedAt: new Date()
  });
  const detail = await request(`/api/stories/${antiga.insertedId}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.data.ageRating, 'Livre');
});

test('denúncia de história: exige login, recusa duplicada e a do próprio autor', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: authorToken, body: storyPayload({ title: 'Obra copiada' })
  });
  const storyId = created.data._id;

  const anonima = await request('/api/reports', {
    method: 'POST', body: { targetType: 'story', storyId, reason: 'plagio' }
  });
  assert.equal(anonima.status, 401);

  const propria = await request('/api/reports', {
    method: 'POST', token: authorToken, body: { targetType: 'story', storyId, reason: 'plagio' }
  });
  assert.equal(propria.status, 400);

  const ok = await request('/api/reports', {
    method: 'POST', token: readerToken,
    body: { targetType: 'story', storyId, reason: 'plagio', detail: 'Copiada de outro site.' }
  });
  assert.equal(ok.status, 201);
  assert.equal(ok.data.report.status, 'open');

  const duplicada = await request('/api/reports', {
    method: 'POST', token: readerToken, body: { targetType: 'story', storyId, reason: 'spam' }
  });
  assert.equal(duplicada.status, 409);
});

test('fila é só da moderação; ocultar tira da listagem e da leitura pública', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: authorToken, body: storyPayload({ title: 'Obra a ocultar' })
  });
  const storyId = created.data._id;
  const report = await request('/api/reports', {
    method: 'POST', token: readerToken, body: { targetType: 'story', storyId, reason: 'conteudo-inadequado' }
  });
  assert.equal(report.status, 201);

  const filaLeitor = await request('/api/reports?status=open', { token: readerToken });
  assert.equal(filaLeitor.status, 403);

  const fila = await request('/api/reports?status=open', { token: editorialToken });
  assert.equal(fila.status, 200);
  const item = fila.data.reports.find((r) => r._id === report.data.report._id);
  assert.ok(item, 'denúncia aparece na fila editorial');
  assert.equal(item.targetHidden, false);
  assert.equal(item.snapshot.storyTitle, 'Obra a ocultar');

  const hide = await request(`/api/reports/${report.data.report._id}`, {
    method: 'PATCH', token: editorialToken, body: { action: 'hide' }
  });
  assert.equal(hide.status, 200);
  assert.equal(hide.data.report.status, 'resolved');
  assert.equal(hide.data.report.resolution, 'hidden');

  const list = await request('/api/stories');
  assert.ok(!list.data.stories.some((s) => s._id === storyId), 'oculta some da listagem');
  assert.equal((await request(`/api/stories/${storyId}`)).status, 404, 'oculta some da leitura pública');
  assert.equal((await request(`/api/stories/${storyId}/chapters/1`)).status, 404, 'capítulo oculto também');
  assert.equal((await request(`/api/stories/${storyId}`, { token: authorToken })).status, 200, 'autor continua vendo');

  // Autor não desfaz a ocultação editando a obra.
  const edicao = await request(`/api/stories/${storyId}`, {
    method: 'PUT', token: authorToken, body: { hidden: false, status: 'published' }
  });
  assert.equal(edicao.status, 200);
  assert.equal(edicao.data.hidden, true);

  // Moderação reexibe.
  const unhide = await request(`/api/reports/${report.data.report._id}`, {
    method: 'PATCH', token: editorialToken, body: { action: 'unhide' }
  });
  assert.equal(unhide.status, 200);
  assert.equal((await request(`/api/stories/${storyId}`)).status, 200);
});

test('denúncia de comentário: ocultar some da leitura e da média', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: authorToken, body: storyPayload({ title: 'Obra comentada' })
  });
  const storyId = created.data._id;
  const comment = await request(`/api/stories/${storyId}/comments`, {
    method: 'POST', token: readerToken,
    body: { text: 'Comentário abusivo.', chapterId: 1, paragraphIndex: -1, rating: 1 }
  });
  assert.equal(comment.status, 201);
  const commentId = comment.data._id;

  const report = await request('/api/reports', {
    method: 'POST', token: authorToken,
    body: { targetType: 'comment', storyId, commentId, reason: 'assedio' }
  });
  assert.equal(report.status, 201);

  const hide = await request(`/api/reports/${report.data.report._id}`, {
    method: 'PATCH', token: editorialToken, body: { action: 'hide' }
  });
  assert.equal(hide.status, 200);

  const detail = await request(`/api/stories/${storyId}`);
  assert.equal(detail.status, 200);
  assert.ok(!detail.data.comments.some((c) => c._id === commentId), 'comentário oculto some da leitura');
  assert.equal(detail.data.ratings.count, 0, 'avaliação do comentário oculto sai da média');

  const detailMod = await request(`/api/stories/${storyId}`, { token: editorialToken });
  assert.ok(detailMod.data.comments.some((c) => c._id === commentId), 'moderação continua vendo');
});

test('resolver/descartar e bloqueio simples de conta', async () => {
  const created = await request('/api/stories', {
    method: 'POST', token: authorToken, body: storyPayload({ title: 'Obra do spam' })
  });
  const report = await request('/api/reports', {
    method: 'POST', token: readerToken,
    body: { targetType: 'story', storyId: created.data._id, reason: 'spam' }
  });
  const dismiss = await request(`/api/reports/${report.data.report._id}`, {
    method: 'PATCH', token: editorialToken, body: { action: 'dismiss' }
  });
  assert.equal(dismiss.data.report.status, 'dismissed');
  assert.equal((await request(`/api/stories/${created.data._id}`)).status, 200, 'descartar não oculta');

  const block = await request(`/api/reports/users/${readerId}/block`, {
    method: 'PATCH', token: editorialToken, body: { blocked: true }
  });
  assert.equal(block.status, 200);
  assert.equal(block.data.user.isActive, false);
  const filaBloqueado = await request('/api/reports', { token: readerToken });
  assert.equal(filaBloqueado.status, 401, 'token de conta bloqueada é recusado');

  const unblock = await request(`/api/reports/users/${readerId}/block`, {
    method: 'PATCH', token: editorialToken, body: { blocked: false }
  });
  assert.equal(unblock.data.user.isActive, true);
});

test('cadastro exige confirmação de idade mínima', async () => {
  const semConfirmar = await request('/api/auth/register', {
    method: 'POST',
    body: { username: 'sem_idade', email: 'sem@teste.local', password: 'senha-de-teste', role: 'reader' }
  });
  assert.equal(semConfirmar.status, 400);

  const comConfirmacao = await request('/api/auth/register', {
    method: 'POST',
    body: { username: 'com_idade', email: 'com@teste.local', password: 'senha-de-teste', role: 'reader', ageConfirmed: true }
  });
  assert.equal(comConfirmacao.status, 201);
  const saved = await User.findOne({ email: 'com@teste.local' });
  assert.ok(saved.ageConfirmedAt instanceof Date);
});
