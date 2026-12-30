const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Story = require('../models/Story');
const EmailSubscription = require('../models/EmailSubscription');
const ChapterInteraction = require('../models/ChapterInteraction');
const { rateLimit, clientKey } = require('../utils/rateLimit');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VISITOR_RE = /^[A-Za-z0-9_-]{8,80}$/;

// Enquete de fim de capítulo: com pergunta do autor, as opções são de
// posição; sem pergunta, de reação à leitura. Opções derivadas, nunca
// gravadas — o voto guarda só o índice.
function pollFor(chapter) {
  const question = (chapter?.authorQuestion || '').trim();
  if (question) {
    return { question, options: ['Concordo', 'Discordo', 'Ainda não sei'] };
  }
  return {
    question: 'O que você achou do capítulo?',
    options: ['Quero o próximo já', 'Gostei', 'Não me pegou']
  };
}

async function loadPublishedStory(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const story = await Story.findById(id).lean();
  if (!story || story.hidden || (story.status && story.status !== 'published')) return null;
  return story;
}

function visibleChapter(story, chapterId) {
  const now = Date.now();
  return (story.chapters || []).find((chapter) => (
    chapter.id === chapterId
    && (!chapter.publishAt || new Date(chapter.publishAt).getTime() <= now)
  )) || null;
}

async function interactionState(story, chapter, visitorId) {
  const base = { story: story._id, chapterId: chapter.id };
  const [reactions, votes, mine] = await Promise.all([
    ChapterInteraction.countDocuments({ ...base, reacted: true }),
    ChapterInteraction.aggregate([
      { $match: { ...base, pollOption: { $ne: null } } },
      { $group: { _id: '$pollOption', count: { $sum: 1 } } }
    ]),
    visitorId
      ? ChapterInteraction.findOne({ ...base, visitorId }).lean()
      : null
  ]);
  const poll = pollFor(chapter);
  const counts = poll.options.map((_, index) => (
    votes.find((vote) => vote._id === index)?.count || 0
  ));
  return {
    reactions,
    reacted: Boolean(mine?.reacted),
    poll: {
      question: poll.question,
      options: poll.options,
      votes: counts,
      totalVotes: counts.reduce((sum, count) => sum + count, 0),
      myVote: mine?.pollOption ?? null
    }
  };
}

// POST /api/stories/:id/subscribe-email — seguir a história por e-mail
// sem criar conta. Idempotente: assinar de novo não duplica nem revela
// se o e-mail já estava na lista.
router.post('/stories/:id/subscribe-email', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string'
      ? req.body.email.trim().toLowerCase() : '';
    if (!EMAIL_RE.test(email) || email.length > 254) {
      return res.status(400).json({ message: 'Informe um e-mail válido para receber o aviso.' });
    }
    const story = await loadPublishedStory(req.params.id);
    if (!story) return res.status(404).json({ message: 'História não encontrada.' });
    if (!(await rateLimit(clientKey(req, 'subscribe-email', email), 5, 60 * 60 * 1000))) {
      return res.status(429).json({ message: 'Muitas tentativas em pouco tempo. Aguarde um pouco.' });
    }
    await EmailSubscription.findOneAndUpdate(
      { email, story: story._id },
      { $setOnInsert: { email, story: story._id, token: crypto.randomBytes(24).toString('hex') } },
      { upsert: true }
    );
    return res.status(201).json({
      message: `Pronto — quando sair capítulo novo de “${story.title}”, avisamos neste e-mail.`
    });
  } catch (error) {
    console.error('Erro ao assinar aviso por e-mail:', error);
    return res.status(500).json({ message: 'Não foi possível registrar o aviso agora.' });
  }
});

