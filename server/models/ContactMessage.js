const mongoose = require('mongoose');

// Mensagem do formulário de contato (/contact). Canal real enquanto
// não há domínio próprio/caixa de e-mail da casa: a mensagem fica
// gravada aqui e a moderação é avisada no sino. Nada é prometido
// além disso — a resposta vai para o e-mail informado pela pessoa.
const contactMessageSchema = new mongoose.Schema({
  name: { type: String, default: '', maxlength: 120 },
  email: { type: String, required: true, maxlength: 254 },
  category: {
    type: String,
    enum: ['duvida', 'problema', 'direitos-privacidade', 'outro'],
    default: 'outro'
  },
  message: { type: String, required: true, maxlength: 4000 },
  // Conta logada que enviou, quando houver (ajuda a responder).
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, enum: ['open', 'done'], default: 'open' }
}, { timestamps: true });

contactMessageSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
