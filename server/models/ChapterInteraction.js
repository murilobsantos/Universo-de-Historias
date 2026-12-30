const mongoose = require('mongoose');

// Interação leve de fim de capítulo para visitante sem conta: reação
// de 1 toque (selo) e voto na enquete do capítulo. Um registro por
// visitante (id anônimo gerado no navegador) por capítulo — reagir de
// novo desfaz, votar de novo troca o voto. Sem nome, sem e-mail.
const chapterInteractionSchema = new mongoose.Schema({
  story: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', required: true, index: true },
  chapterId: { type: Number, required: true },
  visitorId: { type: String, required: true, maxlength: 80 },
  reacted: { type: Boolean, default: false },
  pollOption: { type: Number, default: null, min: 0, max: 2 },
  updatedAt: { type: Date, default: Date.now }
});

chapterInteractionSchema.index(
  { story: 1, chapterId: 1, visitorId: 1 },
  { unique: true }
);

module.exports = mongoose.models.ChapterInteraction
  || mongoose.model('ChapterInteraction', chapterInteractionSchema);
