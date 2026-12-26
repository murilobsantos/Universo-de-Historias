const mongoose = require('mongoose');

const chapterSchema = new mongoose.Schema({
  id: {
    type: Number,
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,
    default: ''
  },
  // Pergunta opcional do autor exibida sobre os comentários do
  // capítulo ("o que você achou da escolha dele?") — gancho de conversa.
  authorQuestion: {
    type: String,
    default: '',
    trim: true,
    maxlength: 300
  },
  // Leituras deste capítulo (contador do dashboard do autor).
  // Incrementado na leitura pública; autor e bots não contam.
  reads: {
    type: Number,
    default: 0
  },
  // Agendamento opcional: capítulo futuro fica oculto para leitores
  // (autor/moderação veem) e só é anunciado quando vence e a obra é
  // salva de novo — publicação preguiçosa, sem cron.
  publishAt: {
    type: Date,
    default: null
  }
});

const commentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    required: true
  },
  // Capítulo ao qual o comentário pertence (id numérico de chapters[].id).
  // Opcional: comentários antigos, anteriores a este campo, não têm
  // chapterId e são tratados como comentários da obra como um todo
  // (não aparecem na lista de um capítulo específico).
  chapterId: {
    type: Number,
    default: null
  },
  paragraphIndex: {
    type: Number,
    default: -1 // -1 para comentários do capítulo (não de um parágrafo)
  },
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  // Ocultado pela moderação (denúncia): some da leitura pública e da
  // média de avaliação, mas continua no banco para revisão/reexibição.
  hidden: {
    type: Boolean,
    default: false
  },
  date: {
    type: Date,
    default: Date.now
  }
});

const storySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    default: '',
    maxlength: 1000
  },
  image: {
    type: String,
    default: 'https://picsum.photos/seed/default/800/600'
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  chapters: [chapterSchema],
  genres: [{
    type: String,
    enum: ['Ficção Científica', 'Fantasia', 'Romance', 'Mistério', 'Aventura', 'Terror', 'Drama', 'Suspense']
  }],
  tags: [String],
  ratings: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  comments: [commentSchema],
  popularity: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  // Origem da obra: 'human' (autor humano) ou 'ai' (gerada com IA,
  // exibida com o selo "História de IA"). Default 'human' mantém as
  // obras antigas, gravadas sem o campo, como humanas. Quem pode
  // mudar o valor está em server/validation/storyOrigin.js.
  origin: {
    type: String,
    enum: ['human', 'ai'],
    default: 'human'
  },
  // Classificação etária indicativa declarada pelo autor. Obra antiga
  // sem o campo é exibida como 'Livre' (normalização nas respostas).
  ageRating: {
    type: String,
    enum: ['Livre', '12', '14', '16', '18'],
    default: 'Livre'
  },
  // Ocultada pela moderação (denúncia): fora de listagens e da leitura
  // pública; autor e moderação continuam vendo. Só a moderação muda.
  hidden: {
    type: Boolean,
    default: false
  },
  views: {
    type: Number,
    default: 0
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  favorites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  // Capítulos já anunciados a quem favoritou (aviso de capítulo novo).
  // Evita reavisar em edição/republicação e cobre o capítulo adicionado
  // ainda em rascunho: ele só é anunciado quando a obra é publicada.
  // Obra antiga publicada sem o campo é inicializada na primeira edição
  // (ver PUT /stories/:id), sem avisar os capítulos que já existiam.
  notifiedChapterIds: [{ type: Number }],
  // Obra já anunciada aos seguidores do autor (aviso de obra nova).
  // Evita reanunciar em arquivar/republicar; obra antiga publicada sem
  // o campo é marcada na primeira edição sem disparar aviso.
  workAnnounced: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Índices para busca
storySchema.index({ title: 'text', description: 'text', tags: 'text' });
storySchema.index({ genres: 1 });
storySchema.index({ popularity: -1 });
storySchema.index({ 'ratings.average': -1 });
storySchema.index({ createdAt: -1 });
storySchema.index({ origin: 1 });

// Método para calcular rating médio
storySchema.methods.updateAverageRating = function() {
  const chapterComments = this.comments.filter(c => c.paragraphIndex === -1 && c.rating && !c.hidden);
  if (chapterComments.length === 0) {
    this.ratings.average = 0;
    this.ratings.count = 0;
    return;
  }

  const sum = chapterComments.reduce((acc, comment) => acc + comment.rating, 0);
  this.ratings.average = sum / chapterComments.length;
  this.ratings.count = chapterComments.length;
};

// Método para obter preview
storySchema.methods.getPreview = function(includeScheduled = false) {
  const now = Date.now();
  const visibleChapters = (this.chapters || []).filter((chapter) =>
    includeScheduled || !chapter.publishAt || new Date(chapter.publishAt).getTime() <= now);
  return {
    _id: this._id,
    title: this.title,
    description: this.description,
    image: this.image,
    author: this.author,
    genres: this.genres,
    tags: this.tags,
    ratings: this.ratings,
      popularity: this.popularity,
      chapterCount: visibleChapters.length,
      chapters: visibleChapters.map((chapter) => ({
        id: chapter.id,
        title: chapter.title
      })),
    status: this.status,
    // Obra antiga sem o campo é humana (ver default do schema).
    origin: this.origin === 'ai' ? 'ai' : 'human',
    ageRating: ['12', '14', '16', '18'].includes(this.ageRating) ? this.ageRating : 'Livre',
    hidden: Boolean(this.hidden),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

module.exports = mongoose.model('Story', storySchema);
