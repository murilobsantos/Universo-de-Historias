const express = require('express');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const {
  broadcastSystemNotification,
  createWelcomeNotification,
  usernameFilter
} = require('../utils/notifications');

const router = express.Router();

// Avisos do usuário logado (sino no header): mais recentes primeiro,
// com a contagem de não lidos para o selo. Nunca expõe e-mail de ninguém.
router.get('/', auth, async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      Notification.countDocuments({ user: req.user._id, readAt: null })
    ]);

    res.json({
      unreadCount,
      notifications: notifications.map((notification) => ({
        _id: notification._id,
        type: notification.type,
        storyId: notification.story ? String(notification.story) : null,
        storyTitle: notification.storyTitle || '',
        chapterId: notification.chapterId,
        chapterTitle: notification.chapterTitle,
        authorName: notification.authorName || '',
        title: notification.title || '',
        body: notification.body || '',
        link: notification.link || '',
        readAt: notification.readAt,
        createdAt: notification.createdAt
      }))
    });
  } catch (error) {
    console.error('Erro ao buscar notificações:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Marcar todas como lidas (antes de /:id/read por clareza; as rotas
// não colidem, mas a ordem deixa a intenção óbvia).
router.post('/read-all', auth, async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, readAt: null },
      { $set: { readAt: new Date() } }
    );
    res.json({ unreadCount: 0 });
  } catch (error) {
    console.error('Erro ao marcar notificações como lidas:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Marcar um aviso como lido — só o dono; id de outro usuário é 404.
router.post('/:id/read', auth, async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, readAt: null },
      { $set: { readAt: new Date() } },
      { returnDocument: 'after' }
    ).catch(() => null);
    if (!notification) {
      // Já lido ou inexistente: idempotente para o clique no sino.
      const exists = await Notification.exists({
        _id: req.params.id,
        user: req.user._id
      }).catch(() => null);
      if (!exists) return res.status(404).json({ message: 'Notificação não encontrada' });
    }
    const unreadCount = await Notification.countDocuments({
      user: req.user._id,
      readAt: null
    });
    res.json({ unreadCount });
  } catch (error) {
    console.error('Erro ao marcar notificação como lida:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Aviso do sistema (atualização, manutenção, empurrão) — só admin ou
// a conta editorial, mesmo portão do /api/stats. Destino: um username
// específico, papéis (roles) ou todas as contas ativas. Com
// type:'welcome', cria o aviso de boas-vindas padrão de cada conta
// (idempotente — backfill de quem cadastrou antes do recurso).
router.post('/system', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.username !== 'universo_editorial') {
      return res.status(403).json({ message: 'Permissão insuficiente' });
    }
    const { type = 'system', title, body, link = '', roles, username } = req.body || {};

    if (type === 'welcome') {
      const filter = { isActive: { $ne: false } };
      if (username) filter.username = usernameFilter(username);
      else if (Array.isArray(roles) && roles.length) filter.role = { $in: roles };
      const users = await User.find(filter).select('_id role');
      let created = 0;
      for (const user of users) {
        const result = await createWelcomeNotification(user);
        if (result.created) created += 1;
      }
      return res.json({ notified: created, skipped: users.length - created });
    }

    if (type !== 'system') {
      return res.status(400).json({ message: 'Tipo de aviso inválido.' });
    }
    if (typeof title !== 'string' || !title.trim() || title.length > 120) {
      return res.status(400).json({ message: 'Informe um título de até 120 caracteres.' });
    }
    if (typeof body !== 'string' || !body.trim() || body.length > 600) {
      return res.status(400).json({ message: 'Informe um texto de até 600 caracteres.' });
    }
    if (link && (typeof link !== 'string' || !link.startsWith('/') || link.startsWith('//'))) {
      return res.status(400).json({ message: 'O link precisa ser um caminho interno do site.' });
    }
    if (roles !== undefined
      && (!Array.isArray(roles) || roles.some((role) => !['reader', 'author', 'admin'].includes(role)))) {
      return res.status(400).json({ message: 'Papéis inválidos.' });
    }

    const result = await broadcastSystemNotification({
      title: title.trim(), body: body.trim(), link, roles, username
    });
    return res.json(result);
  } catch (error) {
    console.error('Erro ao enviar aviso do sistema:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

module.exports = router;
