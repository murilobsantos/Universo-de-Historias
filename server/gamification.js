// Motor de gamificação: XP persistido, moedas idempotentes e badges.
// Catálogo/valores vivem em shared/gamification.json (fonte única front/back);
// aqui ficam só as regras de concessão. Ver docs/GAMIFICACAO.md.
const catalog = require('../shared/gamification.json');

const BADGE_IDS = new Set(catalog.badges.map((badge) => badge.id));

// Curva: XP total para o nível L = base × (L − 1)²  →  L = floor(sqrt(xp/base)) + 1
function progression(xpValue) {
  const xp = Math.max(0, Math.floor(Number(xpValue) || 0));
  const base = catalog.levelCurve.base;
  const level = Math.floor(Math.sqrt(xp / base)) + 1;
  const currentLevelXp = base * (level - 1) ** 2;
  const nextLevelXp = base * level ** 2;
  return {
    xp,
    level,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel: xp - currentLevelXp,
    xpToNextLevel: nextLevelXp - xp,
    progressPercent: Math.round(((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100),
  };
}

// Garante os subdocumentos em usuários antigos (criados antes da gamificação).
function ensure(user) {
  if (!user.profile) user.profile = {};
  if (!Array.isArray(user.profile.badges)) user.profile.badges = [];
  if (!Array.isArray(user.profile.selectedBadges)) user.profile.selectedBadges = [];
  if (!user.economy) user.economy = { coins: 100, readChapters: [], recentReads: [] };
  if (typeof user.economy.coins !== 'number') user.economy.coins = 100;
  if (!Array.isArray(user.economy.readChapters)) user.economy.readChapters = [];
  if (!user.gamification) user.gamification = {};
  const g = user.gamification;
  if (typeof g.xp !== 'number') g.xp = 0;
  if (typeof g.lifetimeCoinsEarned !== 'number') g.lifetimeCoinsEarned = 0;
  if (!Array.isArray(g.awardedEvents)) g.awardedEvents = [];
  if (!Array.isArray(g.dailyCoinGrants)) g.dailyCoinGrants = [];
  return g;
}

// Concede badge se ainda não tiver. Retorna true só na primeira concessão.
function grantBadge(user, badgeId, newBadges) {
  ensure(user);
  if (!BADGE_IDS.has(badgeId) || user.profile.badges.includes(badgeId)) return false;
  user.profile.badges.push(badgeId);
  // Primeiros badges entram automaticamente na vitrine (até o limite);
  // depois o dono escolhe em "Editar vitrine".
  if (user.profile.selectedBadges.length < catalog.maxSelectedBadges
      && !user.profile.selectedBadges.includes(badgeId)) {
    user.profile.selectedBadges.push(badgeId);
  }
  if (newBadges) newBadges.push(badgeId);
  return true;
}

function checkCoinBadge(user, newBadges) {
  if (ensure(user).lifetimeCoinsEarned >= 100) grantBadge(user, 'cofre-cheio', newBadges);
}

// Teto diário de moedas por fonte (anti-farm). Dia em UTC (YYYY-MM-DD).
// Retorna quanto ainda pode ser concedido hoje para a fonte.
function dailyRemaining(user, source, cap, now = new Date()) {
  if (!cap) return Infinity;
  const day = now.toISOString().slice(0, 10);
  const entry = ensure(user).dailyCoinGrants.find((item) => item.day === day && item.source === source);
  return Math.max(0, cap - (entry ? entry.coins : 0));
}

function recordDaily(user, source, coins, now = new Date()) {
  if (!source || coins <= 0) return;
  const day = now.toISOString().slice(0, 10);
  const grants = ensure(user).dailyCoinGrants;
  const entry = grants.find((item) => item.day === day && item.source === source);
  if (entry) entry.coins += coins;
  else grants.push({ day, source, coins });
  // Mantém só os últimos 14 dias para o documento não crescer sem limite.
  const cutoff = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  user.gamification.dailyCoinGrants = grants.filter((item) => item.day >= cutoff);
}

// Concessão idempotente: a chave do evento só paga uma vez, para sempre.
// Se o teto diário cortar as moedas, o evento é consumido mesmo assim
// (não dá para "guardar" capítulo/comentário para cobrar no dia seguinte);
// o XP, quando houver, é concedido integralmente.
// Não salva o usuário — quem chama decide quando persistir.
function award(user, { key, xp = 0, coins = 0, source = null, dailyCoinCap = null }, newBadges = []) {
  const g = ensure(user);
  const result = { awarded: false, xpGained: 0, coinsGained: 0, capped: false, newBadges };
  if (!key || g.awardedEvents.includes(key)) return result;
  g.awardedEvents.push(key);
  result.awarded = true;
  if (xp > 0) {
    g.xp += xp;
    result.xpGained = xp;
  }
  if (coins > 0) {
    const allowed = Math.min(coins, dailyRemaining(user, source, dailyCoinCap));
    result.capped = allowed < coins;
    if (allowed > 0) {
      user.economy.coins += allowed;
      g.lifetimeCoinsEarned += allowed;
      recordDaily(user, source, allowed);
      result.coinsGained = allowed;
    }
  }
  checkCoinBadge(user, newBadges);
  return result;
}

// Publicação de obra: XP da obra (uma vez por obra) + XP/moedas por capítulo
// (uma vez por capítulo, teto diário de moedas) + badges de estreia.
// Chamar sempre que a obra estiver publicada após salvar: as chaves
// idempotentes fazem edições/republicações não pagarem de novo.
function awardPublication(author, story) {
  const newBadges = [];
  const totals = { xpGained: 0, coinsGained: 0, newBadges };
  if (!author || !story || story.status !== 'published') return totals;
  const storyReward = catalog.rewards.publishStory;
  const chapterReward = catalog.rewards.publishChapter;
  const storyAward = award(author, {
    key: `publish-story:${story._id}`, xp: storyReward.xp, coins: storyReward.coins,
  }, newBadges);
  totals.xpGained += storyAward.xpGained;
  totals.coinsGained += storyAward.coinsGained;
  grantBadge(author, 'primeira-historia', newBadges);
  for (const chapter of story.chapters || []) {
    const chapterAward = award(author, {
      key: `publish-chapter:${story._id}:${chapter.id}`,
      xp: chapterReward.xp,
      coins: chapterReward.coins,
      source: 'publishChapter',
      dailyCoinCap: chapterReward.dailyCoinCap,
    }, newBadges);
    totals.xpGained += chapterAward.xpGained;
    totals.coinsGained += chapterAward.coinsGained;
  }
  if ((story.chapters || []).length > 0) grantBadge(author, 'primeiro-capitulo', newBadges);
  return totals;
}

// Resumo público (vitrine): XP/nível + badges, sem expor o livro de eventos.
function publicGamification(user) {
  const g = ensure(user);
  return {
    ...progression(g.xp),
    badges: [...user.profile.badges],
    selectedBadges: [...user.profile.selectedBadges].slice(0, catalog.maxSelectedBadges),
  };
}

module.exports = { catalog, progression, ensure, grantBadge, award, awardPublication, publicGamification };
