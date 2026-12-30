const Notification = require('../models/Notification');
const User = require('../models/User');
const EmailSubscription = require('../models/EmailSubscription');
const { emailConfigured, readerEmailConfigured, sendNewChapterEmail } = require('./email');

// Teto de e-mails por publicação: favoritos hoje são poucos; se um dia
// passarem disso, o aviso in-app continua para todos e o e-mail precisa
// de fila própria (não segurar a requisição do autor).
const MAX_CHAPTER_EMAILS = 200;

const uniqueIds = (ids) => [...new Set((ids || []).map(String))];

// Seguidores do autor (profile.followers), sem o próprio autor.
async function followerIdsOf(authorId) {
  const author = await User.findById(authorId)
    .select('username profile.followers')
    .lean();
  if (!author) return { authorName: '', followers: [] };
  return {
    authorName: author.username || '',
    followers: uniqueIds(author.profile?.followers)
      .filter((userId) => userId !== String(authorId))
  };
}

const newStoryNotice = (userId, story, authorName) => ({
  user: userId,
  type: 'new_story',
  story: story._id,
  storyTitle: story.title,
  chapterId: null,
  chapterTitle: '',
  authorName
});

const newChapterNotices = (userId, story, newChapters, authorName) =>
  newChapters.map((chapter) => ({
    user: userId,
    type: 'new_chapter',
    story: story._id,
    storyTitle: story.title,
    chapterId: chapter.id,
    chapterTitle: chapter.title || '',
    authorName
  }));

// Obra nova publicada: avisa quem segue o autor (menos ele mesmo).
// Falha aqui nunca derruba a publicação: quem chama captura.
async function notifyNewStory(story) {
  const { authorName, followers } = await followerIdsOf(story.author);
  if (!followers.length) return { notified: 0 };
  await Notification.insertMany(
    followers.map((userId) => newStoryNotice(userId, story, authorName))
  );
  return { notified: followers.length };
}

// Capítulos novos numa obra publicada: avisa quem favoritou a história
// E quem segue o autor, sem duplicar para quem fez os dois e sem avisar
// o próprio autor. Quando a publicação é a estreia da obra
// (options.newWork, rascunho -> publicada), seguidor que não favoritou
// recebe um único aviso de obra nova em vez de um por capítulo; quem
// favoritou mantém o aviso por capítulo de sempre. E-mail (só com
// Resend configurado) continua só para quem favoritou — seguir autor
// não é consentimento para e-mail.
async function notifyNewChapters(story, newChapters, options = {}) {
  if (!newChapters.length) return { notified: 0, emailed: 0 };
  const authorId = String(story.author);
  const favorites = uniqueIds(story.favorites)
    .filter((userId) => userId !== authorId);
  const { authorName, followers } = await followerIdsOf(story.author);
  const followersOnly = followers.filter((userId) => !favorites.includes(userId));

  const notices = [
    ...favorites.flatMap((userId) => newChapterNotices(userId, story, newChapters, authorName)),
    ...(options.newWork
      ? followersOnly.map((userId) => newStoryNotice(userId, story, authorName))
      : followersOnly.flatMap((userId) => newChapterNotices(userId, story, newChapters, authorName)))
  ];
  if (notices.length) await Notification.insertMany(notices);
  const notified = favorites.length + followersOnly.length;

  const appUrl = (process.env.APP_URL || 'https://universohistorias.vercel.app').replace(/\/$/, '');
  const latest = newChapters[newChapters.length - 1];
  const chapterUrl = `${appUrl}/story/${story._id}/chapter/${latest.id}`;
  let emailed = 0;
  const emailedAddresses = new Set();

  // Favoritos com conta: e-mail só com domínio verificado (comportamento
  // de sempre). E-mails só são lidos aqui, no servidor, para o envio
  // individual — nunca entram em resposta de API.
  if (favorites.length && readerEmailConfigured()) {
    const users = await User.find({ _id: { $in: favorites.slice(0, MAX_CHAPTER_EMAILS) } })
      .select('email')
      .lean();
    const results = await Promise.allSettled(users
      .filter((user) => user.email)
      .map((user) => sendNewChapterEmail(user.email, {
        storyTitle: story.title,
        chapterTitle: latest.title,
        chapterUrl
      })));
    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value.sent) {
        emailed += 1;
        emailedAddresses.add(users.filter((user) => user.email)[index].email.toLowerCase());
      }
    });
  } else if (favorites.length) {
    console.log('Capítulo novo: aviso in-app criado; e-mail de favoritos sem domínio verificado, sem envio.');
  }

  // Assinantes sem conta (seguir por e-mail): o disparo acontece igual
  // ao e-mail de boas-vindas — enquanto o remetente for o de teste do
  // Resend, o provedor recusa caixas de terceiros e a recusa fica no
  // log, sem quebrar a publicação; com domínio verificado, entrega.
  const subscribers = await EmailSubscription.find({ story: story._id })
    .select('email token')
    .limit(MAX_CHAPTER_EMAILS)
    .lean()
    .catch(() => []);
  const pending = subscribers.filter(
    (sub) => sub.email && !emailedAddresses.has(sub.email.toLowerCase())
  );
  if (pending.length && emailConfigured()) {
    const results = await Promise.allSettled(pending.map((sub) => sendNewChapterEmail(sub.email, {
      storyTitle: story.title,
      chapterTitle: latest.title,
      chapterUrl,
      unsubscribeUrl: `${appUrl}/api/subscriptions/unsubscribe?token=${sub.token}`
    })));
    const sent = results.filter(
      (result) => result.status === 'fulfilled' && result.value.sent
    ).length;
    emailed += sent;
    if (sent < pending.length && !readerEmailConfigured()) {
      console.log(`Capítulo novo: ${pending.length - sent} aviso(s) a assinantes sem conta recusado(s) pelo remetente de teste do Resend (domínio ainda não verificado).`);
    }
  } else if (pending.length) {
    console.log('Capítulo novo: assinantes sem conta aguardando RESEND_API_KEY/EMAIL_FROM para o disparo.');
  }

  return { notified, emailed };
}

