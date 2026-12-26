# E-mail transacional (Resend) — estado e como ligar de verdade

O código já está pronto e ligado até onde a conta permite:

- **Recuperação de senha** (`POST /api/auth/forgot-password`) e **aviso de
  capítulo novo** para quem favoritou (`server/utils/email.js`,
  `server/utils/notifications.js`) enviam via API do Resend quando
  `RESEND_API_KEY` + `EMAIL_FROM` existem no ambiente (Vercel).
- **Limite atual:** sem domínio próprio verificado no Resend, o remetente
  de teste `onboarding@resend.dev` só entrega para o **dono da conta
  Resend**. Ou seja: recuperação de senha chega na caixa do Murilo, mas
  não na de um leitor/autor qualquer; por isso o aviso de capítulo novo
  por e-mail fica desligado para leitores (`readerEmailConfigured()`
  exige remetente fora de `@resend.dev`) e o aviso continua in-app (sino).
- `GET /api/health` expõe `config.emailMode` sem revelar valores:
  `not-configured` | `owner-only` (remetente de teste) | `reader-ready`
  (domínio próprio no remetente).

## Para virar `reader-ready` (decisão e compra do Murilo)

1. Comprar o domínio (ex.: `.com.br`, ~R$ 40/ano) — gasto é decisão dele.
2. No Resend (conta conectada via GitHub): **Domains → Add domain**,
   cadastrar o domínio e criar no DNS os registros que o Resend mostrar
   (SPF/DKIM; DMARC recomendado). Aguardar o status **Verified**.
3. Criar uma API key nova no Resend (**API Keys → Create**, permissão de
   envio) e guardar só no cofre/ambiente — nunca em chat, commit ou arquivo.
4. Na Vercel (projeto do Universo → Settings → Environment Variables,
   Production): `RESEND_API_KEY` = chave nova;
   `EMAIL_FROM` = `Universo de Histórias <avisos@seudominio.com.br>`;
   `APP_URL` = URL pública final. Redeploy.
5. Conferir `GET /api/health` → `config.emailMode: "reader-ready"` e
   testar recuperação de senha para uma caixa que **não** seja a do dono
   da conta Resend. A partir daí o aviso de capítulo novo por e-mail liga
   sozinho, sem mudar código.

Nenhuma chave deve ser impressa em log, relatório ou commit. Se uma chave
vazar, revogar no Resend e gerar outra.
