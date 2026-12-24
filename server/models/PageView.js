const mongoose = require('mongoose');

// Pageview agregado e anônimo (LGPD): sem IP, sem fingerprint,
// sem identificador de usuário. Só caminho, host de origem,
// tipo de dispositivo e data.
const pageViewSchema = new mongoose.Schema({
  path: { type: String, required: true, maxlength: 300, index: true },
  referrerHost: { type: String, default: '', maxlength: 120 },
  device: {
    type: String,
    enum: ['mobile', 'tablet', 'desktop', 'bot', 'unknown'],
    default: 'unknown',
  },
  createdAt: { type: Date, default: Date.now, index: true },
});

module.exports = mongoose.models.PageView
  || mongoose.model('PageView', pageViewSchema);
