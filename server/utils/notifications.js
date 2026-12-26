const Notification = require('../models/Notification');
const User = require('../models/User');
const { readerEmailConfigured, sendNewChapterEmail } = require('./email');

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

  if (!favorites.length) return { notified, emailed: 0 };
  if (!readerEmailConfigured()) {
    console.log('Capítulo novo: aviso in-app criado; e-mail sem domínio verificado (RESEND_API_KEY/EMAIL_FROM), sem envio.');
    return { notified, emailed: 0 };
  }

  // E-mails só são lidos aqui, no servidor, para o envio individual —
  // nunca entram em resposta de API.
  const users = await User.find({ _id: { $in: favorites.slice(0, MAX_CHAPTER_EMAILS) } })
    .select('email')
    .lean();
  const appUrl = (process.env.APP_URL || 'https://universohistorias.vercel.app').replace(/\/$/, '');
  const latest = newChapters[newChapters.length - 1];
  const results = await Promise.allSettled(users
    .filter((user) => user.email)
    .map((user) => sendNewChapterEmail(user.email, {
      storyTitle: story.title,
      chapterTitle: latest.title,
      chapterUrl: `${appUrl}/story/${story._id}/chapter/${latest.id}`
    })));
  const emailed = results.filter(
    (result) => result.status === 'fulfilled' && result.value.sent
  ).length;
  return { notified, emailed };
}

module.exports = { notifyNewChapters, notifyNewStory };
