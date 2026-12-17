'use strict';

// Diagnóstico de conexão Mongo SEM expor segredos: só booleanos sobre o
// formato da URI e nome/código/categoria do erro do driver. A connection
// string, usuário, senha e host nunca saem daqui.

function inspectMongoUri(uri) {
  const result = {
    present: Boolean(uri),
    scheme: null,
    parseable: false,
    hasUsername: false,
    hasPassword: false,
    hostPresent: false,
    databaseNamePresent: false,
    passwordNeedsUrlEncoding: false,
    credentialsNeedUrlEncoding: false,
    hasWhitespaceOrQuotes: false,
  };
  if (!uri || typeof uri !== 'string') return result;

  result.hasWhitespaceOrQuotes =
    uri !== uri.trim() || /[\s"']/.test(uri.trim());
  const value = uri.trim();

  const schemeMatch = value.match(/^mongodb(\+srv)?:\/\//i);
  if (!schemeMatch) {
    result.scheme = 'invalid';
    return result;
  }
  result.scheme = schemeMatch[1] ? 'srv' : 'standard';

  const rest = value.slice(schemeMatch[0].length);
  // Âncora no último @ antes da query: senha crua com # ou / não pode
  // encerrar a autoridade antes da hora (é justamente o caso a detectar).
  const beforeQuery = rest.split('?')[0];
  const lastAt = beforeQuery.lastIndexOf('@');
  const afterAt = lastAt === -1 ? beforeQuery : beforeQuery.slice(lastAt + 1);
  const slashAfterHost = afterAt.indexOf('/');
  const hostPart = slashAfterHost === -1 ? afterAt : afterAt.slice(0, slashAfterHost);
  const pathPart = slashAfterHost === -1 ? '' : afterAt.slice(slashAfterHost + 1);
  const userinfo = lastAt === -1 ? '' : beforeQuery.slice(0, lastAt);
  const atCount = (userinfo.match(/@/g) || []).length + (lastAt === -1 ? 0 : 1);

  // Nome do banco: primeiro segmento do path.
  result.databaseNamePresent = Boolean(pathPart.split('/')[0].trim());
  result.hostPresent = Boolean(hostPart.trim());

  if (userinfo) {
    const colon = userinfo.indexOf(':');
    const username = colon === -1 ? userinfo : userinfo.slice(0, colon);
    const password = colon === -1 ? '' : userinfo.slice(colon + 1);
    result.hasUsername = Boolean(username);
    result.hasPassword = Boolean(password);
    // Mais de um @ na autoridade = quase certamente @ cru na senha.
    result.passwordNeedsUrlEncoding =
      atCount > 1 || needsUrlEncoding(password);
    result.credentialsNeedUrlEncoding =
      result.passwordNeedsUrlEncoding || needsUrlEncoding(username);
  }

  try {
    // URL só para validar estrutura; nada dela é retornado.
    new URL(value);
    result.parseable = atCount <= 1;
  } catch {
    result.parseable = false;
  }
  return result;
}

// Caracteres permitidos crus no userinfo de uma URI (RFC 3986):
// unreserved + sub-delims + ':' + percent-encoding válido.
function needsUrlEncoding(text) {
  if (!text) return false;
  if (/%(?![0-9A-Fa-f]{2})/.test(text)) return true;
  return /[^A-Za-z0-9\-._~!$&'()*+,;=:%]/.test(text);
}

function extractHost(uri) {
  if (!uri || typeof uri !== 'string') return null;
  const match = uri.trim().match(/^mongodb(?:\+srv)?:\/\/(?:[^/?#]*@)?([^/?#]+)/i);
  return match ? match[1] : null;
}

function sanitizeMessage(message, uri) {
  let text = String(message || '');
  if (uri) text = text.split(uri).join('[uri]');
  text = text.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[uri]');
  const host = extractHost(uri);
  if (host) text = text.split(host).join('[host]');
  // Qualquer userinfo residual no formato usuario:senha@
  text = text.replace(/[^\s/:@]+:[^\s/@]+@/g, '[credenciais]@');
  return text.slice(0, 300);
}

const HINTS = {
  'not-configured': 'MONGODB_URI ausente no ambiente (Vercel > Environment Variables > Production) ou deploy anterior à variável.',
  authentication: 'Usuário/senha do banco recusados: confira o Database User do Atlas, a senha atual dele e se a URI usa essa senha (rotacionar a senha invalida URI antiga).',
  dns: 'DNS do cluster não resolveu: confira o host na URI e se o cluster existe/não foi excluído ou renomeado.',
  tls: 'Falha TLS na conexão: geralmente cluster pausado/encerrando ou host errado na URI.',
  'server-selection': 'Nenhum servidor do cluster respondeu a tempo: confira cluster rodando (não pausado), Network Access liberando 0.0.0.0/0 e host correto.',
  'invalid-uri': 'URI malformada: confira o formato mongodb+srv://usuario:senha@host/banco e codifique caracteres especiais da senha.',
  network: 'Erro de rede ao conectar: cluster pausado, Network Access restrito ou host/porta errados.',
  timeout: 'Timeout de conexão: cluster lento/pausado ou Network Access restrito.',
  unknown: 'Erro não classificado: use o nome/código do erro para investigar no Atlas/Vercel.',
};

function classifyError(error) {
  const name = error && error.name ? String(error.name) : '';
  const code = error ? error.code : undefined;
  const message = error && error.message ? String(error.message) : '';
  const haystack = `${name} ${code ?? ''} ${message}`;

  if (code === 'DB_NOT_CONFIGURED') return 'not-configured';
  if (code === 18 || code === 8000 || /authentication failed|bad auth|auth failed/i.test(haystack)) return 'authentication';
  if (/ENOTFOUND|EAI_AGAIN|querySrv|getaddrinfo/i.test(haystack)) return 'dns';
  if (/certificate|TLS|SSL|tlsv1/i.test(haystack)) return 'tls';
  if (/MongoParseError|invalid connection string|invalid scheme|must start with/i.test(haystack)) return 'invalid-uri';
  if (/ECONNREFUSED|ECONNRESET|EPIPE|socket.*closed/i.test(haystack)) return 'network';
  if (name === 'MongoServerSelectionError' || /server selection/i.test(haystack)) return 'server-selection';
  if (/timed out|timeout/i.test(haystack)) return 'timeout';
  return 'unknown';
}

function sanitizeMongoError(error, uri) {
  if (!error) return null;
  const category = classifyError(error);
  const rawCode = error.code;
  return {
    name: error.name ? String(error.name).slice(0, 80) : 'Error',
    code: typeof rawCode === 'number' || typeof rawCode === 'string'
      ? String(rawCode).slice(0, 40)
      : null,
    codeName: error.codeName ? String(error.codeName).slice(0, 80) : null,
    category,
    hint: HINTS[category],
    message: sanitizeMessage(error.message, uri),
  };
}

const RETRYABLE_CATEGORIES = new Set(['server-selection', 'network', 'dns', 'timeout', 'tls']);

module.exports = {
  inspectMongoUri,
  sanitizeMongoError,
  classifyError,
  RETRYABLE_CATEGORIES,
};
