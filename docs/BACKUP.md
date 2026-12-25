# Backup e exportação

Duas coisas diferentes:

- **Exportação do autor** — qualquer usuário logado baixa as próprias
  histórias (publicadas e rascunhos, capítulos completos) em Markdown ou
  JSON, no bloco "Arquivo pessoal" do próprio pavilhão
  (`GET /api/users/me/export?format=md|json`). Só dados do dono da sessão:
  comentários, curtidas e favoritos de terceiros ficam fora.
- **Backup do operador** — arquivo JSON com usuários + histórias/capítulos
  (inclui comentários/curtidas/favoritos, para restaurar o banco), gerado
  por `scripts/backup.mjs`. **Nunca contém senhas, hashes nem tokens de
  recuperação.** É arquivo privado: tem e-mails de usuários, não commitar,
  não publicar, não mandar para terceiros.

## Gerar o backup

```bash
npm run backup                # ou: node scripts/backup.mjs
node scripts/backup.mjs --out /caminho/fora/do/repo/backup.json
```

Sem `--out`, grava em `backups/universo-backup-AAAAMMDD-HHmmss.json`
(pasta no `.gitignore`, arquivo com permissão 0600).

Modos (somente leitura nos dois):

1. **API (padrão)** — login com credencial editorial/admin via env
   `UNIVERSO_EMAIL`/`UNIVERSO_PASSWORD` ou arquivo local
   `.seed-credentials` (fora do git; formato `email=` / `password=`), e
   download de `GET /api/users/admin/backup` (acesso: role `admin` ou a
   conta `universo_editorial`, mesmo critério do `/api/stats`). Se o
   endpoint não estiver deployado ou a conta não tiver acesso, o script
   cai para um modo parcial (histórias publicadas + as da própria conta,
   capítulos completos, sem incrementar views) e grava as limitações em
   `meta.limitations` do arquivo.
2. **Mongo direto** — com `MONGODB_URI` no ambiente (ou `--mongo`), lê as
   coleções `users`/`stories` direto do Atlas. É o modo mais completo e
   não depende de deploy. `pageviews`/`ratelimits` ficam fora de propósito
   (analytics e dado efêmero).

Nenhum segredo é impresso no terminal; a saída é caminho + contagens.

## Agendamento (proposta, nada agendado)

Não agendar nada que grave backup em lugar público ou sincronizado sem
controle. Opções seguras, para decidir depois:

- Rodar manualmente antes de mudanças grandes (deploy, migração, seed).
- Cron local (PC ou VM) semanal rodando `npm run backup -- --out <pasta
  privada fora do repo>`, com rotação manual dos arquivos antigos.
- Backup contínuo do próprio MongoDB Atlas (recurso do plano), que é a
  rede de segurança de verdade para desastre; este script é a cópia
  portável e legível.

## Restaurar

Não há botão de restauração (de propósito: restaurar é operação rara e
destrutiva). Procedimento manual, sempre primeiro num banco de teste:

1. Criar banco/cluster vazio e apontar um ambiente de teste para ele.
2. Inserir `users` e depois `stories` do JSON preservando os `_id`
   (ex.: script curto com `insertMany` via mongoose, convertendo os ids
   string de volta para `ObjectId` e as datas ISO para `Date`).
3. Conferir contagens contra `meta.counts` e abrir o site de teste.
4. Senhas **não** voltam (não estão no backup): cada usuário redefine a
   sua pelo "esqueci minha senha" — o que exige o domínio do Resend
   verificado para e-mails chegarem a terceiros. A conta editorial pode
   ter a senha redefinida direto no banco pelo operador.
5. Só então repetir no banco de produção, com um backup fresco do estado
   atual guardado antes.

## Segurança

- A conta `universo_editorial` consegue baixar o backup completo (mesma
  confiança já dada ao `/api/stats`). Tratar a senha dela como senha de
  admin: forte, única, só no `.seed-credentials` local (chmod 600).
- Arquivo de backup = dado pessoal (e-mails, textos, comentários).
  Guardar fora do git e de pastas públicas; apagar cópias de teste.
