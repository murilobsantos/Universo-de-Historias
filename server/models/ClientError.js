const mongoose = require('mongoose');

// Observabilidade mínima, própria (sem serviço externo): erros do
// navegador e falhas de API reportados pelo front. Sem dados pessoais:
// nada de e-mail, token, IP ou vínculo com conta; path sem query string,
// mensagem/stack truncados e com e-mails mascarados na rota.
// TTL de 30 dias: é diagnóstico, não arquivo permanente.
const clientErrorSchema = new mongoose.Schema({
  kind: {
    type: String,
    enum: ['render', 'window', 'promise', 'api'],
    required: true,
    index: true,
  },
  message: { type: String, default: '', maxlength: 500 },
  stack: { type: String, default: '', maxlength: 2000 },
  path: { type: String, default: '', maxlength: 300 },
  status: { type: Number, default: null },
  device: {
    type: String,
    enum: ['mobile', 'tablet', 'desktop', 'unknown'],
    default: 'unknown',
  },
  createdAt: { type: Date, default: Date.now, expires: 30 * 24 * 60 * 60 },
});

module.exports = mongoose.models.ClientError
  || mongoose.model('ClientError', clientErrorSchema);
