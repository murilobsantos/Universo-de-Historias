# Lançamento — Universo de Histórias

## ⚠️ Antes de tudo: rotacionar segredos
Credenciais reais do MongoDB Atlas e o `JWT_SECRET` estavam escritos em
arquivos de documentação commitados neste repositório. Eles foram removidos
dos arquivos, mas continuam no histórico do Git — trate como vazados:
1. MongoDB Atlas → Database Access → troque a senha do usuário do banco.
2. Gere um `JWT_SECRET` novo (32+ caracteres aleatórios).
3. Atualize os dois na Vercel (abaixo) e faça redeploy.

## Variáveis na Vercel (Production)
Project Settings → Environment Variables:
- `MONGODB_URI` — connection string do Atlas (com a senha nova).
  No Atlas, em Network Access, permita `0.0.0.0/0` (as funções da Vercel
  não têm IP fixo) e confirme que o cluster não está pausado.
- `JWT_SECRET` — segredo novo.
- `RESEND_API_KEY` + `EMAIL_FROM` — para o e-mail de recuperação de senha
  (conta gratuita na Resend + domínio verificado, ou remetente de teste).
- `APP_URL=https://universohistorias.vercel.app`
- NÃO defina `VITE_API_URL` em produção (front e API = mesmo domínio).

Confira depois do deploy: `GET /api/health` deve responder
`{"status":"ok","database":"connected",...}`. Se responder 503, o campo
`database` diz o motivo: `not-configured` (falta a variável) ou
`unreachable` (Atlas recusando: senha, IP ou cluster pausado).

## Checklist de lançamento
- [ ] Segredos rotacionados e variáveis conferidas na Vercel
- [ ] `/api/health` retornando `status: ok`
- [ ] Criar sua conta de autor e testar login/logout/recuperação de senha
- [ ] Publicar 3–5 histórias-semente (suas ou de autores convidados, com
      permissão) para a biblioteca não abrir vazia
- [ ] Testar em celular real (360px): welcome, home, login, leitor
- [ ] Revisar Termos/Privacidade (LGPD, direitos autorais, idade mínima)
- [ ] Convidar os primeiros escritores
