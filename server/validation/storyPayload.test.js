const test = require('node:test');
const assert = require('node:assert/strict');
const { ALLOWED_GENRES, validateStoryPayload } = require('./storyPayload');

const validStory = {
  title: 'O Limiar',
  description: 'Uma história curta para validar a publicação.',
  chapters: [{ id: 1, title: 'Capítulo 1', content: 'A névoa se abriu diante do portal.' }],
  genres: ['Fantasia']
};

test('aceita uma história com gênero suportado', () => assert.equal(validateStoryPayload(validStory), null));
test('rejeita gênero fora do contrato com mensagem explícita', () => assert.equal(validateStoryPayload({ ...validStory, genres: ['Demonstração'] }), 'Gênero inválido: Demonstração'));
test('todos os gêneros expostos pertencem ao contrato', () => {
  for (const genre of ALLOWED_GENRES) assert.equal(validateStoryPayload({ ...validStory, genres: [genre] }), null);
});
