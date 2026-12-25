const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Story = require('../models/Story');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const gamification = require('../gamification');

const catalog = {
  'theme:nebula': { cost: 35, name: 'Observatório celeste' },
  'frame:gold': { cost: 60 },
  'showcase:featured': { cost: 90 },
  'banner:biblioteca-noturna': { cost: 75, name: 'Biblioteca noturna' },
  'frame:bambu-ameixeira': { cost: 80, name: 'Bambu e ameixeira' },
  'banner:pavilhao-nuvens': { cost: 90, name: 'Pavilhão nas nuvens' }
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
    const stories = await Story.find({ favorites: req.user._id, status: 'published' })
      .populate('author', 'username profile.avatar')
      .sort({ createdAt: -1 })
      .select('title description image author genres tags ratings popularity chapters origin createdAt updatedAt');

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
    const recentReads = (req.user.economy?.recentReads || [])
      .filter(item => mongoose.Types.ObjectId.isValid(item.storyId))
      .slice(0, 6);
    if (!recentReads.length) return res.json({ recentReads: [] });

    const stories = await Story.find({
      _id: { $in: recentReads.map(item => item.storyId) },
      status: 'published'
    }).select('title image chapters');

    const byId = new Map(stories.map(story => [String(story._id), story]));
    const enriched = recentReads.flatMap(item => {
      const story = byId.get(String(item.storyId));
      if (!story) return [];
      const chapter = story.chapters.find(c => String(c.id) === String(item.chapterId));
      return [{
        storyId: String(item.storyId),
        chapterId: String(item.chapterId),
        readAt: item.readAt,
        title: story.title,
        image: story.image || '',
        chapterTitle: chapter?.title || ''
      }];
    });

    res.json({ recentReads: enriched });
  } catch (error) {
    console.error('Erro ao buscar leituras recentes:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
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
    const allowedFields = ['bio', 'theme', 'avatar', 'background', 'backgroundImage', 'selectedBadges', 'title', 'favoriteQuote', 'showcases'];
    const updates = {};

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
    if (typeof itemId !== 'string' || !/^(theme|frame|showcase|banner):[a-z-]+$/.test(itemId)) {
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

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);
    const stories = await Story.find(query)
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .skip((safePage - 1) * safeLimit)
      .select('title description image genres tags ratings popularity chapters origin createdAt updatedAt status');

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
      { $match: { author: user._id, status: 'published' } },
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
