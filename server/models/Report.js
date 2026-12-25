const mongoose = require('mongoose');

// Denúncia de história ou comentário, feita por usuário logado.
// O snapshot guarda título/texto no momento da denúncia para a fila
// de moderação continuar legível mesmo se o conteúdo for editado,
// ocultado ou apagado depois.
const reportSchema = new mongoose.Schema({
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetType: {
    type: String,
    enum: ['story', 'comment'],
    required: true
  },
  story: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Story',
    required: true
  },
  // _id do subdocumento em story.comments (só para targetType comment).
  commentId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  // Autor do conteúdo denunciado (autor da obra ou do comentário).
  targetAuthor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reason: {
    type: String,
    enum: ['plagio', 'conteudo-inadequado', 'assedio', 'spam', 'classificacao-incorreta', 'outro'],
    required: true
  },
  detail: {
    type: String,
    default: '',
    maxlength: 1000
  },
  status: {
    type: String,
    enum: ['open', 'resolved', 'dismissed'],
    default: 'open'
  },
  // Como foi encerrada: 'hidden' (conteúdo ocultado), 'unhidden'
  // (reexibido), 'resolved' (procedente sem ocultar) ou 'dismissed'.
  resolution: {
    type: String,
    enum: ['hidden', 'unhidden', 'resolved', 'dismissed', null],
    default: null
  },
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  snapshot: {
    storyTitle: { type: String, default: '' },
    commentText: { type: String, default: '' }
  }
}, {
  timestamps: true
});

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporter: 1, createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);
