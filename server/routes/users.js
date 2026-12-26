const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Story = require('../models/Story');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const gamification = require('../gamification');
const { isModerator } = require('../utils/moderation');
const { buildAuthorExport, buildBackup, renderAuthorMarkdown } = require('../utils/exportData');

const catalog = {
  'theme:nebula': { cost: 35, name: 'Observatório celeste' },
  'frame:gold': { cost: 60 },
  'showcase:featured': { cost: 90 },
  'banner:biblioteca-noturna': { cost: 75, name: 'Biblioteca noturna' },
  'frame:bambu-ameixeira': { cost: 80, name: 'Bambu e ameixeira' },
  'banner:pavilhao-nuvens': { cost: 90, name: 'Pavilhão nas nuvens' },
  // Coleção Papel e Tinta (2026-12-26)
  'theme:papel-tinta': { cost: 45, name: 'Papel e tinta' },
  'frame:carvao': { cost: 50, name: 'Moldura de carvão' },
  'frame:pinheiro-lua': { cost: 80, name: 'Pinheiro e lua' },
  'banner:vale-nevoa': { cost: 85, name: 'Vale da névoa' },
  'banner:rio-lanternas': { cost: 95, name: 'Rio das lanternas' },
  'banner:espadachim-lua': { cost: 120, name: 'Espadachim sob a lua' },
  // Coleção Tinta Viva (Higgsfield, 2026-12-26)
  'banner:ponte-bambuzal': { cost: 110, name: 'Ponte do bambuzal' },
  'banner:pavilhao-amanhecer': { cost: 115, name: 'Pavilhão do amanhecer' },
  'banner:chuva-rua-antiga': { cost: 110, name: 'Chuva na rua antiga' },
  'banner:dragao-tempestade': { cost: 160, name: 'Dragão da tempestade' },
  'banner:templo-cerejeiras': { cost: 105, name: 'Templo das cerejeiras' },
  'banner:lobo-lua': { cost: 140, name: 'Lobo sob a lua' },
  'banner:ruinas-submersas': { cost: 130, name: 'Ruínas submersas' },
  'banner:caravana-deserto': { cost: 105, name: 'Caravana do deserto' },
  'seal:enso': { cost: 65, name: 'Selo enso' },
  'banner:ilhas-flutuantes': { cost: 135, name: 'Ilhas flutuantes' },
  'banner:forja-ferreiro': { cost: 115, name: 'Forja do ferreiro' },
  'banner:biblioteca-lanternas': { cost: 120, name: 'Biblioteca das lanternas' },
  'banner:fenix-bordos': { cost: 150, name: 'Fênix dos bordos' },
  'banner:vila-pescadores': { cost: 100, name: 'Vila de pescadores' },
  'banner:observatorio-via-lactea': { cost: 125, name: 'Observatório da Via Láctea' },
  'banner:duelo-lago-gelado': { cost: 145, name: 'Duelo no lago congelado' },
  'seal:vermelhao': { cost: 40, name: 'Selo vermelhão' },
  'seal:tinta': { cost: 55, name: 'Selo de tinta' },
  'showcase:arquivo': { cost: 70, name: 'Arquivo do cronista' },
  // Coleção animada leve (variantes vivas, 2026-12-26)
  'banner:espadachim-lua-vivo': { cost: 170, name: 'Espadachim sob a lua — vivo' },
  'banner:dragao-tempestade-vivo': { cost: 220, name: 'Dragão da tempestade — vivo' },
  'banner:fenix-bordos-vivo': { cost: 205, name: 'Fênix dos bordos — viva' },
  'banner:templo-cerejeiras-vivo': { cost: 155, name: 'Templo das cerejeiras — vivo' },
  'banner:rio-lanternas-vivo': { cost: 145, name: 'Rio das lanternas — vivo' },
  'banner:lobo-lua-vivo': { cost: 190, name: 'Lobo sob a lua — vivo' },
  'banner:observatorio-via-lactea-vivo': { cost: 175, name: 'Observatório da Via Láctea — vivo' },
  'banner:chuva-rua-antiga-vivo': { cost: 160, name: 'Chuva na rua antiga — viva' },
  'seal:enso-vivo': { cost: 110, name: 'Selo enso — vivo' },
  'seal:vermelhao-vivo': { cost: 85, name: 'Selo vermelhão — vivo' },
  'frame:pinheiro-lua-vivo': { cost: 130, name: 'Pinheiro e lua — viva' },
  'frame:carvao-vivo': { cost: 95, name: 'Moldura de carvão — viva' },
};

