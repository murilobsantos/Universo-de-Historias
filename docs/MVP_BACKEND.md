# MVP de backend — Universo de Histórias

## Decisão de escopo

O repositório contém duas implementações de backend (`backend/` e `server/`).
Não vamos evoluir as duas. O MVP deve consolidar a API em **`server/`** e tratar
`backend/` como código legado até uma migração deliberada.

## Primeiro lançamento

1. Cadastro e login com senha protegida por hash.
2. Perfil de leitor e autor.
3. Criação, edição e publicação de história.
4. Capítulos associados a uma história publicada.
5. Leitura pública de histórias e capítulos.

Comentários, seguidores, notificações, recomendações e WebRTC ficam fora do
primeiro lançamento.

## Modelo mínimo

- `User`: id, nome de exibição, e-mail, senhaHash, papel, criadoEm.
- `Story`: id, autorId, título, resumo, status, capaUrl, criadoEm, publicadoEm.
- `Chapter`: id, storyId, número, título, conteúdo, publicadoEm.

## Contrato HTTP inicial

- `POST /auth/register`
- `POST /auth/login`
- `GET /stories`
- `GET /stories/:id`
- `POST /stories` (autenticado)
- `PATCH /stories/:id` (autor)
- `POST /stories/:id/chapters` (autor)
- `GET /stories/:id/chapters/:chapterId`

## Segurança e operação

- Configuração somente por `.env`; nunca versionar esse arquivo.
- Manter `server/.env.example` sem valores reais.
- Validar entrada em todas as rotas e aplicar autorização por autor da história.
- Antes de publicar, escolher um único banco gerenciado e registrar as variáveis
  necessárias no provedor, não no repositório.

## Próxima sprint

Remover o código duplicado não utilizado após mapear quais rotas do frontend
realmente consomem a API de `server/`, e então implementar registro/login e
leitura de histórias com testes básicos.
