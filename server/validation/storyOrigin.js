// Origem da obra: 'human' (autor humano) ou 'ai' (gerada com IA).
//
// Decisão de controle (2026-12-17, frente novelinha de IA):
// - O padrão é 'human': obras antigas, sem o campo, são humanas e nenhum
//   autor comum é rotulado como IA sem declarar.
// - Declarar 'ai' é livre para o próprio autor (na criação ou depois):
//   rotular é transparência, e dificultar a declaração só empurra a obra
//   de IA para o anonimato.
// - Remover o selo ('ai' -> 'human') é só para admin. É uma catraca de
//   mão única: quem declarou IA por engano pede revisão, mas ninguém
//   esconde a origem depois de publicada a declaração.
// - Valor fora do enum é erro explícito (400), nunca convertido em
//   silêncio para 'human' — senão um typo esconderia uma obra de IA.

const STORY_ORIGINS = Object.freeze(['human', 'ai']);

function invalidOrigin(requested) {
  return {
    error: `Origem inválida: ${String(requested)}. Use "human" (autor humano) ou "ai" (história de IA).`,
    status: 400
  };
}

// Criação: omitido = humano; 'ai' = autodeclaração do autor.
function resolveOriginForCreate(requested) {
  if (requested === undefined || requested === null || requested === '') {
    return { origin: 'human' };
  }
  if (!STORY_ORIGINS.includes(requested)) return invalidOrigin(requested);
  return { origin: requested };
}

// Edição: omitido = mantém; humano -> IA livre para o dono;
// IA -> humano só admin (catraca, ver cabeçalho).
function resolveOriginForUpdate(current, requested, role) {
  const currentOrigin = current === 'ai' ? 'ai' : 'human';
  if (requested === undefined || requested === null || requested === '') {
    return { origin: currentOrigin };
  }
  if (!STORY_ORIGINS.includes(requested)) return invalidOrigin(requested);
  if (requested === currentOrigin) return { origin: currentOrigin };
  if (currentOrigin === 'ai' && requested === 'human' && role !== 'admin') {
    return {
      error: 'O selo "História de IA" só pode ser removido por um administrador. Se a marcação foi um engano, peça revisão à equipe do Universo de Histórias.',
      status: 403
    };
  }
  return { origin: requested };
}

// Filtro de listagem (?origin=ai|human). 'human' usa $ne para incluir
// obras antigas gravadas antes do campo existir.
function originFilter(requested) {
  if (requested === undefined || requested === null || requested === '') return {};
  if (requested === 'ai') return { origin: 'ai' };
  if (requested === 'human') return { origin: { $ne: 'ai' } };
  return invalidOrigin(requested);
}

module.exports = { STORY_ORIGINS, resolveOriginForCreate, resolveOriginForUpdate, originFilter };
