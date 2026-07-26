# Publicação do backend

O backend ativo do MVP é `server/`. O diretório `backend/` permanece como
legado e não deve ser usado para novos deploys.

## Render

Crie ou reconfigure um Web Service conectado a este repositório com:

- **Root directory:** `server`
- **Build command:** `npm ci`
- **Start command:** `npm start`
- **Health check:** `/api/health`

Configure as variáveis no painel do Render, nunca no Git:

- `MONGODB_URI`: URI de um cluster MongoDB Atlas exclusivo para o projeto.
- `JWT_SECRET`: segredo aleatório com pelo menos 32 caracteres.
- `CLIENT_ORIGIN`: `https://universohistorias.netlify.app` (adicione
  `http://localhost:5173` separado por vírgula quando necessário).

Depois de publicar, defina `VITE_API_URL` no Netlify com a URL HTTPS do novo
serviço e dispare novo deploy do frontend. Valide em
`<URL_DA_API>/api/health`; a resposta deve indicar `status: "ok"` e
`database: "connected"`.

## Segurança

Não use uma URI, senha, token ou segredo de desenvolvimento em produção. Crie
um usuário MongoDB com acesso apenas ao banco `universo-historias` e permita
acesso de rede pelo Render conforme a política do Atlas.
