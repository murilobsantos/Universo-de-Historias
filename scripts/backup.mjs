#!/usr/bin/env node
// Backup do Universo de Histórias -> arquivo JSON datado (docs/BACKUP.md).
//
// Dois modos, ambos somente leitura e sem senhas/hashes no arquivo:
// 1. API (padrão): login com credencial editorial/admin e download de
//    GET /api/users/admin/backup. Credencial via env UNIVERSO_EMAIL +
//    UNIVERSO_PASSWORD ou arquivo local .seed-credentials (fora do git).
//    Se o endpoint ainda não estiver deployado (404) ou a conta não tiver
//    acesso (403), cai para um modo parcial: histórias publicadas + as
//    próprias da conta (capítulos completos) e usuários só se a conta for
//    admin; as limitações vão gravadas em meta.limitations do arquivo.
// 2. Mongo direto: com MONGODB_URI no ambiente (ou --mongo), lê as
//    coleções users/stories direto do banco. É o modo mais completo.
//
// Uso:
//   node scripts/backup.mjs [--out caminho.json] [--api https://...]
//                           [--credentials .seed-credentials] [--mongo|--api-mode]
// Sem --out, grava em backups/universo-backup-AAAAMMDD-HHmmss.json
// (pasta no .gitignore). Nenhum segredo é impresso no terminal.

import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { buildBackup } = require('../server/utils/exportData.js');

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argValue = (flag) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
};

const apiBase = (argValue('--api') || process.env.UNIVERSO_API_URL
  || 'https://universohistorias.vercel.app').replace(/\/$/, '');
const forceMongo = args.includes('--mongo');
const forceApi = args.includes('--api-mode');

function defaultOutPath() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
    + `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return join(repoRoot, 'backups', `universo-backup-${stamp}.json`);
}

function readCredentials() {
  if (process.env.UNIVERSO_EMAIL && process.env.UNIVERSO_PASSWORD) {
    return { email: process.env.UNIVERSO_EMAIL, password: process.env.UNIVERSO_PASSWORD };
  }
  const candidates = [
    argValue('--credentials'),
    join(process.cwd(), '.seed-credentials'),
    join(repoRoot, '.seed-credentials'),
    // Worktree: a credencial mora no checkout principal, ao lado.
    join(repoRoot, '..', 'universo-de-historias', '.seed-credentials'),
  ].filter(Boolean);
  for (const path of candidates) {
    if (!existsSync(path)) continue;
    const cred = {};
    for (const line of readFileSync(path, 'utf8').split('\n')) {
      const i = line.indexOf('=');
      if (i > 0) cred[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
    if (cred.email && cred.password) return cred;
  }
  return null;
}

async function apiJson(path, token) {
  const response = await fetch(`${apiBase}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

// Modo parcial (endpoint de backup indisponível): capítulos vêm da rota
// de capítulo, que não incrementa views — backup não altera o site.
async function partialApiBackup(token, userId) {
  const limitations = [
    'Modo parcial via API: rascunhos/arquivadas de outros autores não são acessíveis.',
    'Comentários, curtidas e favoritos não entram neste modo.',
  ];
  const previews = new Map();
  for (let page = 1; ; page += 1) {
    const { status, data } = await apiJson(`/api/stories?limit=50&page=${page}`, token);
    if (status !== 200) throw new Error(`Listagem de histórias falhou (HTTP ${status})`);
    for (const story of data.stories || []) previews.set(story._id, story);
    if (page >= (data.pagination?.pages || 1)) break;
  }
  if (userId) {
    for (let page = 1; ; page += 1) {
      const { status, data } = await apiJson(
        `/api/users/${userId}/stories?status=all&limit=50&page=${page}`, token,
      );
      if (status !== 200) break;
      for (const story of data.stories || []) previews.set(story._id, story);
      if (page >= (data.pagination?.pages || 1)) break;
    }
  }

  const stories = [];
  for (const preview of previews.values()) {
    const chapters = [];
    for (const chapterPreview of preview.chapters || []) {
      const { status, data } = await apiJson(
        `/api/stories/${preview._id}/chapters/${chapterPreview.id}`, token,
      );
      if (status !== 200) {
        throw new Error(`Capítulo ${chapterPreview.id} de "${preview.title}" falhou (HTTP ${status})`);
      }
      chapters.push({ id: data.id, title: data.title, content: data.content || '' });
    }
    stories.push({ ...preview, chapters });
  }

  let users = [];
  const adminUsers = await apiJson('/api/users/admin/users?limit=1000', token);
  if (adminUsers.status === 200) {
    users = adminUsers.data.users || [];
    limitations.push('Usuários em modo parcial: só campos básicos (sem perfil/economia/gamificação).');
  } else {
    limitations.push(
      `Lista de usuários indisponível para esta conta (HTTP ${adminUsers.status}); `
      + 'use uma conta admin, o endpoint /api/users/admin/backup deployado ou o modo Mongo.',
    );
    const stats = await apiJson('/api/stats', token);
    if (stats.status === 200 && typeof stats.data.users === 'number') {
      limitations.push(`Contagem de usuários no momento do backup: ${stats.data.users}.`);
    }
  }
  return buildBackup({ users, stories, source: 'api-partial', limitations });
}

