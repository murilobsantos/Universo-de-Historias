const express = require('express');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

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
        storyId: String(notification.story),
        storyTitle: notification.storyTitle,
        chapterId: notification.chapterId,
        chapterTitle: notification.chapterTitle,
        authorName: notification.authorName || '',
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

module.exports = router;
