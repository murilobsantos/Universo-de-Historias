const express = require('express');
const ContactMessage = require('../models/ContactMessage');
const User = require('../models/User');
const { optionalAuth, auth } = require('../middleware/auth');
const { requireModerator } = require('../utils/moderation');
const { rateLimit, clientKey } = require('../utils/rateLimit');
const { createSystemNotification } = require('../utils/notifications');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CATEGORIES = ['duvida', 'problema', 'direitos-privacidade', 'outro'];
const CATEGORY_LABELS = {
  duvida: 'Dúvida',
  problema: 'Problema no site',
  'direitos-privacidade': 'Direitos e privacidade',
  outro: 'Outro assunto'
};

// POST /api/contact — formulário público de contato. Grava a mensagem
// e avisa a moderação (admin/conta editorial) no sino. É o canal real
// enquanto não há domínio/caixa de e-mail da casa.
router.post('/', optionalAuth, async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const category = CATEGORIES.includes(req.body?.category) ? req.body.category : 'outro';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: 'Informe um e-mail válido para podermos responder.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ message: 'Conte um pouco mais na mensagem (pelo menos 10 caracteres).' });
    }
    if (message.length > 4000) {
      return res.status(400).json({ message: 'A mensagem pode ter no máximo 4000 caracteres.' });
    }
    if (!(await rateLimit(clientKey(req, 'contact', email), 5, 60 * 60 * 1000))) {
      return res.status(429).json({ message: 'Muitas mensagens em pouco tempo. Aguarde um pouco e tente de novo.' });
    }

    const saved = await ContactMessage.create({
      name,
      email,
      category,
      message,
      user: req.user?._id || null
    });

    // Aviso no sino da moderação: falha aqui não derruba o envio —
    // a mensagem já está gravada e aparece em GET /api/contact.
    try {
      const moderators = await User.find({
        $or: [{ role: 'admin' }, { username: 'universo_editorial' }],
        isActive: { $ne: false }
      }).select('_id').lean();
      await Promise.all(moderators.map((moderator) => createSystemNotification(moderator._id, {
        title: `Nova mensagem de contato — ${CATEGORY_LABELS[category]}`,
        body: `${name || 'Alguém'} (${email}) escreveu pelo formulário de contato: “${message.slice(0, 160)}${message.length > 160 ? '…' : ''}”`,
        link: '/contact'
      })));
    } catch (error) {
      console.error('Erro ao avisar moderação do contato:', error.message);
    }

    return res.status(201).json({
      message: 'Mensagem registrada. Respondemos pelo e-mail que você informou — somos um projeto pequeno, então pode levar alguns dias.',
      contact: { _id: saved._id, status: saved.status }
    });
  } catch (error) {
    console.error('Erro ao registrar contato:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// GET /api/contact?status=open|done|all — caixa de entrada da moderação.
router.get('/', auth, requireModerator, async (req, res) => {
  try {
    const status = ['open', 'done'].includes(req.query.status) ? req.query.status : null;
    const messages = await ContactMessage.find(status ? { status } : {})
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('user', 'username')
      .lean();
    const openCount = await ContactMessage.countDocuments({ status: 'open' });
    return res.json({ messages, openCount });
  } catch (error) {
    console.error('Erro ao listar contato:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// PATCH /api/contact/:id — moderação marca como respondida/encerrada.
router.patch('/:id', auth, requireModerator, async (req, res) => {
  try {
    const status = req.body?.status === 'done' ? 'done' : req.body?.status === 'open' ? 'open' : null;
    if (!status) return res.status(400).json({ message: 'Status inválido.' });
    const saved = await ContactMessage.findByIdAndUpdate(
      req.params.id, { status }, { new: true }
    ).catch(() => null);
    if (!saved) return res.status(404).json({ message: 'Mensagem não encontrada' });
    return res.json({ message: 'Mensagem atualizada.', contact: { _id: saved._id, status: saved.status } });
  } catch (error) {
    console.error('Erro ao atualizar contato:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

module.exports = router;
