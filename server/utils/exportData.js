// Exportação do autor e backup: montagem e sanitização dos dados.
//
// Regras de segurança (valem para os dois fluxos):
// - Senha/hash e token de recuperação NUNCA saem daqui, nem no backup.
// - A exportação do autor só contém as obras dele e, dentro delas, nada
//   de terceiros: comentários, curtidas e favoritos (ids/textos de
//   outras pessoas) ficam fora.
// - O backup (admin/editorial) mantém comentários/curtidas/favoritos
//   porque a finalidade é restaurar o banco; é arquivo privado do
//   operador, nunca para publicar ou commitar.

const SECRET_KEYS = new Set([
  'password',
  'resetPasswordTokenHash',
  'resetPasswordExpires',
]);

// Cópia profunda sem chaves secretas em qualquer profundidade.
// ObjectId/Date viram string/ISO via toJSON quando disponível.
function stripSecrets(value) {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(stripSecrets);
  if (typeof value === 'object') {
    // ObjectId e afins: sem chaves próprias enumeráveis úteis.
    if (typeof value.toHexString === 'function') return value.toHexString();
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      if (SECRET_KEYS.has(key) || key === '__v') continue;
      out[key] = stripSecrets(item);
    }
    return out;
  }
  return value;
}

const toPlain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

function sanitizeUserForBackup(user) {
  return stripSecrets(toPlain(user));
}

function sanitizeStoryForBackup(story) {
  const plain = stripSecrets(toPlain(story));
  if (Array.isArray(plain.chapters)) {
    plain.chapters = [...plain.chapters].sort((a, b) => a.id - b.id);
  }
  return plain;
}

// Obra na exportação do autor: lista branca de campos próprios.
function authorExportStory(story) {
  const plain = toPlain(story) || {};
  return {
    id: String(plain._id),
    title: plain.title || '',
    description: plain.description || '',
    image: plain.image || '',
    genres: plain.genres || [],
    tags: plain.tags || [],
    status: plain.status || 'draft',
    origin: plain.origin === 'ai' ? 'ai' : 'human',
    views: plain.views || 0,
    ratings: plain.ratings || { average: 0, count: 0 },
    createdAt: plain.createdAt ? new Date(plain.createdAt).toISOString() : null,
    updatedAt: plain.updatedAt ? new Date(plain.updatedAt).toISOString() : null,
    chapters: [...(plain.chapters || [])]
      .sort((a, b) => a.id - b.id)
      .map((chapter) => ({
        id: chapter.id,
        title: chapter.title || '',
        content: chapter.content || '',
      })),
  };
}

function buildAuthorExport({ user, stories, generatedAt = new Date() }) {
  const exported = (stories || []).map(authorExportStory);
  return {
    meta: {
      type: 'universo-author-export',
      version: 1,
      generatedAt: generatedAt.toISOString(),
      counts: {
        stories: exported.length,
        chapters: exported.reduce((sum, story) => sum + story.chapters.length, 0),
      },
    },
    author: {
      id: String(user._id),
      username: user.username,
      email: user.email,
    },
    stories: exported,
  };
}

function buildBackup({ users, stories, generatedAt = new Date(), source = 'api', limitations = [] }) {
  const cleanUsers = (users || []).map(sanitizeUserForBackup);
  const cleanStories = (stories || []).map(sanitizeStoryForBackup);
  return {
    meta: {
      type: 'universo-backup',
      version: 1,
      generatedAt: generatedAt.toISOString(),
      source,
      // Sem senhas/hashes de propósito: restauração exige que cada
      // usuário redefina a senha (docs/BACKUP.md).
      containsPasswords: false,
      limitations,
      counts: {
        users: cleanUsers.length,
        stories: cleanStories.length,
        chapters: cleanStories.reduce(
          (sum, story) => sum + (Array.isArray(story.chapters) ? story.chapters.length : 0),
          0,
        ),
      },
    },
    users: cleanUsers,
    stories: cleanStories,
  };
}

const formatDate = (iso) => (iso ? iso.slice(0, 10) : '—');

// Markdown legível da exportação do autor: uma obra por seção, capítulos
// completos na ordem. O texto dos capítulos vai como o autor escreveu.
function renderAuthorMarkdown(exportData) {
  const lines = [
    `# Histórias de ${exportData.author.username}`,
    '',
    `Exportado do Universo de Histórias em ${formatDate(exportData.meta.generatedAt)} · ` +
      `${exportData.meta.counts.stories} obra(s), ${exportData.meta.counts.chapters} capítulo(s).`,
    '',
  ];
  if (!exportData.stories.length) {
    lines.push('_Nenhuma história nesta conta ainda._', '');
  }
  for (const story of exportData.stories) {
    lines.push(`## ${story.title}`, '');
    const facts = [
      `Status: ${story.status}`,
      story.genres.length ? `Gêneros: ${story.genres.join(', ')}` : null,
      story.tags.length ? `Tags: ${story.tags.join(', ')}` : null,
      story.origin === 'ai' ? 'Origem: história de IA' : 'Origem: autor humano',
      `Criada em: ${formatDate(story.createdAt)}`,
      `Atualizada em: ${formatDate(story.updatedAt)}`,
    ].filter(Boolean);
    lines.push(facts.join(' · '), '');
    if (story.description) lines.push(`> ${story.description}`, '');
    for (const chapter of story.chapters) {
      lines.push(`### ${chapter.title}`, '', chapter.content || '_(capítulo sem texto)_', '');
    }
    lines.push('---', '');
  }
  return lines.join('\n');
}

module.exports = {
  stripSecrets,
  sanitizeUserForBackup,
  sanitizeStoryForBackup,
  authorExportStory,
  buildAuthorExport,
  buildBackup,
  renderAuthorMarkdown,
};