const router = express.Router();

// Obter perfil do usuário atual
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('profile.followers', 'username profile.avatar')
      .populate('profile.following', 'username profile.avatar');

    res.json(user.getPublicProfile());
  } catch (error) {
    console.error('Erro ao buscar perfil:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Histórias favoritas do usuário logado (favorito vive em Story.favorites;
// alternar continua em POST /stories/:id/favorite)
router.get('/me/favorites', auth, async (req, res) => {
  try {
    const stories = await Story.find({ favorites: req.user._id, status: 'published', hidden: { $ne: true } })
      .populate('author', 'username profile.avatar')
      .sort({ createdAt: -1 })
      .select('title description image author genres tags ratings popularity chapters origin ageRating hidden createdAt updatedAt');

    res.json({ stories: stories.map(story => story.getPreview()) });
  } catch (error) {
    console.error('Erro ao buscar favoritos:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// "Continuar lendo": economy.recentReads (até 6, gravado na leitura do
// capítulo) enriquecido com título/capa; histórias removidas ou
// despublicadas saem da lista sem quebrar a ordem de leitura.
router.get('/me/recent-reads', auth, async (req, res) => {
  try {
    // Um capítulo por história (o mais recente): dados antigos podem ter
    // vários capítulos da mesma obra na lista.
    const seenStories = new Set();
    const recentReads = (req.user.economy?.recentReads || [])
      .filter(item => mongoose.Types.ObjectId.isValid(item.storyId))
      .filter(item => {
        if (seenStories.has(String(item.storyId))) return false;
        seenStories.add(String(item.storyId));
        return true;
      })
      .slice(0, 6);
    if (!recentReads.length) return res.json({ recentReads: [] });

    const stories = await Story.find({
      _id: { $in: recentReads.map(item => item.storyId) },
      status: 'published',
      hidden: { $ne: true }
    }).select('title image chapters');

    const byId = new Map(stories.map(story => [String(story._id), story]));
    const enriched = recentReads.flatMap(item => {
      const story = byId.get(String(item.storyId));
      if (!story) return [];
      const chapterIndex = story.chapters.findIndex(c => String(c.id) === String(item.chapterId));
      const chapter = chapterIndex >= 0 ? story.chapters[chapterIndex] : undefined;
      return [{
        storyId: String(item.storyId),
        chapterId: String(item.chapterId),
        readAt: item.readAt,
        title: story.title,
        image: story.image || '',
        chapterTitle: chapter?.title || '',
        // Posição na obra ("capítulo 3 de 8"); sem % de scroll — o
        // registro de leitura guarda capítulo, não rolagem.
        chapterNumber: chapterIndex >= 0 ? chapterIndex + 1 : null,
        chapterCount: story.chapters.length
      }];
    });

    res.json({ recentReads: enriched });
  } catch (error) {
    console.error('Erro ao buscar leituras recentes:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Exportação do autor: download das próprias histórias (todos os status,
// capítulos completos) em JSON ou Markdown. Só dados do próprio usuário —
// comentários/curtidas/favoritos de terceiros ficam fora (exportData.js).
router.get('/me/export', auth, async (req, res) => {
  const format = String(req.query.format || 'json').toLowerCase();
  if (format !== 'json' && format !== 'md') {
    return res.status(400).json({ message: 'Formato inválido: use format=json ou format=md' });
  }
  try {
    const stories = await Story.find({ author: req.user._id }).sort({ createdAt: 1 });
    const exportData = buildAuthorExport({ user: req.user, stories });
    const stamp = exportData.meta.generatedAt.slice(0, 10);
    const safeName = String(req.user.username).replace(/[^a-zA-Z0-9_-]/g, '') || 'autor';
    res.set('Cache-Control', 'no-store');
    res.set(
      'Content-Disposition',
      `attachment; filename="universo-historias-${safeName}-${stamp}.${format}"`,
    );
    if (format === 'md') {
      res.type('text/markdown; charset=utf-8');
      return res.send(renderAuthorMarkdown(exportData));
    }
    return res.json(exportData);
  } catch (error) {
    console.error('Erro ao exportar histórias:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Backup completo (usuários + histórias) para o operador, consumido por
// scripts/backup.mjs. Mesmo critério de acesso do GET /api/stats: admin
// ou a conta editorial do projeto. Nunca inclui senhas/hashes nem tokens
// de recuperação (exportData.js); ver docs/BACKUP.md.
router.get('/admin/backup', auth, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.username !== 'universo_editorial') {
    return res.status(403).json({ message: 'Permissão insuficiente' });
  }
  try {
    const [users, stories] = await Promise.all([
      User.find({}).select('-password -resetPasswordTokenHash -resetPasswordExpires'),
      Story.find({}).sort({ createdAt: 1 }),
    ]);
    const backup = buildBackup({ users, stories, source: 'api-admin-backup' });
    const stamp = backup.meta.generatedAt.slice(0, 10);
    res.set('Cache-Control', 'no-store');
    res.set('Content-Disposition', `attachment; filename="universo-backup-${stamp}.json"`);
    return res.json(backup);
  } catch (error) {
    console.error('Erro ao gerar backup:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Catálogo público de badges/recompensas (mesma fonte do front:
// shared/gamification.json). Antes de /:id para não ser capturado como id.
router.get('/gamification/catalog', (_req, res) => {
  res.json(gamification.catalog);
});

// Atualizar perfil
router.put('/profile', auth, async (req, res) => {
  try {
    const allowedFields = ['bio', 'theme', 'avatar', 'background', 'backgroundImage', 'selectedBadges', 'title', 'favoriteQuote', 'showcases', 'pixKey'];
    const updates = {};

    // Chave Pix de apoio: opcional, vazia limpa. Validação leve — string
    // sem espaços, até 120 caracteres (e-mail, telefone, CPF/CNPJ ou
    // chave aleatória cabem). Não conferimos se a chave existe no banco.
    if (req.body.profile?.pixKey !== undefined) {
      const pixKey = req.body.profile.pixKey;
      if (typeof pixKey !== 'string' || pixKey.trim().length > 120 || /\s/.test(pixKey.trim())) {
        return res.status(400).json({
          message: 'Chave Pix inválida: use uma chave sem espaços, com até 120 caracteres (ou deixe vazio para remover).',
        });
      }
      req.body.profile.pixKey = pixKey.trim();
    }

    // Badges exibidos: só os já conquistados, sem repetição, até o limite.
    if (req.body.profile?.selectedBadges !== undefined) {
      const selected = req.body.profile.selectedBadges;
      const earned = req.user.profile.badges || [];
      const max = gamification.catalog.maxSelectedBadges;
      if (!Array.isArray(selected) || selected.some((id) => typeof id !== 'string')
          || new Set(selected).size !== selected.length || selected.length > max
          || selected.some((id) => !earned.includes(id))) {
        return res.status(400).json({
          message: `Escolha até ${max} conquistas que você já tenha desbloqueado.`,
        });
      }
    }

    Object.entries(req.body.profile || {}).forEach(([key, value]) => {
      if (allowedFields.includes(key)) {
        updates[`profile.${key}`] = value;
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    res.json(user.getPublicProfile());
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

router.post('/profile/customization/equip', auth, async (req, res) => {
  try {
    const { itemId } = req.body;
    if (typeof itemId !== 'string' || !/^(theme|frame|showcase|banner|seal):[a-z-]+$/.test(itemId)) {
      return res.status(400).json({ message: 'Item de personalização inválido' });
    }
    const [category] = itemId.split(':');
    const inventory = req.user.profile.inventory?.length ? req.user.profile.inventory : ['theme:cosmic', 'frame:aurora', 'showcase:library'];
    if (!req.user.profile.inventory?.length) req.user.profile.inventory = inventory;
    if (!inventory.includes(itemId)) return res.status(403).json({ message: 'Este item não pertence ao seu inventário' });
    req.user.profile.equipped = { ...(req.user.profile.equipped || {}), [category]: itemId };
    await req.user.save();
    return res.json({ inventory: req.user.profile.inventory, equipped: req.user.profile.equipped });
  } catch (error) {
    return res.status(500).json({ message: 'Não foi possível equipar este item' });
  }
});

router.post('/profile/customization/purchase', auth, async (req, res) => {
  try {
  const item = catalog[req.body.itemId];
  if (!item) return res.status(400).json({ message: 'Item indisponível' });
  const economy = req.user.economy || { coins: 100, readChapters: [] };
  const inventory = req.user.profile.inventory?.length ? req.user.profile.inventory : ['theme:cosmic', 'frame:aurora', 'showcase:library'];
  if (inventory.includes(req.body.itemId)) return res.status(409).json({ message: 'Item já adquirido' });
  if (economy.coins < item.cost) return res.status(400).json({ message: 'Moedas de leitura insuficientes' });
  economy.coins -= item.cost;
  req.user.economy = economy;
  req.user.profile.inventory = [...inventory, req.body.itemId];
  await req.user.save();
  return res.json({ coins: economy.coins, inventory: req.user.profile.inventory });
  } catch (error) {
    console.error('Erro na compra de personalização:', error);
    return res.status(500).json({ message: 'Não foi possível concluir a compra' });
  }
});


// Pavilhão compartilhável por nome: /autor/:username no front.
// Inclui a chave Pix (opt-in público) porque o botão de apoio também
// vive nessa página; e-mail/economia continuam fora.
router.get('/by-username/:username', async (req, res) => {
  try {
    const username = String(req.params.username || '').trim();
    if (!username || username.length > 50) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }
    const user = await User.findOne({
      username: new RegExp(`^${username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    })
      .populate('profile.followers', 'username profile.avatar')
      .populate('profile.following', 'username profile.avatar');
    if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });
    const payload = user.getPublicProfile(false);
    if (user.profile?.pixKey) payload.profile.pixKey = user.profile.pixKey;
    return res.json(payload);
  } catch (error) {
    console.error('Erro ao buscar autor por nome:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Dashboard mínimo do autor: só o dono vê os próprios números.
// Leituras = views da obra + leituras por capítulo (contador novo;
// capítulos antigos começam do zero nesse recorte).
router.get('/me/dashboard', auth, async (req, res) => {
  try {
    const stories = await Story.find({ author: req.user._id })
      .sort({ updatedAt: -1 })
      .populate('comments.user', 'username profile.avatar')
      .select('title image status hidden views favorites likes chapters comments ratings createdAt updatedAt');
    const now = Date.now();
    const perStory = stories.map((story) => {
      const chapters = (story.chapters || []).map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        reads: chapter.reads || 0,
        publishAt: chapter.publishAt || null,
        scheduled: Boolean(chapter.publishAt && new Date(chapter.publishAt).getTime() > now),
      }));
      return {
        _id: story._id,
        title: story.title,
        image: story.image,
        status: story.status,
        hidden: Boolean(story.hidden),
        views: story.views || 0,
        chapterReads: chapters.reduce((sum, chapter) => sum + chapter.reads, 0),
        favorites: (story.favorites || []).length,
        likes: (story.likes || []).length,
        comments: (story.comments || []).filter((comment) => !comment.hidden).length,
        rating: story.ratings?.average || 0,
        chapters,
        updatedAt: story.updatedAt,
      };
    });
    const topChapters = perStory
      .flatMap((story) => story.chapters.map((chapter) => ({
        storyId: story._id, storyTitle: story.title, ...chapter,
      })))
      .sort((a, b) => b.reads - a.reads)
      .slice(0, 5);
    const recentComments = stories
      .flatMap((story) => (story.comments || [])
        .filter((comment) => !comment.hidden)
        .map((comment) => ({
          _id: comment._id,
          storyId: story._id,
          storyTitle: story.title,
          chapterId: comment.chapterId,
          text: comment.text,
          rating: comment.rating || null,
          date: comment.date,
          user: comment.user && typeof comment.user === 'object'
            ? { _id: comment.user._id, username: comment.user.username }
            : null,
        })))
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8);
    return res.json({
      totals: {
        stories: perStory.length,
        published: perStory.filter((story) => story.status === 'published').length,
        views: perStory.reduce((sum, story) => sum + story.views, 0),
        chapterReads: perStory.reduce((sum, story) => sum + story.chapterReads, 0),
        favorites: perStory.reduce((sum, story) => sum + story.favorites, 0),
        likes: perStory.reduce((sum, story) => sum + story.likes, 0),
        comments: perStory.reduce((sum, story) => sum + story.comments, 0),
        followers: (req.user.profile?.followers || []).length,
      },
      stories: perStory,
      topChapters,
      recentComments,
    });
  } catch (error) {
    console.error('Erro ao montar dashboard do autor:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Obter perfil público de usuário
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('profile.followers', 'username profile.avatar')
      .populate('profile.following', 'username profile.avatar');

    if (!user) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }

    res.json(user.getPublicProfile(false));
  } catch (error) {
    console.error('Erro ao buscar usuário:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Obter histórias do usuário (rascunhos só para o dono/admin)
router.get('/:id/stories', optionalAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status = 'published' } = req.query;
    if (status !== 'published') {
      const isOwner = req.user && String(req.user._id) === String(req.params.id);
      if (!isOwner && req.user?.role !== 'admin') {
        return res.status(403).json({ message: 'Rascunhos são visíveis apenas para o autor' });
      }
    }

    const query = { author: req.params.id };
    if (status !== 'all') {
      query.status = status;
    }
    const isOwner = req.user && String(req.user._id) === String(req.params.id);
    if (!isOwner && !isModerator(req.user)) {
      query.hidden = { $ne: true };
    }

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);
    const stories = await Story.find(query)
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .skip((safePage - 1) * safeLimit)
      .select('title description image genres tags ratings popularity chapters origin ageRating hidden createdAt updatedAt status');

    const total = await Story.countDocuments(query);

    res.json({
      stories: stories.map(story => story.getPreview(isOwner || req.user?.role === 'admin')),
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        pages: Math.ceil(total / safeLimit)
      }
    });
  } catch (error) {
    console.error('Erro ao buscar histórias do usuário:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Seguir usuário
router.post('/:id/follow', auth, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Não é possível seguir a si mesmo' });
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }

    const isFollowing = req.user.profile.following.includes(req.params.id);
    const targetNewBadges = [];

    if (isFollowing) {
      // Deixar de seguir (badge já concedido não é revogado)
      req.user.profile.following.pull(req.params.id);
      targetUser.profile.followers.pull(req.user._id);
    } else {
      // Seguir
      req.user.profile.following.push(req.params.id);
      targetUser.profile.followers.push(req.user._id);
      if (targetUser.profile.followers.length >= 1) {
        gamification.grantBadge(targetUser, 'primeiro-seguidor', targetNewBadges);
      }
    }

    await req.user.save();
    await targetUser.save();

    res.json({
      following: !isFollowing,
      followersCount: targetUser.profile.followers.length,
      targetNewBadges
    });
  } catch (error) {
    console.error('Erro ao seguir usuário:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Obter estatísticas do usuário
router.get('/:id/stats', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }

    // Calcular estatísticas baseadas nas histórias
    const storiesStats = await Story.aggregate([
      { $match: { author: user._id, status: 'published', hidden: { $ne: true } } },
      {
        $group: {
          _id: null,
          totalStories: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: { $size: '$likes' } },
          averageRating: { $avg: '$ratings.average' }
        }
      }
    ]);

    const stats = storiesStats[0] || {
      totalStories: 0,
      totalViews: 0,
      totalLikes: 0,
      averageRating: 0
    };

    res.json({
      ...user.stats,
      ...stats,
      followersCount: user.profile.followers.length,
      followingCount: user.profile.following.length
    });
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Admin: Listar todos os usuários
router.get('/admin/users', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;

    const query = {};
    if (search) {
      query.$or = [
        { username: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    const users = await User.find(query)
      .select('username email role isActive createdAt')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Erro ao listar usuários:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Admin: Atualizar status do usuário
router.put('/admin/users/:id', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { isActive, role } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive, role },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }

    res.json(user.getPublicProfile());
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

module.exports = router;
