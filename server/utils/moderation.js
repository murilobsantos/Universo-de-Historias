// Quem modera o Universo: role admin ou a conta editorial do projeto
// (mesmo critério de GET /api/stats em server/routes/analytics.js).
function isModerator(user) {
  return Boolean(user) && (user.role === 'admin' || user.username === 'universo_editorial');
}

// Middleware: usar depois de `auth`.
function requireModerator(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Autenticação requerida' });
  if (!isModerator(req.user)) return res.status(403).json({ message: 'Permissão insuficiente' });
  return next();
}

module.exports = { isModerator, requireModerator };
