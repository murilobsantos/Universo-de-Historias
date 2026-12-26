const mongoose = require('mongoose');

// Aviso in-app para o leitor (sino no header). Tipos: capítulo novo
// (história favoritada ou autor seguido) e obra nova de autor seguido.
// storyTitle/chapterTitle/authorName são retratos do momento do aviso —
// a lista continua legível mesmo se a obra for renomeada ou removida.
const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['new_chapter', 'new_story'],
    required: true
  },
  story: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Story',
    required: true
  },
  storyTitle: { type: String, required: true },
  // Nulo em 'new_story' (o aviso é da obra, não de um capítulo).
  chapterId: { type: Number, default: null },
  chapterTitle: { type: String, default: '' },
  authorName: { type: String, default: '' },
  readAt: { type: Date, default: null }
}, {
  timestamps: true
});

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });

module.exports = mongoose.models.Notification
  || mongoose.model('Notification', notificationSchema);
