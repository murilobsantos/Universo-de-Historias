const Notification = require('../models/Notification');
const User = require('../models/User');
const { readerEmailConfigured, sendNewChapterEmail } = require('./email');

// Teto de e-mails por publicação: favoritos hoje são poucos; se um dia
// passarem disso, o aviso in-app continua para todos e o e-mail precisa
// de fila própria (não segurar a requisição do autor).
const MAX_CHAPTER_EMAILS = 200;

// Avisa quem favoritou a história (menos o próprio autor) que capítulos
// novos foram publicados: notificação in-app sempre; e-mail só se o
// Resend estiver configurado (RESEND_API_KEY + EMAIL_FROM de domínio
// verificado). Sem env, nada é fingido — só o aviso in-app e um log
// discreto. Falha aqui nunca derruba a publicação: quem chama captura.
async function notifyNewChapters(story, newChapters) {
  const recipients = [...new Set((story.favorites || []).map(String))]
    .filter((userId) => userId !== String(story.author));
  if (!recipients.length || !newChapters.length) return { notified: 0, emailed: 0 };

  await Notification.insertMany(
    recipients.flatMap((userId) => newChapters.map((chapter) => ({
      user: userId,
      type: 'new_chapter',
      story: story._id,
      storyTitle: story.title,
      chapterId: chapter.id,
      chapterTitle: chapter.title || ''
    })))
  );

  if (!readerEmailConfigured()) {
    console.log('Capítulo novo: aviso in-app criado; e-mail sem domínio verificado (RESEND_API_KEY/EMAIL_FROM), sem envio.');
    return { notified: recipients.length, emailed: 0 };
  }

  // E-mails só são lidos aqui, no servidor, para o envio individual —
  // nunca entram em resposta de API.
  const users = await User.find({ _id: { $in: recipients.slice(0, MAX_CHAPTER_EMAILS) } })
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
  return { notified: recipients.length, emailed };
}

module.exports = { notifyNewChapters };
