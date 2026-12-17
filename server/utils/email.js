// Envio de e-mail transacional via Resend (https://resend.com).
// Sem RESEND_API_KEY/EMAIL_FROM configurados, retorna { sent:false } sem
// quebrar o fluxo — o chamador decide como comunicar ao usuário.
async function sendPasswordResetEmail(to, resetUrl) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    console.warn('E-mail de recuperação não enviado: RESEND_API_KEY/EMAIL_FROM ausentes.');
    return { sent: false, reason: 'not-configured' };
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to,
      subject: 'Recuperação de senha — Universo de Histórias',
      html: `<p>Recebemos um pedido para redefinir sua senha no Universo de Histórias.</p>
<p><a href="${resetUrl}">Clique aqui para criar uma nova senha</a>. O link vale por 1 hora.</p>
<p>Se não foi você, ignore este e-mail — sua senha continua a mesma.</p>`,
    }),
  });
  if (!response.ok) {
    console.error('Falha no envio de e-mail:', response.status, await response.text().catch(() => ''));
    return { sent: false, reason: 'provider-error' };
  }
  return { sent: true };
}
module.exports = { sendPasswordResetEmail };
