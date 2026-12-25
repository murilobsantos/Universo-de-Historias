const mongoose = require('mongoose');

// Medição própria e anônima (LGPD): sem IP, sem fingerprint, sem
// vínculo com conta/e-mail. O visitorId é um identificador aleatório
// gerado no navegador (localStorage) só para contar visitantes únicos,
// retorno em outro dia e o funil de leitura de forma agregada — ele não
// identifica a pessoa e some ao limpar os dados do navegador.
// UTM/referrer guardam apenas a origem da chegada (ex.: utm_source=reddit).
// Documentos antigos (antes do funil) não têm visitorId/evento: contam nos
// totais de pageviews, mas ficam fora do funil.
const pageViewSchema = new mongoose.Schema({
  path: { type: String, required: true, maxlength: 300, index: true },
  // 'pageview' = visita a uma página; 'signup_completed' = cadastro
  // concluído naquele navegador (sem dizer qual conta foi criada).
  // História aberta / capítulo iniciado são derivados do path:
  // /story/:id e /story/:id/chapter/:chapterId.
  event: {
    type: String,
    enum: ['pageview', 'signup_completed'],
    default: 'pageview',
    index: true,
  },
  visitorId: { type: String, default: '', maxlength: 64, index: true },
  referrerHost: { type: String, default: '', maxlength: 120 },
  utmSource: { type: String, default: '', maxlength: 80 },
  utmMedium: { type: String, default: '', maxlength: 80 },
  utmCampaign: { type: String, default: '', maxlength: 80 },
  device: {
    type: String,
    enum: ['mobile', 'tablet', 'desktop', 'bot', 'unknown'],
    default: 'unknown',
  },
  createdAt: { type: Date, default: Date.now, index: true },
});

module.exports = mongoose.models.PageView
  || mongoose.model('PageView', pageViewSchema);
