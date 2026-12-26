// Prévia social do pavilhão (/autor/:username) para bots de
// compartilhamento — mesmo padrão de api/og-story.js. Googlebot e
// bingbot NÃO entram no rewrite (regra do Murilo): buscador recebe a
// SPA com canonical/JSON-LD injetados no cliente.
const mongoose = require('mongoose');
const User = require('../server/models/User');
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
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

module.exports = async (req, res) => {
  const username = String(req.query.username || '').trim();
  const siteUrl = 'https://universohistorias.vercel.app';
  let title = 'Universo de Histórias — Toda história merece um lugar';
  let description = 'Publique suas histórias, acompanhe autores e descubra novos mundos no Universo de Histórias.';
  const url = `${siteUrl}/autor/${encodeURIComponent(username)}`;

  try {
    if (username) {
      await connectDatabase();
      const user = await User.findOne({
        username: new RegExp(`^${username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      }).select('username profile.bio profile.title').lean();
      if (user) {
        const works = await Story.countDocuments({
          author: user._id, status: 'published', hidden: { $ne: true },
        });
        title = `${user.username} · Universo de Histórias`;
        description = (user.profile?.bio
          || `${user.username} publica no Universo de Histórias${works ? ` — ${works} ${works === 1 ? 'obra' : 'obras'} no arquivo` : ''}. Leia sem criar conta; o apoio vai 100% pro autor.`
        ).slice(0, 200);
      }
    }
  } catch (error) {
    console.error('OG do autor falhou, usando genérica:', error.message);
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
    <meta property="og:type" content="profile" />
    <meta property="og:url" content="${escapeHtml(url)}" />
    <meta property="og:image" content="${siteUrl}/og-universo.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${siteUrl}/og-universo.jpg" />
  </head>
  <body><a href="${escapeHtml(url)}">${escapeHtml(title)}</a></body>
</html>`);
};
