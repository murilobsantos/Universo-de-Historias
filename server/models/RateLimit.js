const mongoose = require('mongoose');

// Contagem de tentativas de autenticacao no banco: em serverless cada
// instancia tem sua propria memoria, entao o Map local nao segurava
// forca bruta distribuida entre invocacoes. TTL apaga janelas vencidas.
const rateLimitSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  resetAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

module.exports = mongoose.models.RateLimit || mongoose.model('RateLimit', rateLimitSchema);
