// Testes de exportação do autor e backup do operador (Mongo em memória).
// Rodar da raiz do repo: npm test
process.env.JWT_SECRET = 'segredo-de-teste-export';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const Story = require('./models/Story');
const User = require('./models/User');
const usersRouter = require('./routes/users');

let mongo;
let server;
let baseUrl;
const tokens = {};

async function request(path, { token } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const text = await response.text();
  let data = {};
  try { data = JSON.parse(text); } catch { /* markdown */ }
  return { status: response.status, headers: response.headers, text, data };
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  const makeUser = async (username, role = 'author') => {
    const user = await User.create({
      username, email: `${username}@teste.local`, password: 'senha-de-teste', role,
    });
    tokens[username] = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    return user;
  };
  const autora = await makeUser('autora_export');
  const outro = await makeUser('outro_autor');
  await makeUser('leitora_comum', 'reader');
  await makeUser('universo_editorial');
  await makeUser('admin_export', 'admin');

  await Story.create({
    title: 'Obra publicada da autora',
    description: 'Sinopse.',
    author: autora._id,
    status: 'published',
    genres: ['Fantasia'],
    chapters: [
      { id: 2, title: 'Segundo', content: 'Texto do segundo capítulo.' },
      { id: 1, title: 'Primeiro', content: 'Texto do primeiro capítulo.' },
    ],
    comments: [{ user: outro._id, text: 'Comentário de terceiro que não exporta' }],
    likes: [outro._id],
    favorites: [outro._id],
  });
  await Story.create({
    title: 'Rascunho da autora',
    author: autora._id,
    status: 'draft',
    chapters: [{ id: 1, title: 'Rascunho 1', content: 'Ainda escrevendo.' }],
  });
  await Story.create({
    title: 'Obra secreta de outro autor',
    author: outro._id,
    status: 'published',
    chapters: [{ id: 1, title: 'Alheio', content: 'Não pode vazar.' }],
  });

  const app = express();
  app.use(express.json());
  app.use('/api/users', usersRouter);
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

test('exportação exige login e valida o formato', async () => {
  assert.equal((await request('/api/users/me/export')).status, 401);
  const invalid = await request('/api/users/me/export?format=pdf', { token: tokens.autora_export });
  assert.equal(invalid.status, 400);
});

test('exportação JSON: só obras próprias (com rascunho), capítulos completos e ordenados, sem terceiros', async () => {
  const { status, headers, text, data } = await request(
    '/api/users/me/export?format=json', { token: tokens.autora_export },
  );
  assert.equal(status, 200);
  assert.match(headers.get('content-disposition') || '', /attachment; filename="universo-historias-autora_export-\d{4}-\d{2}-\d{2}\.json"/);
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.deepEqual(data.meta.counts, { stories: 2, chapters: 3 });
  assert.equal(data.author.username, 'autora_export');

  const titles = data.stories.map((story) => story.title);
  assert.ok(titles.includes('Obra publicada da autora'));
  assert.ok(titles.includes('Rascunho da autora'));
  assert.ok(!text.includes('Obra secreta de outro autor'));
  assert.ok(!text.includes('Não pode vazar'));
  assert.ok(!text.includes('Comentário de terceiro'));
  assert.ok(!text.includes('password'));

  const published = data.stories.find((story) => story.title === 'Obra publicada da autora');
  assert.deepEqual(published.chapters.map((c) => c.id), [1, 2]);
  assert.equal(published.chapters[0].content, 'Texto do primeiro capítulo.');
  assert.equal(published.comments, undefined);
  assert.equal(published.likes, undefined);
  assert.equal(published.favorites, undefined);
});

test('exportação Markdown: títulos e texto completo, sem obra alheia', async () => {
  const { status, headers, text } = await request(
    '/api/users/me/export?format=md', { token: tokens.autora_export },
  );
  assert.equal(status, 200);
  assert.match(headers.get('content-type') || '', /text\/markdown/);
  assert.ok(text.includes('# Histórias de autora_export'));
  assert.ok(text.includes('## Obra publicada da autora'));
  assert.ok(text.includes('Texto do segundo capítulo.'));
  assert.ok(text.includes('## Rascunho da autora'));
  assert.ok(!text.includes('Obra secreta de outro autor'));
});

test('backup: leitor e autor comum recebem 403; editorial e admin recebem sem senhas', async () => {
  assert.equal((await request('/api/users/admin/backup')).status, 401);
  assert.equal(
    (await request('/api/users/admin/backup', { token: tokens.leitora_comum })).status, 403,
  );
  assert.equal(
    (await request('/api/users/admin/backup', { token: tokens.autora_export })).status, 403,
  );

  for (const username of ['universo_editorial', 'admin_export']) {
    const { status, text, data } = await request(
      '/api/users/admin/backup', { token: tokens[username] },
    );
    assert.equal(status, 200, username);
    assert.equal(data.meta.type, 'universo-backup');
    assert.equal(data.meta.containsPasswords, false);
    assert.equal(data.meta.counts.users, 5);
    assert.equal(data.meta.counts.stories, 3);
    assert.equal(data.meta.counts.chapters, 4);
    assert.ok(!text.includes('password'));
    assert.ok(!text.includes('resetPassword'));
    // Backup é do operador: comentários entram para restaurar o banco.
    assert.ok(text.includes('Comentário de terceiro'));
    assert.ok(data.users.every((user) => user.username && user.email));
  }
});
