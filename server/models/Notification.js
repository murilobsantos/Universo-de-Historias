const mongoose = require('mongoose');

// Aviso in-app para o leitor (sino no header). Hoje só existe um tipo:
// capítulo novo numa história favoritada. storyTitle/chapterTitle são
// retratos do momento do aviso — a lista continua legível mesmo se a
// obra for renomeada ou removida depois.
const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['new_chapter'],
    required: true
  },
  story: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Story',
    required: true
  },
  storyTitle: { type: String, required: true },
  chapterId: { type: Number, required: true },
  chapterTitle: { type: String, default: '' },
  readAt: { type: Date, default: null }
}, {
  timestamps: true
});

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });

module.exports = mongoose.models.Notification
  || mongoose.model('Notification', notificationSchema);
