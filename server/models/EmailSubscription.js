const mongoose = require('mongoose');

// Assinatura de aviso de capítulo novo por e-mail, sem conta: o leitor
// deixa o e-mail na história e recebe aviso quando sair capítulo.
// Token aleatório por assinatura é o link de descadastro (sem login).
// A lista nunca sai em resposta de API pública.
const emailSubscriptionSchema = new mongoose.Schema({
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  story: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', required: true, index: true },
  token: { type: String, required: true, unique: true, index: true },
  createdAt: { type: Date, default: Date.now }
});

emailSubscriptionSchema.index({ email: 1, story: 1 }, { unique: true });

module.exports = mongoose.models.EmailSubscription
  || mongoose.model('EmailSubscription', emailSubscriptionSchema);
