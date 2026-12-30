// Pacote de retenção sem conta: seguir por e-mail (+ descadastro),
// selo de 1 toque e enquete de fim de capítulo. Mongo em memória.
process.env.JWT_SECRET = 'segredo-de-teste-retencao';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('./models/User');
const Story = require('./models/Story');
const EmailSubscription = require('./models/EmailSubscription');
const ChapterInteraction = require('./models/ChapterInteraction');
const retentionRouter = require('./routes/retention');
const { notifyNewChapters } = require('./utils/notifications');

let mongo;
let server;
let baseUrl;
let story;

async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await response.text();
  let data = {};
  try { data = JSON.parse(text); } catch { /* página HTML do descadastro */ }
  return { status: response.status, data, text };
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const author = await User.create({
    username: 'autora_teste', email: 'autora@teste.local',
    password: 'x'.repeat(8), role: 'author'
  });
  story = await Story.create({
    title: 'História de Teste',
    author: author._id,
    status: 'published',
    chapters: [
      { id: 1, title: 'Capítulo um', content: 'texto', authorQuestion: 'Ele fez a escolha certa?' },
      { id: 2, title: 'Capítulo dois', content: 'texto' }
    ]
  });
  const app = express();
  app.use(express.json());
  app.use('/api', retentionRouter);
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('assina aviso por e-mail sem conta, sem duplicar e sem expor a lista', async () => {
  const first = await request(`/api/stories/${story._id}/subscribe-email`, {
    method: 'POST', body: { email: 'Leitora@Exemplo.com' }
  });
  assert.equal(first.status, 201);
  assert.ok(!JSON.stringify(first.data).includes('leitora@exemplo.com'));

  const again = await request(`/api/stories/${story._id}/subscribe-email`, {
    method: 'POST', body: { email: 'leitora@exemplo.com' }
  });
  assert.equal(again.status, 201);
  assert.equal(await EmailSubscription.countDocuments({ story: story._id }), 1);

  const invalid = await request(`/api/stories/${story._id}/subscribe-email`, {
    method: 'POST', body: { email: 'não-é-email' }
  });
  assert.equal(invalid.status, 400);
});

test('descadastro pelo token remove a assinatura; token inválido não remove nada', async () => {
  const sub = await EmailSubscription.findOne({ story: story._id }).lean();
  assert.ok(sub.token.length >= 32);

  const bad = await request('/api/subscriptions/unsubscribe?token=00000000000000000000000000000000');
  assert.equal(bad.status, 404);
  assert.equal(await EmailSubscription.countDocuments({ story: story._id }), 1);

  const ok = await request(`/api/subscriptions/unsubscribe?token=${sub.token}`);
  assert.equal(ok.status, 200);
  assert.match(ok.text, /Aviso cancelado/);
  assert.equal(await EmailSubscription.countDocuments({ story: story._id }), 0);
});

test('capítulo novo dispara para assinante sem conta sem quebrar sem Resend', async () => {
  await EmailSubscription.create({
    email: 'assinante@exemplo.com', story: story._id, token: 'a'.repeat(48)
  });
  delete process.env.RESEND_API_KEY;
  delete process.env.EMAIL_FROM;
  const result = await notifyNewChapters(story, [{ id: 2, title: 'Capítulo dois' }]);
  assert.equal(result.emailed, 0);
  await EmailSubscription.deleteMany({});
});

test('selo de 1 toque liga/desliga e conta uma vez por visitante', async () => {
  const path = `/api/stories/${story._id}/chapters/1/reaction`;
  const on = await request(path, { method: 'POST', body: { visitorId: 'visitante-aaa' } });
  assert.equal(on.status, 200);
  assert.equal(on.data.reactions, 1);
  assert.equal(on.data.reacted, true);

  const other = await request(path, { method: 'POST', body: { visitorId: 'visitante-bbb' } });
  assert.equal(other.data.reactions, 2);

  const off = await request(path, { method: 'POST', body: { visitorId: 'visitante-aaa' } });
  assert.equal(off.data.reactions, 1);
  assert.equal(off.data.reacted, false);
});

test('enquete usa a pergunta do autor, um voto por visitante, troca permitida', async () => {
  const state = await request(
    `/api/stories/${story._id}/chapters/1/interaction?visitorId=visitante-aaa`
  );
  assert.equal(state.data.poll.question, 'Ele fez a escolha certa?');
  assert.equal(state.data.poll.options.length, 3);
  assert.equal(state.data.poll.myVote, null);

  const vote = await request(`/api/stories/${story._id}/chapters/1/poll`, {
    method: 'POST', body: { visitorId: 'visitante-aaa', option: 0 }
  });
  assert.equal(vote.data.poll.totalVotes, 1);
  assert.deepEqual(vote.data.poll.votes, [1, 0, 0]);

  const change = await request(`/api/stories/${story._id}/chapters/1/poll`, {
    method: 'POST', body: { visitorId: 'visitante-aaa', option: 2 }
  });
  assert.equal(change.data.poll.totalVotes, 1);
  assert.deepEqual(change.data.poll.votes, [0, 0, 1]);

  const invalid = await request(`/api/stories/${story._id}/chapters/1/poll`, {
    method: 'POST', body: { visitorId: 'visitante-aaa', option: 9 }
  });
  assert.equal(invalid.status, 400);
});

test('sem pergunta do autor, enquete padrão de reação à leitura', async () => {
  const state = await request(`/api/stories/${story._id}/chapters/2/interaction`);
  assert.equal(state.data.poll.question, 'O que você achou do capítulo?');
  assert.equal(state.data.reactions, 0);
  assert.equal(await ChapterInteraction.countDocuments({ chapterId: 2 }), 0);
});
