// Testes da coleção Papel e Tinta da Oficina do Pavilhão (Mongo em memória).
process.env.JWT_SECRET = process.env.JWT_SECRET || 'teste-loja';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('./models/User');
const usersRouter = require('./routes/users');

let mongo;
let server;
let baseUrl;
let token;

async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const user = await User.create({
    username: 'leitora_loja', email: 'leitora_loja@teste.local',
    password: 'senha-de-teste', economy: { coins: 200, readChapters: [] },
  });
  token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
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

test('compra e equipa selo novo (categoria seal)', async () => {
  const buy = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'seal:vermelhao' },
  });
  assert.equal(buy.status, 200);
  assert.equal(buy.data.coins, 160);
  assert.ok(buy.data.inventory.includes('seal:vermelhao'));

  const equip = await request('/api/users/profile/customization/equip', {
    method: 'POST', body: { itemId: 'seal:vermelhao' },
  });
  assert.equal(equip.status, 200);
  assert.equal(equip.data.equipped.seal, 'seal:vermelhao');
});

test('compra banner novo e recusa recompra e item inexistente', async () => {
  const buy = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'banner:rio-lanternas' },
  });
  assert.equal(buy.status, 200);
  assert.equal(buy.data.coins, 65);

  const again = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'banner:rio-lanternas' },
  });
  assert.equal(again.status, 409);

  const bogus = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'seal:inexistente' },
  });
  assert.equal(bogus.status, 400);
});

test('sem moedas não compra e equipar sem possuir é recusado', async () => {
  const poor = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'banner:vale-nevoa' },
  });
  assert.equal(poor.status, 400);

  const equip = await request('/api/users/profile/customization/equip', {
    method: 'POST', body: { itemId: 'frame:pinheiro-lua' },
  });
  assert.equal(equip.status, 403);
});

test('compra e equipa banner premium Espadachim sob a lua', async () => {
  const user = await User.create({
    username: 'leitor_premium', email: 'leitor_premium@teste.local',
    password: 'senha-de-teste-123', economy: { coins: 200 },
  });
  token = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET);
  const buy = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'banner:espadachim-lua' },
  });
  assert.equal(buy.status, 200);
  assert.equal(buy.data.coins, 80);
  assert.ok(buy.data.inventory.includes('banner:espadachim-lua'));

  const equip = await request('/api/users/profile/customization/equip', {
    method: 'POST', body: { itemId: 'banner:espadachim-lua' },
  });
  assert.equal(equip.status, 200);
  assert.equal(equip.data.equipped.banner, 'banner:espadachim-lua');
});

test('coleção Tinta Viva: compra e equipa banner premium e selo enso', async () => {
  const user = await User.create({
    username: 'leitor_tinta_viva', email: 'leitor_tinta_viva@teste.local',
    password: 'senha-teste-123', economy: { coins: 300, readChapters: [] },
  });
  token = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET);
  const buy = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'banner:dragao-tempestade' },
  });
  assert.equal(buy.status, 200);
  assert.equal(buy.data.coins, 140);

  const equip = await request('/api/users/profile/customization/equip', {
    method: 'POST', body: { itemId: 'banner:dragao-tempestade' },
  });
  assert.equal(equip.status, 200);
  assert.equal(equip.data.equipped.banner, 'banner:dragao-tempestade');

  const buySeal = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'seal:enso' },
  });
  assert.equal(buySeal.status, 200);
  assert.equal(buySeal.data.coins, 75);

  const equipSeal = await request('/api/users/profile/customization/equip', {
    method: 'POST', body: { itemId: 'seal:enso' },
  });
  assert.equal(equipSeal.status, 200);
  assert.equal(equipSeal.data.equipped.seal, 'seal:enso');
});

test('coleção animada: compra e equipa banner, selo e moldura vivos', async () => {
  const user = await User.create({
    username: 'leitor_vivo', email: 'leitor_vivo@teste.local',
    password: 'senha-teste-123', economy: { coins: 500, readChapters: [] },
  });
  token = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET);
  const buy = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'banner:dragao-tempestade-vivo' },
  });
  assert.equal(buy.status, 200);
  assert.equal(buy.data.coins, 280);
  const equip = await request('/api/users/profile/customization/equip', {
    method: 'POST', body: { itemId: 'banner:dragao-tempestade-vivo' },
  });
  assert.equal(equip.status, 200);
  assert.equal(equip.data.equipped.banner, 'banner:dragao-tempestade-vivo');

  const buySeal = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'seal:enso-vivo' },
  });
  assert.equal(buySeal.status, 200);
  assert.equal(buySeal.data.coins, 170);
  const equipSeal = await request('/api/users/profile/customization/equip', {
    method: 'POST', body: { itemId: 'seal:enso-vivo' },
  });
  assert.equal(equipSeal.data.equipped.seal, 'seal:enso-vivo');

  const buyFrame = await request('/api/users/profile/customization/purchase', {
    method: 'POST', body: { itemId: 'frame:carvao-vivo' },
  });
  assert.equal(buyFrame.status, 200);
  assert.equal(buyFrame.data.coins, 75);
  const equipFrame = await request('/api/users/profile/customization/equip', {
    method: 'POST', body: { itemId: 'frame:carvao-vivo' },
  });
  assert.equal(equipFrame.data.equipped.frame, 'frame:carvao-vivo');
});
