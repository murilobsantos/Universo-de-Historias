const mongoose = require('mongoose');

// Aviso in-app para o leitor (sino no header). Tipos:
// - new_chapter: capítulo novo (história favoritada ou autor seguido)
// - new_story: obra nova de autor seguido
// - welcome: boas-vindas no cadastro, com primeiros passos por papel
// - system: aviso genérico do Universo (atualização, manutenção,
//   empurrão) — title/body/link livres, sem história envolvida
// storyTitle/chapterTitle/authorName são retratos do momento do aviso —
// a lista continua legível mesmo se a obra for renomeada ou removida.
// Em welcome/system, title/body guardam o texto e link é o caminho
// interno de destino do clique (ex.: /nova, /home).
const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['new_chapter', 'new_story', 'welcome', 'system'],
    required: true
  },
  // Só os avisos de obra têm história; welcome/system não.
  story: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Story',
    required: function () {
      return this.type === 'new_chapter' || this.type === 'new_story';
    },
    default: null
  },
  storyTitle: { type: String, default: '' },
  // Nulo em 'new_story' (o aviso é da obra, não de um capítulo).
  chapterId: { type: Number, default: null },
  chapterTitle: { type: String, default: '' },
  authorName: { type: String, default: '' },
  // Texto livre de welcome/system (vazio nos avisos de obra).
  title: { type: String, default: '' },
  body: { type: String, default: '' },
  link: { type: String, default: '' },
  readAt: { type: Date, default: null }
}, {
  timestamps: true
});

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });

module.exports = mongoose.models.Notification
  || mongoose.model('Notification', notificationSchema);
