// Formulário de contato interno (Pacote 1 de credibilidade): grava a
// mensagem, avisa a moderação no sino e só a moderação lê a caixa.
// Mongo em memória; rodar da raiz do repo: npm test
process.env.JWT_SECRET = 'segredo-de-teste-contato';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('./models/User');
const Notification = require('./models/Notification');
const ContactMessage = require('./models/ContactMessage');
const contactRouter = require('./routes/contact');

let mongo;
let server;
let baseUrl;
let editorialToken;
let readerToken;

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
  const editorial = await User.create({
    username: 'universo_editorial',
    email: 'editorial@contato.local',
    password: 'senha-de-teste',
    role: 'author'
  });
  const reader = await User.create({
    username: 'leitora_comum',
    email: 'leitora@contato.local',
    password: 'senha-de-teste',
    role: 'reader'
  });
  editorialToken = jwt.sign({ userId: editorial._id }, process.env.JWT_SECRET);
  readerToken = jwt.sign({ userId: reader._id }, process.env.JWT_SECRET);

  const app = express();
  app.use(express.json());
  app.use('/api/contact', contactRouter);
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('mensagem pública é gravada e avisa a moderação no sino', async () => {
  const sent = await request('/api/contact', {
    method: 'POST',
    body: {
      name: 'Leitora',
      email: 'leitora@exemplo.com',
      category: 'direitos-privacidade',
      message: 'Quero solicitar a exclusão dos meus dados, por favor.'
    }
  });
  assert.equal(sent.status, 201);
  const saved = await ContactMessage.findById(sent.data.contact._id);
  assert.equal(saved.category, 'direitos-privacidade');
  assert.equal(saved.status, 'open');
  const notices = await Notification.find({ type: 'system' });
  assert.equal(notices.length, 1);
  assert.match(notices[0].title, /Direitos e privacidade/);
});

test('validação: e-mail inválido e mensagem curta são recusados', async () => {
  const badEmail = await request('/api/contact', {
    method: 'POST',
    body: { email: 'nao-e-email', message: 'Mensagem longa o bastante aqui.' }
  });
  assert.equal(badEmail.status, 400);
  const short = await request('/api/contact', {
    method: 'POST',
    body: { email: 'a@exemplo.com', message: 'oi' }
  });
  assert.equal(short.status, 400);
});

test('caixa de entrada é só da moderação; encerrar funciona', async () => {
  const denied = await request('/api/contact', { token: readerToken });
  assert.equal(denied.status, 403);
  const anonymous = await request('/api/contact');
  assert.equal(anonymous.status, 401);

  const list = await request('/api/contact?status=open', { token: editorialToken });
  assert.equal(list.status, 200);
  assert.equal(list.data.openCount, 1);
  const [message] = list.data.messages;

  const done = await request(`/api/contact/${message._id}`, {
    method: 'PATCH',
    token: editorialToken,
    body: { status: 'done' }
  });
  assert.equal(done.status, 200);
  assert.equal(done.data.contact.status, 'done');
});
