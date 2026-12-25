// Envio de e-mail transacional via Resend (https://resend.com).
// Sem RESEND_API_KEY/EMAIL_FROM configurados, retorna { sent:false } sem
// quebrar o fluxo — o chamador decide como comunicar ao usuário.
// EMAIL_FROM precisa ser de domínio verificado no Resend; com o
// remetente de teste (onboarding@resend.dev) o envio só chega ao dono
// da conta Resend, então capítulo novo por e-mail só vira realidade
// depois do domínio próprio verificado.
function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

// Para avisar leitores (capítulo novo), o remetente de teste do Resend
// não basta: ele só entrega ao dono da conta. Sem domínio próprio
// verificado no EMAIL_FROM, o aviso fica só in-app.
function readerEmailConfigured() {
  return emailConfigured() && !/@resend\.dev>?\s*$/i.test(process.env.EMAIL_FROM.trim());
}

const escapeHtml = (value) => String(value || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

async function sendEmail({ to, subject, html }) {
  if (!emailConfigured()) return { sent: false, reason: 'not-configured' };
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
  });
  if (!response.ok) {
    console.error('Falha no envio de e-mail:', response.status, await response.text().catch(() => ''));
    return { sent: false, reason: 'provider-error' };
  }
  return { sent: true };
}

async function sendPasswordResetEmail(to, resetUrl) {
  if (!emailConfigured()) {
    console.warn('E-mail de recuperação não enviado: RESEND_API_KEY/EMAIL_FROM ausentes.');
    return { sent: false, reason: 'not-configured' };
  }
  return sendEmail({
    to,
    subject: 'Recuperação de senha — Universo de Histórias',
    html: `<p>Recebemos um pedido para redefinir sua senha no Universo de Histórias.</p>
<p><a href="${resetUrl}">Clique aqui para criar uma nova senha</a>. O link vale por 1 hora.</p>
<p>Se não foi você, ignore este e-mail — sua senha continua a mesma.</p>`,
  });
}

// Aviso de capítulo novo para quem favoritou a história. Um envio por
// destinatário (nunca lista compartilhada: e-mail de leitor não vaza
// para outro leitor). Título da obra/capítulo é texto do autor, então
// vai escapado para o HTML.
async function sendNewChapterEmail(to, { storyTitle, chapterTitle, chapterUrl }) {
  const safeStory = escapeHtml(storyTitle);
  const safeChapter = escapeHtml(chapterTitle);
  return sendEmail({
    to,
    subject: `Capítulo novo em “${storyTitle}” — Universo de Histórias`,
    html: `<p>Saiu capítulo novo de <strong>${safeStory}</strong>, uma história que você favoritou no Universo de Histórias.</p>
<p><a href="${chapterUrl}">Ler ${safeChapter || 'o capítulo novo'}</a></p>
<p>Para parar de receber estes avisos, remova a história dos seus favoritos.</p>`,
  });
}

module.exports = { emailConfigured, readerEmailConfigured, sendPasswordResetEmail, sendNewChapterEmail };
