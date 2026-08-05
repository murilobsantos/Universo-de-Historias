const ALLOWED_GENRES = Object.freeze([
  'Ficção Científica', 'Fantasia', 'Romance', 'Mistério',
  'Aventura', 'Terror', 'Drama', 'Suspense'
]);

function validateStoryPayload(payload = {}) {
  const { title, description, chapters, genres = [] } = payload;
  if (typeof title !== 'string' || !title.trim()) return 'O título é obrigatório';
  if (typeof description !== 'string' || !description.trim()) return 'A descrição é obrigatória';
  if (!Array.isArray(chapters) || chapters.length === 0) return 'Adicione ao menos um capítulo';
  if (chapters.some((chapter) => !Number.isInteger(chapter?.id) || typeof chapter?.title !== 'string' || !chapter.title.trim() || typeof chapter?.content !== 'string' || !chapter.content.trim())) {
    return 'Todo capítulo precisa de identificador, título e conteúdo';
  }
  if (!Array.isArray(genres)) return 'Gêneros devem ser enviados como uma lista';
  const invalidGenres = genres.filter((genre) => !ALLOWED_GENRES.includes(genre));
  if (invalidGenres.length > 0) return `Gênero inválido: ${invalidGenres.join(', ')}`;
  return null;
}

module.exports = { ALLOWED_GENRES, validateStoryPayload };
