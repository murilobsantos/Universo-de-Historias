# Gamificação — badges, XP e moedas

Fonte única de catálogo e valores: `shared/gamification.json` (importado pelo
front em `src/gamification.ts` e pelo backend em `server/gamification.js`;
também exposto em `GET /api/users/gamification/catalog`). As regras de
concessão vivem só no backend (`server/gamification.js` + rotas); o front
apenas exibe o que o servidor concede.

## Badges (conquistas)

| Ícone | Badge | Regra de concessão |
|---|---|---|
| 📚 | Primeira história (`primeira-historia`) | Primeira obra com status publicado. |
| ✍️ | Primeiro capítulo (`primeiro-capitulo`) | Primeiro capítulo de uma obra publicada. |
| 📖 | Leitor assíduo (`leitor-assiduo`) | 10 capítulos lidos pela primeira vez. |
| 💬 | Primeiro comentário (`primeiro-comentario`) | Primeiro comentário em obra/capítulo de outra pessoa. |
| 👥 | Primeiro seguidor (`primeiro-seguidor`) | Primeiro seguidor recebido (não revoga ao perder). |
| 🪙 | Cofre cheio (`cofre-cheio`) | 100 moedas **ganhas** acumuladas (`lifetimeCoinsEarned`). |

Ajuste à realidade do código: o cadastro já entrega 100 moedas iniciais,
então "100 moedas acumuladas" conta só o que foi **ganho** jogando — as
iniciais não contam e gastar na loja não desconta do acumulado.

Concessão é idempotente: badge já conquistado nunca duplica, e os primeiros
badges entram automaticamente na vitrine. O dono escolhe até **4** para
exibir em "Editar perfil" (`profile.selectedBadges`); o backend rejeita
badge não conquistado, repetido ou acima do limite.

## XP e nível

XP persiste em `user.gamification.xp`. Nível é derivado no servidor e
entregue pronto no perfil (`gamification: { xp, level, xpToNextLevel,
progressPercent, badges, selectedBadges }`, também no perfil público).

Curva: XP total para o nível L = `100 × (L − 1)²`
(nível 2 = 100 XP, 3 = 400, 4 = 900, 5 = 1600).

| Ação | XP | Moedas | Idempotência |
|---|---|---|---|
| Ler capítulo pela primeira vez | +10 | +5 | Uma vez por capítulo (`read:<obra>:<capítulo>` + `economy.readChapters`) |
| Comentar | +5 | — | Uma vez por capítulo comentado (ou pela obra) |
| Publicar história | +20 | — | Uma vez por obra |
| Publicar capítulo | +25 | +10 | Uma vez por capítulo; moedas com teto de 50/dia |
| Receber comentário | — | +3 | Uma vez por comentarista/obra; teto compartilhado de 30/dia |
| Receber avaliação (com comentário) | — | +2 | Uma vez por avaliador/obra; mesmo teto de 30/dia |

## Travas anti-farm

- **Livro de eventos** (`gamification.awardedEvents`): cada chave de
  recompensa só paga uma vez, para sempre. Editar, despublicar e republicar,
  reler ou recomentar não pagam de novo; apagar e recriar capítulo com o
  mesmo id também não.
- **Tetos diários de moedas** (dia em UTC): publicar capítulos rende no
  máximo 50 moedas/dia; comentários/avaliações recebidos, 30 moedas/dia
  somados. Ao bater o teto, o evento é consumido (não dá para "guardar" a
  ação para cobrar no dia seguinte); o XP, quando existe, é integral.
- **Sem auto-recompensa**: ler ou comentar a própria obra não rende
  XP/moedas/badge para ninguém.
- **Leitura validada**: `POST /stories/:id/chapters/:chapterId/read` exige
  obra publicada e capítulo existente (ids inventados retornam 404).
- Leituras anteriores a esta versão (já em `economy.readChapters`) não
  pagam de novo; usuários antigos começam com XP 0, sem retroativo.

## Pendências conhecidas

- Sem retroativo de XP/badges para atividade anterior ao lançamento
  (exigiria varredura de histórias/comentários/seguidores existentes).
- Concessões usam ler-modificar-salvar no documento do usuário, como o
  restante da economia atual; requisições simultâneas do mesmo usuário
  podem disputar o documento (aceitável nesta escala).
- Notificação de "nova conquista" aparece no leitor de capítulo; publicar
  e comentar retornam `gamification.newBadges` na resposta, mas as telas
  ainda não exibem esse aviso.