// GET /api/subscriptions/unsubscribe?token=... — descadastro pelo link
// do e-mail, sem login. Responde página simples no papel da casa.
router.get('/subscriptions/unsubscribe', async (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  let removed = false;
  if (/^[a-f0-9]{32,}$/.test(token)) {
    const result = await EmailSubscription.deleteOne({ token }).catch(() => null);
    removed = Boolean(result?.deletedCount);
  }
  const title = removed ? 'Aviso cancelado' : 'Link não reconhecido';
  const body = removed
    ? 'Você não receberá mais avisos de capítulo novo desta história. A leitura continua aberta, sem conta.'
    : 'Este link de descadastro não corresponde a uma assinatura ativa — talvez já tenha sido cancelada.';
  return res.status(removed ? 200 : 404).type('html').send(`<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Universo de Histórias</title></head>
<body style="margin:0;background:#f3efe4;color:#12140f;font-family:Georgia,serif;display:grid;place-items:center;min-height:100vh">
<main style="max-width:32rem;padding:2rem">
<p style="letter-spacing:.2em;font-size:.75rem;color:#6f6d64">UNIVERSO DE HISTÓRIAS</p>
<h1 style="font-size:2rem;margin:.5rem 0">${title}</h1>
<p style="line-height:1.7;color:#3a3c33">${body}</p>
<p><a href="/" style="color:#b02e1e;font-weight:bold">Voltar ao arquivo</a></p>
</main></body></html>`);
});

// GET estado da interação (reação + enquete) do capítulo.
router.get('/stories/:id/chapters/:chapterId/interaction', async (req, res) => {
  try {
    const story = await loadPublishedStory(req.params.id);
    const chapter = story && visibleChapter(story, Number(req.params.chapterId));
    if (!chapter) return res.status(404).json({ message: 'Capítulo não encontrado.' });
    const visitorId = VISITOR_RE.test(req.query.visitorId || '') ? req.query.visitorId : '';
    return res.json(await interactionState(story, chapter, visitorId));
  } catch (error) {
    console.error('Erro ao ler interação do capítulo:', error);
    return res.status(500).json({ message: 'Não foi possível carregar agora.' });
  }
});

async function upsertInteraction(req, res, apply) {
  const visitorId = typeof req.body?.visitorId === 'string' ? req.body.visitorId : '';
  if (!VISITOR_RE.test(visitorId)) {
    return res.status(400).json({ message: 'Visitante não identificado.' });
  }
  const story = await loadPublishedStory(req.params.id);
  const chapter = story && visibleChapter(story, Number(req.params.chapterId));
  if (!chapter) return res.status(404).json({ message: 'Capítulo não encontrado.' });
  if (!(await rateLimit(clientKey(req, 'chapter-interaction', visitorId), 30, 60 * 60 * 1000))) {
    return res.status(429).json({ message: 'Muitas interações em pouco tempo. Aguarde um pouco.' });
  }
  const filter = { story: story._id, chapterId: chapter.id, visitorId };
  const existing = await ChapterInteraction.findOne(filter);
  const doc = existing || new ChapterInteraction(filter);
  apply(doc, chapter);
  doc.updatedAt = new Date();
  await doc.save();
  return res.json(await interactionState(story, chapter, visitorId));
}

// POST reação de 1 toque (selo): tocar de novo desfaz.
router.post('/stories/:id/chapters/:chapterId/reaction', async (req, res) => {
  try {
    return await upsertInteraction(req, res, (doc) => { doc.reacted = !doc.reacted; });
  } catch (error) {
    console.error('Erro na reação do capítulo:', error);
    return res.status(500).json({ message: 'Não foi possível registrar agora.' });
  }
});

// POST voto na enquete: um por visitante, votar de novo troca.
router.post('/stories/:id/chapters/:chapterId/poll', async (req, res) => {
  try {
    const option = Number(req.body?.option);
    if (!Number.isInteger(option) || option < 0 || option > 2) {
      return res.status(400).json({ message: 'Opção inválida.' });
    }
    return await upsertInteraction(req, res, (doc) => { doc.pollOption = option; });
  } catch (error) {
    console.error('Erro no voto da enquete:', error);
    return res.status(500).json({ message: 'Não foi possível registrar o voto agora.' });
  }
});

module.exports = router;
module.exports.pollFor = pollFor;
