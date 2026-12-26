const express = require('express');
const Story = require('../models/Story');
const User = require('../models/User');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const { validateStoryPayload } = require('../validation/storyPayload');
const gamification = require('../gamification');
const { resolveOriginForCreate, resolveOriginForUpdate, originFilter } = require('../validation/storyOrigin');
const { isModerator } = require('../utils/moderation');
const { notifyNewChapters, notifyNewStory } = require('../utils/notifications');
const { rateLimit } = require('../utils/rateLimit');
const router = express.Router();

const BOT_UA = /bot|crawler|spider|slurp|facebookexternalhit|whatsapp|telegram|discord|slack|twitter|linkedin|pinterest|reddit/i;
const chapterDue = (chapter, now = Date.now()) =>
  !chapter?.publishAt || new Date(chapter.publishAt).getTime() <= now;
// Cliente nunca define o contador de leituras; agendamento vazio vira null.
const sanitizeChapters = (chapters, previous = []) => (chapters || []).map((chapter) => ({
  ...chapter,
  reads: previous.find((item) => item.id === chapter.id)?.reads || 0,
  publishAt: chapter.publishAt ? new Date(chapter.publishAt) : null,
}));

// Obter todas as histórias (com paginação e filtros)
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      genre,
      tag,
      author,
      sort = 'popularity',
      search,
      origin
    } = req.query;

    // Ocultada pela moderação não aparece em listagem pública nenhuma.
    const query = { status: 'published', hidden: { $ne: true } };

    // Separação humano × IA (?origin=human|ai); sem o parâmetro, tudo junto.
    const byOrigin = originFilter(origin);
    if (byOrigin.error) return res.status(byOrigin.status).json({ message: byOrigin.error });
    Object.assign(query, byOrigin);

    // Filtros
    if (genre) query.genres = genre;
    if (tag) query.tags = tag;
    if (author) query.author = author;
    if (search) {
      query.$text = { $search: search };
    }

    // Ordenação
    const sortOptions = {
      popularity: { popularity: -1 },
      rating: { 'ratings.average': -1 },
      recent: { createdAt: -1 },
      title: { title: 1 }
    };

    // Teto de pagina: sem isso, ?limit=100000 despeja o catalogo inteiro.
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 50);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);
    const stories = await Story.find(query)
      .populate('author', 'username profile.avatar')
      .sort(sortOptions[sort] || sortOptions.popularity)
      .limit(safeLimit)
      .skip((safePage - 1) * safeLimit)
      .select('title description image author genres tags ratings popularity chapters origin ageRating hidden createdAt updatedAt');

    const total = await Story.countDocuments(query);

    res.json({
      stories: stories.map(story => story.getPreview()),
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        pages: Math.ceil(total / safeLimit)
      }
    });
  } catch (error) {
    console.error('Erro ao buscar histórias:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Obter história por ID
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id)
      .populate('author', 'username profile')
      .populate('comments.user', 'username profile.avatar');

    const isOwner = req.user && story && story.author._id.toString() === req.user._id.toString();
    const canSeeHidden = isOwner || isModerator(req.user);
    if (!story || ((story.status !== 'published' || story.hidden) && !canSeeHidden)) {
      return res.status(404).json({ message: 'História não encontrada' });
    }

    // Incrementar visualizações só em obra publicada e se não for o autor
    if (story.status === 'published' && !isOwner) {
      // $inc atomico sem tocar updatedAt: save() fazia a obra parecer
      // atualizada so por ser lida e perdia views simultaneas.
      await Story.updateOne({ _id: story._id }, { $inc: { views: 1 } }, { timestamps: false });
      story.views += 1;
    }

    // Obra antiga sem o campo é humana; normaliza só na resposta.
    const payload = story.toObject();
    delete payload.notifiedChapterIds;
    delete payload.workAnnounced;
    if (payload.origin !== 'ai') payload.origin = 'human';
    if (!['12', '14', '16', '18'].includes(payload.ageRating)) payload.ageRating = 'Livre';
    // Capítulo agendado (futuro) só aparece para autor/moderação.
    if (!canSeeHidden) {
      payload.chapters = (payload.chapters || []).filter((chapter) => chapterDue(chapter));
    }
    // Comentário ocultado pela moderação só aparece para a moderação.
    if (!isModerator(req.user)) {
      payload.comments = (payload.comments || []).filter((comment) => !comment.hidden);
    }
    res.json(payload);
  } catch (error) {
    console.error('Erro ao buscar história:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

router.get('/:id/chapters/:chapterId', optionalAuth, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id).select('author status hidden chapters');
    const isOwner = req.user && story && story.author.toString() === req.user._id.toString();
    if (!story || ((story.status !== 'published' || story.hidden) && !isOwner && !isModerator(req.user))) {
      return res.status(404).json({ message: 'História não encontrada' });
    }

    const chapter = story.chapters.find((item) => item.id === Number(req.params.chapterId));
    if (!chapter || (!chapterDue(chapter) && !isOwner && !isModerator(req.user))) {
      return res.status(404).json({ message: 'Capítulo não encontrado' });
    }
    // Leitura do capítulo pro dashboard do autor: público, sem contar
    // o próprio autor nem bots de compartilhamento/busca.
    if (story.status === 'published' && !isOwner && !BOT_UA.test(req.headers['user-agent'] || '')) {
      await Story.updateOne(
        { _id: story._id, 'chapters.id': chapter.id },
        { $inc: { 'chapters.$.reads': 1 } },
        { timestamps: false },
      );
      chapter.reads = (chapter.reads || 0) + 1;
    }
    return res.json(chapter);
  } catch (error) {
    return res.status(400).json({ message: 'Identificador de história inválido' });
  }
});

