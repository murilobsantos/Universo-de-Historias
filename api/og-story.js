// Previa social por historia para bots de compartilhamento (WhatsApp,
// Telegram, Discord, X, Facebook...). A SPA nao gera OG por rota; o
// rewrite em vercel.json manda SO user-agents de bot para ca, humanos
// seguem recebendo o index.html normalmente.
const mongoose = require('mongoose');
const Story = require('../server/models/Story');

let connectionPromise = global.__universoMongoPromise;

function connectDatabase() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI.trim(), {
      serverSelectionTimeoutMS: 4000,
      connectTimeoutMS: 4000,
      socketTimeoutMS: 10000,
      maxPoolSize: 5,
      minPoolSize: 0,
      dbName: 'universo-historias',
      authSource: 'admin',
    }).then(() => undefined).catch((error) => {
      connectionPromise = undefined;
      global.__universoMongoPromise = undefined;
      throw error;
    });
    global.__universoMongoPromise = connectionPromise;
  }
  return connectionPromise;
}

const escapeHtml = (value) => String(value || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

module.exports = async (req, res) => {
  const id = req.query.id;
  const siteUrl = 'https://universohistorias.vercel.app';
  let title = 'Universo de Histórias — Toda história merece um lugar';
  let description = 'Publique suas histórias, acompanhe autores e descubra novos mundos no Universo de Histórias.';
  let image = `${siteUrl}/og-universo.jpg`;
  const url = `${siteUrl}/story/${encodeURIComponent(id || '')}`;

  try {
    if (id && mongoose.isValidObjectId(id)) {
      await connectDatabase();
      const story = await Story.findById(id)
        .select('title description image status hidden')
        .lean();
      if (story && story.status === 'published' && !story.hidden) {
        title = `${story.title} · Universo de Histórias`;
        if (story.description) description = story.description.slice(0, 200);
        if (story.image) {
          image = story.image.startsWith('http') ? story.image : `${siteUrl}${story.image}`;
        }
      }
    }
  } catch (error) {
    // Previa generica e melhor que erro para o bot.
    console.error('OG da historia falhou, usando generica:', error.message);
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(`<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(url)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:type" content="book" />
    <meta property="og:url" content="${escapeHtml(url)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
  </head>
  <body><a href="${escapeHtml(url)}">${escapeHtml(title)}</a></body>
</html>`);
};
