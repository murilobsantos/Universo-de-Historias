const ALLOWED_GENRES = Object.freeze([
  'Ficção Científica', 'Fantasia', 'Romance', 'Mistério',
  'Aventura', 'Terror', 'Drama', 'Suspense'
]);

const AGE_RATINGS = Object.freeze(['Livre', '12', '14', '16', '18']);

function validateStoryPayload(payload = {}) {
  const { title, description, chapters, genres = [] } = payload;
  // Pergunta do autor por capítulo: opcional, texto curto.
  if (Array.isArray(chapters) && chapters.some((chapter) =>
    chapter?.authorQuestion !== undefined
    && (typeof chapter.authorQuestion !== 'string' || chapter.authorQuestion.trim().length > 300))) {
    return 'A pergunta do autor pode ter no máximo 300 caracteres.';
  }
  // Agendamento por capítulo: data válida ou vazio/nulo (sem agendar).
  if (Array.isArray(chapters) && chapters.some((chapter) =>
    chapter?.publishAt !== undefined && chapter?.publishAt !== null && chapter?.publishAt !== ''
    && Number.isNaN(new Date(chapter.publishAt).getTime()))) {
    return 'Data de agendamento de capítulo inválida.';
  }
  if (payload.ageRating !== undefined && !AGE_RATINGS.includes(payload.ageRating)) {
    return 'Classificação etária inválida. Escolha Livre, 12, 14, 16 ou 18.';
  }
  if (typeof title !== 'string' || !title.trim()) return 'O título é obrigatório';
  // Rascunho pode estar incompleto: só título (e gêneros válidos) é exigido.
  // Publicar continua exigindo sinopse e capítulo com conteúdo.
  if (payload.status !== 'published') {
    if (chapters !== undefined && !Array.isArray(chapters)) return 'Capítulos devem ser enviados como uma lista';
    if (Array.isArray(chapters) && chapters.some((chapter) => !Number.isInteger(chapter?.id))) {
      return 'Todo capítulo precisa de identificador';
    }
    if (!Array.isArray(genres)) return 'Gêneros devem ser enviados como uma lista';
    const invalid = genres.filter((genre) => !ALLOWED_GENRES.includes(genre));
    if (invalid.length > 0) return `Gênero inválido: ${invalid.join(', ')}`;
    return null;
  }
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

module.exports = { ALLOWED_GENRES, AGE_RATINGS, validateStoryPayload };