router.post('/:id/chapters/:chapterId/read', auth, async (req, res) => {
  try {
  // A obra/capítulo precisa existir e estar publicada: sem isso, ids
  // inventados viravam moedas/XP infinitos.
  const story = await Story.findById(req.params.id).select('author status hidden chapters').catch(() => null);
  const chapterExists = story?.chapters.some((chapter) => chapter.id === Number(req.params.chapterId) && (chapterDue(chapter) || story.author.toString() === req.user._id.toString()));
  if (!story || !chapterExists || ((story.status !== 'published' || story.hidden) && story.author.toString() !== req.user._id.toString())) {
    return res.status(404).json({ message: 'Capítulo não encontrado' });
  }
  const key = `${req.params.id}:${req.params.chapterId}`;
  gamification.ensure(req.user);
  const economy = req.user.economy;
  const newBadges = [];
  let result = { awarded: false, xpGained: 0, coinsGained: 0 };
  // Ler a própria obra não rende recompensa (anti-farm); reler capítulo já
  // lido também não — readChapters cobre leituras anteriores à gamificação.
  const isOwnStory = story.author.toString() === req.user._id.toString();
  if (!isOwnStory && !economy.readChapters.includes(key)) {
    const reward = gamification.catalog.rewards.readChapter;
    result = gamification.award(req.user, {
      key: `read:${key}`, xp: reward.xp, coins: reward.coins,
    }, newBadges);
    if (result.awarded) {
      economy.readChapters.push(key);
      req.user.stats.storiesRead += 1;
      if (economy.readChapters.length >= 10) gamification.grantBadge(req.user, 'leitor-assiduo', newBadges);
    }
  }
  const existingRead = economy.recentReads?.filter((item) => item.storyId !== String(req.params.id)) || [];
  economy.recentReads = [{ storyId: String(req.params.id), chapterId: String(req.params.chapterId), readAt: new Date() }, ...existingRead].slice(0, 6);
  req.user.economy = economy;
  await req.user.save();
  return res.json({
    coins: economy.coins,
    awarded: result.awarded,
    xpGained: result.xpGained,
    coinsGained: result.coinsGained,
    newBadges,
    gamification: gamification.publicGamification(req.user),
  });
  } catch (error) {
    console.error('Erro ao registrar leitura:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Criar nova história (apenas autores)
router.post('/', auth, requireRole(['author', 'admin']), async (req, res) => {
  try {
    const { title, description, chapters = [], genres = [], tags = [], image, status = 'draft', ageRating = 'Livre' } = req.body;
    const validationError = validateStoryPayload(req.body);
    if (validationError) return res.status(400).json({ message: validationError });
    // Origem: omitida = humana; 'ai' é autodeclaração do autor
    // (regras completas em validation/storyOrigin.js).
    const { origin, error: originError, status: originStatus } = resolveOriginForCreate(req.body.origin);
    if (originError) return res.status(originStatus).json({ message: originError });

    const story = new Story({
      title: title.trim(),
      description: (description || '').trim(),
      chapters: sanitizeChapters(chapters),
      genres,
      tags,
      image,
      status: status === 'published' ? 'published' : 'draft',
      origin,
      ageRating,
      notifiedChapterIds: status === 'published' ? chapters.filter((chapter) => chapterDue(chapter)).map((chapter) => chapter.id) : [],
      workAnnounced: status === 'published',
      author: req.user._id
    });

    await story.save();

    // Atualizar estatísticas do autor + recompensas de publicação
    req.user.stats.storiesCreated += 1;
    const gains = gamification.awardPublication(req.user, story);
    await req.user.save();

    // Obra que já nasce publicada é anunciada aos seguidores do autor.
    // Falha no aviso não derruba a publicação.
    if (story.status === 'published') {
      try {
        await notifyNewStory(story);
      } catch (notifyError) {
        console.error('Falha ao avisar obra nova:', notifyError);
      }
    }

    res.status(201).json({ ...story.toObject(), gamification: gains });
  } catch (error) {
    console.error('Erro ao criar história:', error);
    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors).map((item) => item.message).join(', ');
      return res.status(400).json({ message });
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Atualizar história (apenas autor ou admin)
router.put('/:id', auth, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);

    if (!story) {
      return res.status(404).json({ message: 'História não encontrada' });
    }

    // Verificar permissões
    if (story.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Permissão insuficiente' });
    }

    // Allowlist: nunca aceitar author/views/likes/favorites/ratings do cliente.
    const allowed = ['title', 'description', 'chapters', 'genres', 'tags', 'image', 'status', 'ageRating'];
    const updates = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (updates.status !== undefined && !['draft', 'published', 'archived'].includes(updates.status)) {
      return res.status(400).json({ message: 'Status inválido' });
    }
    // Origem fora da allowlist genérica: humano -> IA é livre para o
    // dono, IA -> humano só admin (catraca em validation/storyOrigin.js).
    if (req.body.origin !== undefined) {
      const resolved = resolveOriginForUpdate(story.origin, req.body.origin, req.user.role);
      if (resolved.error) return res.status(resolved.status).json({ message: resolved.error });
      updates.origin = resolved.origin;
    }
    if (typeof updates.image === 'string' && !updates.image.trim()) delete updates.image;
    if (updates.chapters !== undefined) {
      updates.chapters = sanitizeChapters(updates.chapters, story.chapters || []);
    }
    const merged = { ...story.toObject(), ...updates };
    const validationError = validateStoryPayload(merged);
    if (validationError) return res.status(400).json({ message: validationError });
    const prevStatus = story.status;
    const prevChapterIds = (story.chapters || []).map((chapter) => chapter.id);
    Object.assign(story, updates);
    // Capítulo novo = capítulo ainda não anunciado numa obra publicada.
    // Obra antiga publicada sem notifiedChapterIds: os capítulos que já
    // existiam contam como anunciados (nada de avisar o catálogo inteiro
    // na primeira edição). Capítulo adicionado em rascunho é anunciado
    // quando a obra sai do rascunho; republicar sem capítulo novo, não.
    let newChapters = [];
    // Estreia da obra (rascunho/arquivada -> publicada pela primeira
    // vez): seguidor recebe aviso de obra nova. Obra antiga já
    // publicada sem workAnnounced é marcada sem disparar aviso.
    const isNewWork = story.status === 'published'
      && prevStatus !== 'published' && !story.workAnnounced;
    if (story.status === 'published') {
      story.workAnnounced = true;
      const announced = story.notifiedChapterIds?.length
        ? story.notifiedChapterIds
        : (prevStatus === 'published' ? prevChapterIds : []);
      newChapters = story.chapters.filter((chapter) => chapterDue(chapter) && !announced.includes(chapter.id));
      story.notifiedChapterIds = [...new Set([
        ...announced,
        ...newChapters.map((chapter) => chapter.id)
      ])];
    }
    await story.save();

    // Publicar (ou adicionar capítulo a obra já publicada) recompensa o
    // autor da obra — não quem editou, se for admin. Chaves idempotentes
    // impedem pagamento repetido em edições/republicações.
    let gains = { xpGained: 0, coinsGained: 0, newBadges: [] };
    if (story.status === 'published') {
      const author = story.author.toString() === req.user._id.toString()
        ? req.user
        : await User.findById(story.author);
      if (author) {
        gains = gamification.awardPublication(author, story);
        await author.save();
      }
    }

    // Aviso para quem favoritou e quem segue o autor (in-app; e-mail
    // só com Resend configurado). Falha no aviso não derruba a
    // publicação.
    try {
      if (newChapters.length) {
        await notifyNewChapters(story, newChapters, { newWork: isNewWork });
      } else if (isNewWork) {
        await notifyNewStory(story);
      }
    } catch (notifyError) {
      console.error('Falha ao avisar publicação:', notifyError);
    }

    res.json({ ...story.toObject(), gamification: gains });
  } catch (error) {
    console.error('Erro ao atualizar história:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Deletar história (apenas autor ou admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);

    if (!story) {
      return res.status(404).json({ message: 'História não encontrada' });
    }

    // Verificar permissões
    if (story.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Permissão insuficiente' });
    }

    const authorId = story.author;
    await story.deleteOne();

    // Atualizar estatísticas do autor da obra (não de quem excluiu)
    const author = await User.findById(authorId);
    if (author) {
      author.stats.storiesCreated = Math.max(0, (author.stats.storiesCreated || 0) - 1);
      await author.save();
    }

    res.json({ message: 'História deletada com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar história:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Adicionar comentário
// chapterId (opcional): id numérico do capítulo comentado; sem ele, o
// comentário é da obra como um todo. paragraphIndex -1 = comentário do
// capítulo; >= 0 = comentário de um parágrafo específico.
router.post('/:id/comments', auth, async (req, res) => {
  try {
    const { text, chapterId, paragraphIndex = -1, rating } = req.body;

    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Escreva um comentário antes de enviar.' });
    }
    if (text.trim().length > 2000) {
      return res.status(400).json({ message: 'O comentário pode ter no máximo 2000 caracteres.' });
    }
    // Teto contra spam de comentários: 30 em 10 minutos por conta.
    if (!(await rateLimit(`comment:${req.user._id}`, 30, 10 * 60 * 1000))) {
      return res.status(429).json({ message: 'Muitos comentários em pouco tempo. Aguarde um pouco e tente de novo.' });
    }

    const parsedParagraphIndex = Number(paragraphIndex);
    if (!Number.isInteger(parsedParagraphIndex) || parsedParagraphIndex < -1) {
      return res.status(400).json({ message: 'Parágrafo inválido.' });
    }

    let parsedRating;
    if (rating !== undefined && rating !== null && rating !== '') {
      parsedRating = Number(rating);
      if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
        return res.status(400).json({ message: 'A avaliação deve ser de 1 a 5 estrelas.' });
      }
    }

    let parsedChapterId = null;
    if (chapterId !== undefined && chapterId !== null && chapterId !== '') {
      parsedChapterId = Number(chapterId);
      if (!Number.isInteger(parsedChapterId)) {
        return res.status(400).json({ message: 'Capítulo inválido.' });
      }
    }

    const story = await Story.findById(req.params.id);

    if (!story || ((story.status !== 'published' || story.hidden) && story.author.toString() !== req.user._id.toString() && !isModerator(req.user))) {
      return res.status(404).json({ message: 'História não encontrada' });
    }

    if (parsedChapterId !== null && !story.chapters.some((chapter) => chapter.id === parsedChapterId && (chapterDue(chapter) || story.author.toString() === req.user._id.toString()))) {
      return res.status(404).json({ message: 'Capítulo não encontrado' });
    }

    const comment = {
      user: req.user._id,
      text: text.trim(),
      chapterId: parsedChapterId,
      paragraphIndex: parsedParagraphIndex,
      rating: parsedRating
    };

    story.comments.push(comment);

    // Avaliação de comentário de capítulo/obra entra na média da história
    if (parsedParagraphIndex === -1 && parsedRating) {
      story.updateAverageRating();
    }

    await story.save();

    // Gamificação: comentar rende XP uma vez por capítulo (ou pela obra);
    // o autor recebe moedas uma vez por comentarista/obra (+ extra se
    // houver avaliação), com teto diário. Comentar na própria obra não
    // rende nada para nenhum dos lados (anti-farm).
    const gains = { xpGained: 0, authorCoinsGained: 0, newBadges: [] };
    const isOwnStory = story.author.toString() === req.user._id.toString();
    if (!isOwnStory) {
      const commentReward = gamification.catalog.rewards.comment;
      const commentAward = gamification.award(req.user, {
        key: `comment:${story._id}:${parsedChapterId ?? 'obra'}`,
        xp: commentReward.xp,
        coins: commentReward.coins,
      }, gains.newBadges);
      gains.xpGained = commentAward.xpGained;
      gamification.grantBadge(req.user, 'primeiro-comentario', gains.newBadges);
      await req.user.save();

      const author = await User.findById(story.author);
      if (author) {
        const receiveComment = gamification.catalog.rewards.receiveComment;
        const authorBadges = [];
        gains.authorCoinsGained += gamification.award(author, {
          key: `receive-comment:${story._id}:${req.user._id}`,
          coins: receiveComment.coins,
          source: 'receiveEngagement',
          dailyCoinCap: receiveComment.dailyCoinCap,
        }, authorBadges).coinsGained;
        if (parsedParagraphIndex === -1 && parsedRating) {
          const receiveRating = gamification.catalog.rewards.receiveRating;
          gains.authorCoinsGained += gamification.award(author, {
            key: `receive-rating:${story._id}:${req.user._id}`,
            coins: receiveRating.coins,
            source: 'receiveEngagement',
            dailyCoinCap: receiveRating.dailyCoinCap,
          }, authorBadges).coinsGained;
        }
        await author.save();
      }
    }

    // Popular comentário para resposta
    await story.populate('comments.user', 'username profile.avatar');

    const newComment = story.comments[story.comments.length - 1];

    res.status(201).json({ ...newComment.toObject(), gamification: gains });
  } catch (error) {
    console.error('Erro ao adicionar comentário:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Apagar comentário (apenas o dono do comentário ou admin)
router.delete('/:id/comments/:commentId', auth, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);

    if (!story) {
      return res.status(404).json({ message: 'História não encontrada' });
    }

    const comment = story.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comentário não encontrado' });
    }

    if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Você só pode apagar os seus próprios comentários.' });
    }

    comment.deleteOne();
    story.updateAverageRating();
    await story.save();

    res.json({ message: 'Comentário apagado com sucesso', ratings: story.ratings });
  } catch (error) {
    console.error('Erro ao apagar comentário:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Curtir/descurtir história
router.post('/:id/like', auth, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);

    if (!story || (story.hidden && story.author.toString() !== req.user._id.toString() && !isModerator(req.user))) {
      return res.status(404).json({ message: 'História não encontrada' });
    }

    const userId = req.user._id;
    const isLiked = story.likes.includes(userId);

    if (isLiked) {
      story.likes.pull(userId);
      story.popularity -= 1;
    } else {
      story.likes.push(userId);
      story.popularity += 1;
    }

    await story.save();

    res.json({
      liked: !isLiked,
      likesCount: story.likes.length
    });
  } catch (error) {
    console.error('Erro ao curtir história:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Adicionar aos favoritos
router.post('/:id/favorite', auth, async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);

    if (!story || (story.hidden && story.author.toString() !== req.user._id.toString() && !isModerator(req.user))) {
      return res.status(404).json({ message: 'História não encontrada' });
    }

    const userId = req.user._id;
    const isFavorited = story.favorites.includes(userId);

    if (isFavorited) {
      story.favorites.pull(userId);
    } else {
      story.favorites.push(userId);
    }

    await story.save();

    res.json({
      favorited: !isFavorited,
      favoritesCount: story.favorites.length
    });
  } catch (error) {
    console.error('Erro ao favoritar história:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

module.exports = router;
