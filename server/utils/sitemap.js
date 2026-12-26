// Sitemap dinâmico: páginas fixas + histórias publicadas + pavilhões
// de autores com obra publicada. Gerado por api/sitemap.js a partir do
// banco; a lógica de montar o XML fica aqui para ser testável.
const SITE_URL = 'https://universohistorias.vercel.app';
const FIXED_PATHS = ['/welcome', '/home', '/about', '/founders', '/support', '/terms', '/contact'];

const escapeXml = (value) => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

function buildSitemap({ stories = [], authors = [], siteUrl = SITE_URL } = {}) {
  const urls = [];
  for (const path of FIXED_PATHS) urls.push({ loc: `${siteUrl}${path}` });
  for (const story of stories) {
    if (!story?._id) continue;
    urls.push({
      loc: `${siteUrl}/story/${encodeURIComponent(String(story._id))}`,
      lastmod: story.updatedAt ? new Date(story.updatedAt).toISOString().slice(0, 10) : null,
    });
    const now = Date.now();
    for (const chapter of story.chapters || []) {
      if (chapter.publishAt && new Date(chapter.publishAt).getTime() > now) continue;
      urls.push({
        loc: `${siteUrl}/story/${encodeURIComponent(String(story._id))}/chapter/${chapter.id}`,
        lastmod: story.updatedAt ? new Date(story.updatedAt).toISOString().slice(0, 10) : null,
      });
    }
  }
  for (const author of authors) {
    if (!author?.username) continue;
    urls.push({ loc: `${siteUrl}/autor/${encodeURIComponent(author.username)}` });
  }
  const body = urls.map((url) => `  <url><loc>${escapeXml(url.loc)}</loc>${url.lastmod ? `<lastmod>${url.lastmod}</lastmod>` : ''}</url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

module.exports = { buildSitemap, SITE_URL, FIXED_PATHS };