async function backupViaApi() {
  const cred = readCredentials();
  if (!cred) {
    throw new Error(
      'Sem credencial: defina UNIVERSO_EMAIL/UNIVERSO_PASSWORD ou crie .seed-credentials '
      + '(email=... e password=...) fora do git.',
    );
  }
  const login = await fetch(`${apiBase}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: cred.email, password: cred.password }),
  });
  const loginData = await login.json().catch(() => ({}));
  if (login.status !== 200 || !loginData.token) {
    throw new Error(`Login na API falhou (HTTP ${login.status})`);
  }
  const token = loginData.token;

  const full = await apiJson('/api/users/admin/backup', token);
  if (full.status === 200 && full.data?.meta?.type === 'universo-backup') {
    return full.data;
  }
  console.log(
    `Endpoint de backup completo indisponível (HTTP ${full.status}); usando modo parcial.`,
  );
  const profile = await apiJson('/api/users/profile', token);
  return partialApiBackup(token, profile.data?._id);
}

async function backupViaMongo() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI não definida no ambiente.');
  let mongoose;
  try {
    mongoose = (await import('mongoose')).default;
  } catch {
    throw new Error('mongoose não instalado; rode npm install na raiz do repo.');
  }
  // Mesmas opções de api/index.js: banco fixo e authSource do Atlas.
  await mongoose.connect(uri.trim(), { dbName: 'universo-historias', authSource: 'admin' });
  try {
    const db = mongoose.connection.db;
    const [users, stories] = await Promise.all([
      db.collection('users').find({}).toArray(),
      db.collection('stories').find({}).sort({ createdAt: 1 }).toArray(),
    ]);
    return buildBackup({
      users,
      stories,
      source: 'mongodb-direct',
      limitations: ['pageviews e ratelimits não entram no backup (analytics/efêmero).'],
    });
  } finally {
    await mongoose.disconnect();
  }
}

async function main() {
  const useMongo = forceMongo || (!forceApi && Boolean(process.env.MONGODB_URI));
  const backup = useMongo ? await backupViaMongo() : await backupViaApi();

  const outPath = resolve(argValue('--out') || defaultOutPath());
  mkdirSync(dirname(outPath), { recursive: true });
  // 0600: o arquivo tem e-mails de usuários; só o dono lê.
  writeFileSync(outPath, `${JSON.stringify(backup, null, 2)}\n`, { mode: 0o600 });

  const { counts, source, limitations } = backup.meta;
  console.log(`Backup gravado: ${outPath}`);
  console.log(
    `Fonte: ${source} · usuários: ${counts.users} · histórias: ${counts.stories} `
    + `· capítulos: ${counts.chapters} · sem senhas/hashes.`,
  );
  for (const limitation of limitations || []) console.log(`Limitação: ${limitation}`);
}

main().catch((error) => {
  console.error(`Backup falhou: ${error.message}`);
  process.exitCode = 1;
});
