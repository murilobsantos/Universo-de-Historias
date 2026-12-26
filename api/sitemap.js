// Sitemap dinâmico (histórias publicadas, capítulos vencidos e
// pavilhões de autores). Substitui o sitemap.xml estático, que só
// tinha páginas fixas — história fora do sitemap é história que o
// Google não conhece. Rewrite em vercel.json: /sitemap.xml -> aqui.
const mongoose = require('mongoose');
const Story = require('../server/models/Story');
const User = require('../server/models/User');
const { buildSitemap } = require('../server/utils/sitemap');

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

module.exports = async (_req, res) => {
  let stories = [];
  let authors = [];
  try {
    await connectDatabase();
    stories = await Story.find({ status: 'published', hidden: { $ne: true } })
      .select('_id author chapters.id chapters.publishAt updatedAt')
      .lean();
    const authorIds = [...new Set(stories.map((story) => String(story.author)))];
    authors = await User.find({ _id: { $in: authorIds } }).select('username').lean();
  } catch (error) {
    // Sitemap só com páginas fixas é melhor que erro para o buscador.
    console.error('Sitemap dinâmico falhou, usando só páginas fixas:', error.message);
  }
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send(buildSitemap({ stories, authors }));
};
