const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveOriginForCreate, resolveOriginForUpdate, originFilter } = require('./storyOrigin');

test('criação sem origem é humana (obras e autores comuns)', () => {
  assert.deepEqual(resolveOriginForCreate(undefined), { origin: 'human' });
  assert.deepEqual(resolveOriginForCreate(''), { origin: 'human' });
});

test('autor pode autodeclarar história de IA na criação', () => {
  assert.deepEqual(resolveOriginForCreate('ai'), { origin: 'ai' });
});

test('origem inválida é erro explícito, nunca vira humana em silêncio', () => {
  const result = resolveOriginForCreate('ia');
  assert.equal(result.status, 400);
  assert.match(result.error, /Origem inválida/);
});

test('edição sem origem mantém a atual', () => {
  assert.deepEqual(resolveOriginForUpdate('ai', undefined, 'author'), { origin: 'ai' });
  assert.deepEqual(resolveOriginForUpdate(undefined, undefined, 'author'), { origin: 'human' });
});

test('dono pode marcar humana como IA depois de publicar', () => {
  assert.deepEqual(resolveOriginForUpdate('human', 'ai', 'author'), { origin: 'ai' });
});

test('catraca: dono não remove o selo de IA, admin remove', () => {
  const denied = resolveOriginForUpdate('ai', 'human', 'author');
  assert.equal(denied.status, 403);
  assert.deepEqual(resolveOriginForUpdate('ai', 'human', 'admin'), { origin: 'human' });
});

test('filtro de listagem separa IA e inclui obra antiga sem campo entre as humanas', () => {
  assert.deepEqual(originFilter(undefined), {});
  assert.deepEqual(originFilter('ai'), { origin: 'ai' });
  assert.deepEqual(originFilter('human'), { origin: { $ne: 'ai' } });
  assert.equal(originFilter('robô').status, 400);
});