// Boas-vindas no cadastro: primeiros passos por papel. O autor recebe
// o empurrão para publicar e cadastrar a chave Pix (diferencial do
// site); o leitor, o caminho para favoritar e ser avisado no sino.
const WELCOME_NOTICES = {
  author: {
    title: 'Bem-vindo ao Universo, autor',
    body: 'Sua primeira história começa em Escrever — publique o capítulo 1 e, no seu perfil, cadastre sua chave Pix para receber apoio direto dos leitores, sem corte da plataforma.',
    link: '/nova'
  },
  reader: {
    title: 'Bem-vindo ao Universo',
    body: 'Escolha uma história no Arquivo e favorite para receber aviso de capítulo novo no sino.',
    link: '/home'
  }
};

const welcomeNoticeFor = (role) =>
  WELCOME_NOTICES[role] || WELCOME_NOTICES.reader;

// Cria o aviso de boas-vindas se a conta ainda não tiver um
// (idempotente: cadastro novo e backfill de conta antiga usam o
// mesmo caminho sem duplicar). Falha aqui nunca derruba o cadastro:
// quem chama captura.
async function createWelcomeNotification(user) {
  const existing = await Notification.exists({ user: user._id, type: 'welcome' });
  if (existing) return { created: false };
  const notice = welcomeNoticeFor(user.role);
  await Notification.create({
    user: user._id,
    type: 'welcome',
    title: notice.title,
    body: notice.body,
    link: notice.link
  });
  return { created: true };
}

// Aviso genérico do sistema (atualização, manutenção, empurrão) para
// um usuário ou, sem userId, para todos os papéis indicados. É o
// canal reutilizável de comunicação do Universo com as contas —
// texto livre, link interno opcional.
async function createSystemNotification(userId, { title, body, link = '' }) {
  await Notification.create({ user: userId, type: 'system', title, body, link });
  return { notified: 1 };
}

// Username é digitado pela pessoa (caixa varia): mira sem diferenciar
// maiúsculas, igual ao /by-username.
const usernameFilter = (username) => new RegExp(
  `^${String(username).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'
);

async function broadcastSystemNotification({ title, body, link = '', roles, username }) {
  const filter = { isActive: { $ne: false } };
  if (username) filter.username = usernameFilter(username);
  else if (Array.isArray(roles) && roles.length) filter.role = { $in: roles };
  const users = await User.find(filter).select('_id').lean();
  if (!users.length) return { notified: 0 };
  await Notification.insertMany(users.map((user) => ({
    user: user._id, type: 'system', title, body, link
  })));
  return { notified: users.length };
}

module.exports = {
  notifyNewChapters,
  notifyNewStory,
  usernameFilter,
  WELCOME_NOTICES,
  welcomeNoticeFor,
  createWelcomeNotification,
  createSystemNotification,
  broadcastSystemNotification
};
