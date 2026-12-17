'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const {
  inspectMongoUri,
  sanitizeMongoError,
} = require('./utils/dbDiagnostics');

let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
});

after(async () => {
  if (mongo) await mongo.stop();
});

// Sobe api/index.js num processo filho com o ambiente dado e busca o
// /api/health, para cada cenário ter mongoose/cache limpos.
function fetchHealth(env) {
  return new Promise((resolve, reject) => {
    const script = `
      const app = require(${JSON.stringify(path.join(__dirname, '..', 'api', 'index.js'))});
      const server = app.listen(0, async () => {
        try {
          const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/health');
          const body = await res.json();
          console.log(JSON.stringify({ status: res.status, body }));
        } catch (error) {
          console.log(JSON.stringify({ status: 0, body: { error: String(error) } }));
        } finally {
          server.close();
          process.exit(0);
        }
      });
    `;
    const child = spawn(process.execPath, ['-e', script], {
      env: { ...process.env, JWT_SECRET: 'test-secret', ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`health não respondeu a tempo; stderr: ${stderr.slice(0, 500)}`));
    }, 30000);
    child.on('error', reject);
    child.on('close', () => {
      clearTimeout(timer);
      const line = stdout.trim().split('\n').filter(Boolean).pop();
      if (!line) return reject(new Error(`sem saída do filho; stderr: ${stderr.slice(0, 500)}`));
      resolve(JSON.parse(line));
    });
  });
}

test('inspectMongoUri: booleanos sem vazar valores', () => {
  const ok = inspectMongoUri('mongodb+srv://usuario:SenhaLimpa123@cluster0.example.net/meubanco?retryWrites=true');
  assert.equal(ok.scheme, 'srv');
  assert.equal(ok.parseable, true);
  assert.equal(ok.hasUsername, true);
  assert.equal(ok.hasPassword, true);
  assert.equal(ok.hostPresent, true);
  assert.equal(ok.databaseNamePresent, true);
  assert.equal(ok.passwordNeedsUrlEncoding, false);

  const suja = inspectMongoUri('mongodb+srv://usuario:p@ss#word@cluster0.example.net/meubanco');
  assert.equal(suja.passwordNeedsUrlEncoding, true);
  assert.equal(suja.parseable, false);

  const semBanco = inspectMongoUri('mongodb+srv://usuario:senha@cluster0.example.net/');
  assert.equal(semBanco.databaseNamePresent, false);

  const comEspaco = inspectMongoUri(' mongodb+srv://usuario:senha@cluster0.example.net/db\n');
  assert.equal(comEspaco.hasWhitespaceOrQuotes, true);

  assert.equal(inspectMongoUri('').present, false);
  assert.equal(inspectMongoUri('postgres://u:s@h/db').scheme, 'invalid');
});

test('sanitizeMongoError: classifica e não vaza URI/senha/host', () => {
  const uri = 'mongodb+srv://usuario:segredo123@cluster0.example.net/meubanco';
  const error = new Error(`Authentication failed for ${uri}`);
  error.name = 'MongoServerError';
  error.code = 18;
  error.codeName = 'AuthenticationFailed';
  const safe = sanitizeMongoError(error, uri);
  assert.equal(safe.category, 'authentication');
  assert.equal(safe.code, '18');
  const serialized = JSON.stringify(safe);
  assert.ok(!serialized.includes('segredo123'));
  assert.ok(!serialized.includes('usuario'));
  assert.ok(!serialized.includes('cluster0.example.net'));
  assert.ok(!serialized.includes('mongodb'));
});

test('health ok com Mongo em memória', async () => {
  const { status, body } = await fetchHealth({ MONGODB_URI: mongo.getUri('universo') });
  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.database, 'connected');
  assert.equal(body.diagnostics.error, null);
  assert.equal(body.diagnostics.uri.databaseNamePresent, true);
  assert.equal(typeof body.diagnostics.latencyMs, 'number');
});

test('health degradado com URI inacessível: diagnóstico sem segredo', async () => {
  const uri = 'mongodb://usuario:segredo123@127.0.0.1:1/meubanco';
  const { status, body } = await fetchHealth({ MONGODB_URI: uri });
  assert.equal(status, 503);
  assert.equal(body.database, 'unreachable');
  assert.ok(body.diagnostics.error);
  assert.ok(['server-selection', 'network', 'timeout'].includes(body.diagnostics.error.category));
  assert.equal(body.diagnostics.attempts, 2);
  const serialized = JSON.stringify(body);
  assert.ok(!serialized.includes('segredo123'));
  assert.ok(!serialized.includes('usuario'));
  assert.ok(!serialized.includes('127.0.0.1'));
});

test('health degradado com senha precisando de URL-encode', async () => {
  const uri = 'mongodb+srv://usuario:p@ss#word@cluster0.example.net/meubanco';
  const { status, body } = await fetchHealth({ MONGODB_URI: uri });
  assert.equal(status, 503);
  assert.equal(body.diagnostics.uri.passwordNeedsUrlEncoding, true);
  assert.ok(body.diagnostics.error);
  const serialized = JSON.stringify(body);
  assert.ok(!serialized.includes('p@ss'));
  assert.ok(!serialized.includes('cluster0.example.net'));
});

test('health sem MONGODB_URI: not-configured', async () => {
  const { status, body } = await fetchHealth({ MONGODB_URI: '' });
  assert.equal(status, 503);
  assert.equal(body.database, 'not-configured');
  assert.equal(body.diagnostics.uri.present, false);
  assert.equal(body.diagnostics.error.category, 'not-configured');
});
