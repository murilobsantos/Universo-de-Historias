// Boas-vindas no cadastro (sino + e-mail padrão) e aviso genérico do
// sistema (atualização/manutenção/empurrão). Mongo em memória;
// rodar da raiz do repo: npm test
process.env.JWT_SECRET = 'segredo-de-teste-boas-vindas';
delete process.env.RESEND_API_KEY;
delete process.env.EMAIL_FROM;

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('./models/User');
const Notification = require('./models/Notification');
const authRouter = require('./routes/auth');
const notificationsRouter = require('./routes/notifications');
const { sendWelcomeEmail } = require('./utils/email');

let mongo;
let server;
let baseUrl;
let editorialToken;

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

const register = (username, role) => request('/api/auth/register', {
  method: 'POST',
  body: {
    username,
    email: `${username}@boasvindas.local`,
    password: 'senha-de-teste-123',
    role,
    ageConfirmed: true
  }
});

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const editorial = await User.create({
    username: 'universo_editorial',
    email: 'editorial@boasvindas.local',
    password: 'senha-de-teste-123',
    role: 'author'
  });
  editorialToken = jwt.sign({ userId: editorial._id }, process.env.JWT_SECRET);

  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);
  app.use('/api/notifications', notificationsRouter);
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('cadastro de autor cria aviso de boas-vindas com empurrão Pix', async () => {
  const created = await register('autora_nova', 'author');
  assert.equal(created.status, 201);
  const list = await request('/api/notifications', { token: created.data.token });
  assert.equal(list.status, 200);
  assert.equal(list.data.unreadCount, 1);
  const [notice] = list.data.notifications;
  assert.equal(notice.type, 'welcome');
  assert.equal(notice.title, 'Bem-vindo ao Universo, autor');
  assert.match(notice.body, /chave Pix/);
  assert.equal(notice.link, '/nova');
  assert.equal(notice.storyId, null);
});

test('cadastro de leitor cria aviso de boas-vindas de leitura', async () => {
  const created = await register('leitor_novo', 'reader');
  assert.equal(created.status, 201);
  const list = await request('/api/notifications', { token: created.data.token });
  const [notice] = list.data.notifications;
  assert.equal(notice.type, 'welcome');
  assert.equal(notice.title, 'Bem-vindo ao Universo');
  assert.equal(notice.link, '/home');
});

test('e-mail de boas-vindas sem Resend configurado não quebra nada', async () => {
  const result = await sendWelcomeEmail('alguem@boasvindas.local', {
    username: 'alguem', role: 'author', appUrl: 'https://universohistorias.vercel.app'
  });
  assert.equal(result.sent, false);
  assert.equal(result.reason, 'not-configured');
});

test('backfill de boas-vindas é idempotente e mira um username', async () => {
  // Conta antiga, criada direto no banco (sem passar pelo cadastro).
  const antiga = await User.create({
    username: 'autor_antigo',
    email: 'autor_antigo@boasvindas.local',
    password: 'senha-de-teste-123',
    role: 'author'
  });
  const first = await request('/api/notifications/system', {
    method: 'POST', token: editorialToken,
    // Caixa diferente da gravada: username é digitado pela pessoa.
    body: { type: 'welcome', username: 'AUTOR_ANTIGO' }
  });
  assert.equal(first.status, 200);
  assert.deepEqual(first.data, { notified: 1, skipped: 0 });

  const second = await request('/api/notifications/system', {
    method: 'POST', token: editorialToken,
    body: { type: 'welcome', username: 'autor_antigo' }
  });
  assert.deepEqual(second.data, { notified: 0, skipped: 1 });
  assert.equal(
    await Notification.countDocuments({ user: antiga._id, type: 'welcome' }), 1
  );
});

test('aviso do sistema: só editorial/admin, destino por papel', async () => {
  const reader = await register('leitora_sistema', 'reader');
  const denied = await request('/api/notifications/system', {
    method: 'POST', token: reader.data.token,
    body: { title: 'Manutenção', body: 'Voltamos já.' }
  });
  assert.equal(denied.status, 403);

  const sent = await request('/api/notifications/system', {
    method: 'POST', token: editorialToken,
    body: {
      title: 'Atualização no Universo',
      body: 'Agora o sino avisa novidades do site.',
      link: '/home',
      roles: ['reader']
    }
  });
  assert.equal(sent.status, 200);
  assert.ok(sent.data.notified >= 1);

  const list = await request('/api/notifications', { token: reader.data.token });
  const system = list.data.notifications.find((item) => item.type === 'system');
  assert.equal(system.title, 'Atualização no Universo');
  assert.equal(system.link, '/home');

  const external = await request('/api/notifications/system', {
    method: 'POST', token: editorialToken,
    body: { title: 'X', body: 'Y', link: 'https://exemplo.com' }
  });
  assert.equal(external.status, 400);
});
