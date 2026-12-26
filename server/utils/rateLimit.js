const RateLimit = require('../models/RateLimit');

// Rate-limit no Mongo: em serverless cada instância tem memória própria,
// então a contagem local não segurava abuso distribuído entre invocações.
// Se o banco falhar, cai para a contagem em memória (nunca trava o uso
// legítimo por falha da barreira). Extraído de routes/auth.js para ser
// reaproveitado em comentário/denúncia/track.
const attempts = new Map();

function rateLimitMemory(key, max, windowMs) {
  const now = Date.now();
  const entry = attempts.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) { entry.count = 0; entry.resetAt = now + windowMs; }
  entry.count += 1;
  attempts.set(key, entry);
  return entry.count <= max;
}

async function rateLimit(key, max, windowMs) {
  try {
    const now = new Date();
    const active = await RateLimit.findOneAndUpdate(
      { key, resetAt: { $gt: now } },
      { $inc: { count: 1 } },
      { new: true },
    );
    if (active) return active.count <= max;
    await RateLimit.findOneAndUpdate(
      { key },
      { $set: { count: 1, resetAt: new Date(now.getTime() + windowMs) } },
      { upsert: true },
    );
    return true;
  } catch (error) {
    console.error('Rate-limit no banco falhou, usando memória:', error.message);
    return rateLimitMemory(key, max, windowMs);
  }
}

const clientKey = (req, scope, suffix) => `${scope}:${req.ip || 'unknown'}:${suffix || ''}`;

module.exports = { rateLimit, clientKey };
