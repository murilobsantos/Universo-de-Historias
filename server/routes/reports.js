const express = require('express');
const mongoose = require('mongoose');
const Report = require('../models/Report');
const Story = require('../models/Story');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { isModerator, requireModerator } = require('../utils/moderation');
const { rateLimit } = require('../utils/rateLimit');

const router = express.Router();

const REASONS = ['plagio', 'conteudo-inadequado', 'assedio', 'spam', 'classificacao-incorreta', 'outro'];

// POST /api/reports — usuário logado denuncia história ou comentário.
// Corpo: { targetType: 'story'|'comment', storyId, commentId?, reason, detail? }
router.post('/', auth, async (req, res) => {
  try {
    const { targetType, storyId, commentId, reason } = req.body || {};
    const detail = typeof req.body?.detail === 'string' ? req.body.detail.trim() : '';

    if (!['story', 'comment'].includes(targetType)) {
      return res.status(400).json({ message: 'Tipo de denúncia inválido.' });
    }
    if (!REASONS.includes(reason)) {
      return res.status(400).json({ message: 'Escolha um motivo para a denúncia.' });
    }
    if (detail.length > 1000) {
      return res.status(400).json({ message: 'O detalhe pode ter no máximo 1000 caracteres.' });
    }
    if (!mongoose.isValidObjectId(storyId)) {
      return res.status(400).json({ message: 'História inválida.' });
    }

    // Teto contra spam de denúncias: 20 por hora por conta (barreira
    // no Mongo + contagem das denúncias reais da última hora).
    if (!(await rateLimit(`report:${req.user._id}`, 20, 60 * 60 * 1000))) {
      return res.status(429).json({ message: 'Muitas denúncias em pouco tempo. Aguarde um pouco e tente de novo.' });
    }
    const recent = await Report.countDocuments({
      reporter: req.user._id,
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) }
    });
    if (recent >= 20) {
      return res.status(429).json({ message: 'Muitas denúncias em pouco tempo. Aguarde um pouco e tente de novo.' });
    }

    const story = await Story.findById(storyId);
    if (!story || (story.status !== 'published' && !isModerator(req.user))) {
      return res.status(404).json({ message: 'História não encontrada' });
    }

    let comment = null;
    let targetAuthor = story.author;
    if (targetType === 'comment') {
      if (!mongoose.isValidObjectId(commentId)) {
        return res.status(400).json({ message: 'Comentário inválido.' });
      }
      comment = story.comments.id(commentId);
      if (!comment) return res.status(404).json({ message: 'Comentário não encontrado' });
      targetAuthor = comment.user;
    }

    if (targetAuthor.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Você não pode denunciar o seu próprio conteúdo. Para corrigir ou remover, edite a obra ou apague o comentário.' });
    }

    // Uma denúncia aberta por pessoa e alvo: repetir não acelera a fila.
    const duplicate = await Report.findOne({
      reporter: req.user._id,
      targetType,
      story: story._id,
      commentId: comment ? comment._id : null,
      status: 'open'
    });
    if (duplicate) {
      return res.status(409).json({ message: 'Você já denunciou este conteúdo e a denúncia está na fila de moderação.' });
    }

    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      story: story._id,
      commentId: comment ? comment._id : null,
      targetAuthor,
      reason,
      detail,
      snapshot: {
        storyTitle: story.title,
        commentText: comment ? comment.text.slice(0, 500) : ''
      }
    });

    return res.status(201).json({
      message: 'Denúncia registrada. A moderação vai revisar o conteúdo.',
      report: { _id: report._id, status: report.status }
    });
  } catch (error) {
    console.error('Erro ao registrar denúncia:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// GET /api/reports?status=open|resolved|dismissed|all — fila da moderação.
router.get('/', auth, requireModerator, async (req, res) => {
  try {
    const status = ['open', 'resolved', 'dismissed'].includes(req.query.status) ? req.query.status : null;
    const query = status ? { status } : {};
    const reports = await Report.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('reporter', 'username')
      .populate('targetAuthor', 'username role isActive')
      .populate('story', 'title hidden comments._id comments.hidden')
      .lean();

    // Estado atual do alvo (oculto ou não) para a fila mostrar a ação certa.
    const payload = reports.map((report) => {
      let targetHidden = null;
      let targetExists = Boolean(report.story);
      if (report.story) {
        if (report.targetType === 'story') {
          targetHidden = Boolean(report.story.hidden);
        } else {
          const comment = (report.story.comments || []).find(
            (item) => String(item._id) === String(report.commentId)
          );
          targetExists = Boolean(comment);
          targetHidden = comment ? Boolean(comment.hidden) : null;
        }
      }
      const { story, ...rest } = report;
      return {
        ...rest,
        storyId: story ? story._id : null,
        storyTitle: story ? story.title : report.snapshot?.storyTitle || '',
        targetHidden,
        targetExists
      };
    });

    const openCount = await Report.countDocuments({ status: 'open' });
    return res.json({ reports: payload, openCount });
  } catch (error) {
    console.error('Erro ao listar denúncias:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// PATCH /api/reports/:id — ação da moderação.
// Corpo: { action: 'hide'|'unhide'|'resolve'|'dismiss' }
// hide/unhide mexem no conteúdo e encerram a denúncia; resolve encerra
// como procedente sem ocultar; dismiss descarta como improcedente.
router.patch('/:id', auth, requireModerator, async (req, res) => {
  try {
    const { action } = req.body || {};
    if (!['hide', 'unhide', 'resolve', 'dismiss'].includes(action)) {
      return res.status(400).json({ message: 'Ação inválida.' });
    }
    const report = await Report.findById(req.params.id).catch(() => null);
    if (!report) return res.status(404).json({ message: 'Denúncia não encontrada' });

    if (action === 'hide' || action === 'unhide') {
      const story = await Story.findById(report.story);
      if (!story) return res.status(404).json({ message: 'A história denunciada não existe mais.' });
      if (report.targetType === 'story') {
        story.hidden = action === 'hide';
      } else {
        const comment = story.comments.id(report.commentId);
        if (!comment) return res.status(404).json({ message: 'O comentário denunciado não existe mais.' });
        comment.hidden = action === 'hide';
        story.updateAverageRating();
      }
      await story.save();
    }

    report.status = action === 'dismiss' ? 'dismissed' : 'resolved';
    report.resolution = action === 'hide' ? 'hidden'
      : action === 'unhide' ? 'unhidden'
      : action === 'dismiss' ? 'dismissed' : 'resolved';
    report.resolvedBy = req.user._id;
    report.resolvedAt = new Date();
    await report.save();

    return res.json({ message: 'Denúncia atualizada.', report: { _id: report._id, status: report.status, resolution: report.resolution } });
  } catch (error) {
    console.error('Erro ao moderar denúncia:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// PATCH /api/reports/users/:id/block — bloqueio simples de conta.
// Reusa User.isActive: conta bloqueada não entra nem usa token antigo
// (o middleware auth já recusa isActive=false). Corpo: { blocked: bool }
router.patch('/users/:id/block', auth, requireModerator, async (req, res) => {
  try {
    const blocked = req.body?.blocked === true;
    const target = await User.findById(req.params.id).catch(() => null);
    if (!target) return res.status(404).json({ message: 'Usuário não encontrado' });
    if (target._id.toString() === req.user._id.toString() || isModerator(target)) {
      return res.status(400).json({ message: 'Esta conta não pode ser bloqueada por aqui.' });
    }
    target.isActive = !blocked;
    await target.save();
    return res.json({
      message: blocked ? `Conta de ${target.username} bloqueada.` : `Conta de ${target.username} desbloqueada.`,
      user: { _id: target._id, username: target.username, isActive: target.isActive }
    });
  } catch (error) {
    console.error('Erro ao bloquear usuário:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

module.exports = router;
