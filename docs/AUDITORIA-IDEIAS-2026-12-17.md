# Auditoria de ideias × código — Universo de Histórias (2026-12-17)

Comparação entre os documentos de ideias do projeto e o código real em `src/`,
`server/` (backend vivo, montado por `api/index.js`) e `backend/` (cópia antiga,
não usada em produção). Estados usados:

- **Ligado** — implementado e alcançável pelo usuário no fluxo atual.
- **Órfão** — código existe, mas nada no fluxo atual o alcança.
- **Parcial** — existe uma parte (só backend, só visual, ou sem a regra que dá sentido).
- **Ausente** — não foi encontrado no código.

Documentos auditados: `docs/PROFILE_GAMIFICATION.md`, `docs/VISUAL_REDESIGN.md`,
`docs/UI_AUDIT.md`, `Sistema_de_Personalizacao_Galaxia_de_Historias.md`,
`progresso.md`, `referencia.md` (este último é registro histórico da fase
localStorage; tratado como contexto).

## Veredito em uma frase

A ideia central — perfil como vitrine gamificada — **já tem esqueleto real e
ligado** (perfil unificado com camadas, inventário, loja com moedas, nível
calculado, vitrines), mas a gamificação ainda não tem **regras de conquista**:
badges nunca são concedidos, XP não persiste, e várias funções sociais existem
só no backend (comentários, seguir, curtir) sem nenhuma tela que as use. O
coração leitura/autoria funciona ponta a ponta na API, com lacunas de produto
(sem rascunho na tela de criação, sem comentários visíveis, favoritos
desconectados entre telas).

---

## 1. `docs/PROFILE_GAMIFICATION.md`

| Ideia | Estado | Evidência |
|---|---|---|
| Regra de camadas (identidade, tema, moldura, vitrine, conteúdo social) | **Ligado** | `src/pages/Profile.tsx` renderiza banner/avatar pessoais, tema nas laterais, moldura sobre o avatar, painel "Camadas equipadas"; modelo em `server/models/User.js` (`profile.inventory`, `profile.equipped`) |
| Foto/banner pessoais separados dos itens da loja | **Ligado** | `profile.avatar`/`backgroundImage` fora do inventário (`server/models/User.js`); edição em `Profile.tsx` via `PUT /users/profile` |
| Tema como cenário externo/fallback, sem substituir banner | **Ligado** | `Profile.tsx`: tema `theme:nebula` aplica arte nas laterais; banner pessoal continua por cima |
| Moldura ao redor do avatar | **Ligado** | `frameStyle` em `Profile.tsx` (`frame:aurora`, `frame:gold`) |
| Perfil-comunidade: nível, atividade, vitrine, citação, conquistas, resumo, camadas | **Ligado** (visual) | Seções em `Profile.tsx`: "Atividade literária recente", citação favorita, badges, "Resumo", "Camadas equipadas" |
| Observatório Celeste, tema com arte original local | **Ligado** | `src/assets/profile-themes/observatorio-celeste.png`, item `theme:nebula` (35 moedas) em `src/pages/CustomizationShop.tsx` e catálogo em `server/routes/users.js` |
| +5 moedas por capítulo lido pela primeira vez, idempotente | **Ligado** | `POST /stories/:id/chapters/:chapterId/read` (`server/routes/stories.js`) usa `economy.readChapters` como trava; `ChapterReader.tsx` exibe o aviso de moedas |
| 100 moedas iniciais no cadastro | **Ligado** | `economy.coins` default 100 em `server/models/User.js` |
| Moedas por avaliação útil, sequência de leitura, capítulo publicado, eventos | **Ausente** | Nenhuma concessão além da leitura; sem streak no modelo nem nas rotas |
| Vitrine de obras próprias (fixar até 5) | **Parcial** | Perfil lista obras do autor e `profile.showcases` guarda a ordem dos blocos, mas não há fixar/escolher obras específicas |
| Vitrine de leituras recentes | **Parcial** | Backend grava `economy.recentReads` (até 6) a cada leitura; o perfil não exibe essa lista como vitrine |
| Citações favoritas vinculadas a história/autor | **Parcial** | `profile.favoriteQuote {text, source}` é texto livre editável; sem vínculo real com história/capítulo |
| Conquistas: seleção de badges raras | **Parcial** | `profile.selectedBadges` exibido no perfil (até 4), mas **nada concede badges** — sem regra, sem rota, sem tela de seleção |
| Progresso de autor (capítulo atual, palavras, meta) | **Ausente** | Sem campos de meta/palavras no modelo de história ou usuário |
| Nível por XP de leitura/avaliações/publicação | **Parcial** | Nível calculado na tela a partir de `stats.storiesRead` + `storiesCreated` (`Profile.tsx`); XP não persiste, avaliação não entra na conta — exatamente a limitação que o próprio documento reconhece |
| Badges verificáveis por gênero/escrita/eventos/comunidade | **Ausente** | `profile.badges` existe no schema e nunca é preenchido |
| Títulos cosméticos equipáveis | **Parcial** | `profile.title` editável como texto livre; não é item de inventário nem desbloqueável |
| Loja sem dinheiro real, moedas, custo/propriedade/equipado persistidos | **Ligado** | `CustomizationShop.tsx` (rota `/customization`) + `POST /users/profile/customization/purchase` e `/equip` com validação de saldo e propriedade |
| Fundos de autores/parcerias por conquista, nunca URL externa | **Ausente** | Catálogo fixo de 6 itens no código; sem concessão administrativa nem itens de autor |

## 2. `docs/VISUAL_REDESIGN.md`

| Item | Estado | Evidência |
|---|---|---|
| Inventário cosmético (fundo, moldura, vitrine, badges, tema) | **Parcial** | Tema/moldura/vitrine existem como itens; fundo é banner pessoal (não item) e badges não são itens |
| Loja como catálogo/inventário antes de pagamento | **Ligado** | `CustomizationShop.tsx`; nenhum pagamento real, como planejado |
| Sprint A — acesso/cadastro conectado à API | **Ligado** | `src/pages/Login.tsx` + `server/routes/auth.js` (refeito em 2026-12-16, com recuperação de senha) |
| Sprint A — Header, navegação mobile e rodapé novos | **Ligado** | `src/components/Header.tsx` (menu mobile), `Footer.tsx` |
| Sprint A — Home editorial: hero, continuar lendo, destaques, coleções | **Parcial** | `src/pages/Home.tsx` tem busca, "Histórias recentes" e "Em alta"; **sem "continuar lendo"** (embora `recentReads` exista no backend) e sem coleções |
| Sprint A — tokens reutilizáveis de superfície/borda/tipografia | **Parcial** | `src/index.css` tem só 2 variáveis (`--bg-color`, `--accent-color`); o resto é cor fixa repetida nas páginas (`#080b1c`, `#111a2d`…) |
| Sprint B — perfis autor/leitor unificados e responsivos | **Ligado** | Uma página `Profile.tsx` para `/profile/author/:id` e `/profile/reader/:id` |
| Sprint B — persistência de avatar, bio e tema na API | **Ligado** | `PUT /users/profile` com campos permitidos (`server/routes/users.js`) |
| Sprint B — banner, moldura, badges e vitrines fixadas | **Parcial** | Banner/moldura/vitrines sim; badges só exibição vazia (nunca concedidos) |
| Sprint B — painel de edição sem dados mockados | **Ligado** | Edição em `Profile.tsx` grava via API |
| Sprint C — inventário, equipados e catálogo no backend | **Ligado** | `server/models/User.js` + rotas de compra/equipar |
| Sprint C — catálogo com prévia antes de equipar | **Parcial** | Loja mostra gradiente/arte do item; não há prévia aplicada ao perfil antes de equipar |
| Sprint C — itens de fundador como concessão administrativa | **Ausente** | `src/pages/Founders.tsx` é página honesta de "mural não inaugurado"; nenhuma concessão de itens existe |
| Sprint C — pagamentos em sprint própria | **Ausente** (por decisão) | Correto não existir ainda |
| Sprint D — cards e entradas de descoberta/leitura modernizados | **Ligado** | `StoryCard.tsx`, `Home.tsx`, `StoryDetail.tsx` no sistema novo |
| Sprint D — criação de história no mesmo sistema visual | **Ligado** | `src/pages/NewStory.tsx` |
| Sprint D — modernizar detalhe, capítulos e edição | **Parcial** | Detalhe e leitor estão no sistema novo e funcionais; edição (`EditStory.tsx`) existe, mas sem excluir história nem trocar status pela tela |
| Sprint D — estados vazios/carregamento/erros coerentes | **Parcial** | Home/busca/detalhe têm estados; leitor e perfil ainda têm telas de espera simples |
| Regra: sem dados fictícios em fluxos reais | **Parcial** | Fluxos novos usam API, mas restam mocks órfãos (`src/data/stories.ts`, `authors.ts`) e a tela de favoritos lê localStorage (ver §5) |

## 3. `docs/UI_AUDIT.md` (julho de 2026)

| Problema/decisão | Estado hoje | Evidência |
|---|---|---|
| CSS global de demo deformando páginas | **Resolvido** | `src/index.css` enxuto (28 linhas), páginas com layout próprio |
| Dois sistemas visuais concorrentes | **Parcial** | Páginas ligadas usam o sistema novo; páginas órfãs antigas continuam no repo (`AuthorProfile.tsx`, `ReaderProfile.tsx`, `Authors.tsx`, `Home_new.tsx`) |
| Dois contratos de dados (mock/localStorage × API) | **Parcial** | Persiste: `Favorites.tsx` e `interactionService.ts` leem localStorage enquanto detalhe/leitor usam API — favorito marcado no detalhe **não aparece** na tela de favoritos |
| Cards/navegação/estados vazios sem linguagem comum | **Parcial** | Melhorou nas telas ligadas; favoritos e páginas antigas destoam |
| P0 Header/Footer/Home/Welcome coerentes | **Ligado** | Rotas em `src/App.tsx` |
| P0 Perfis vitrine Steam | **Ligado** (visual) | `Profile.tsx` |
| P1 Detalhe, leitor e criação | **Ligado** com lacunas | Ver §5 |
| P1 Busca, categorias e favoritos | **Parcial** | Busca com gênero/ordenação e `Category.tsx` ligados; favoritos quebrado entre contratos |
| P2 Apoio, fundadores e loja | **Parcial** | `Support.tsx`, `Founders.tsx`, loja real; fundadores sem concessões |

## 4. `Sistema_de_Personalizacao_Galaxia_de_Historias.md`

| Ideia | Estado | Evidência |
|---|---|---|
| 1. Temas de perfil (Noite Estelar, Crepúsculo, Neon) via CSS variables | **Parcial** | Existem 2 temas equipáveis (`theme:cosmic`, `theme:nebula`/Observatório) que mudam o cenário do perfil; não são os três temas nomeados, não mudam tipografia e não usam o sistema de variáveis do documento. `ThemeContext.tsx`/`ThemeSelector.tsx` antigos estão órfãos |
| 2. Badges e títulos por marcos (Autor Estreante, Mil Leitores, Mentor) + eventos | **Ausente** | Nenhuma regra de concessão; título é texto livre |
| 3. Planetas e Constelações (história = planeta, brilho por popularidade, hover com link) | **Ausente** | Só existe `src/assets/icons/constellation.svg` sem uso no perfil; nenhuma visualização de constelação |
| 4. Música de fundo premium no perfil | **Ausente** | Nenhum player/áudio no código ligado |
| 5. Vitrine de destaques (até 3 itens: obras, citações, obras admiradas) | **Parcial** | Blocos de vitrine existem, mas sem escolher itens específicos nem destacar obra de outro autor |
| 6. Banner animado, molduras dinâmicas, fonte customizável, stickers | **Ausente** | Moldura estática existe; o resto não |
| 7. Moeda "Estrelas" por engajamento + pacotes Pix/cartão | **Parcial** | Moeda existe (moedas de leitura, ganho só por leitura, gasto na loja); compra com dinheiro real ausente — corretamente, para esta fase |
| Prioridades 1–7 do documento | — | 1 e 3 parcialmente feitas; 2, 4, 5 ausentes; 6 parcial; 7 ausente |

## 5. `progresso.md` e `referencia.md` (fase localStorage → backend)

Os dois documentos descrevem a fase em que tudo era mock/localStorage e marcam
quase tudo como "100%". Contra o código atual, o que sobreviveu ligado, o que
virou órfão e o que nunca migrou:

**Ligado hoje (via API):**
- Home/descoberta, busca, categorias (`Home.tsx`, `SearchResults.tsx`, `Category.tsx`)
- Leitor de capítulos com anterior/próximo e progresso local (`ChapterReader.tsx`)
- Detalhe da história com sumário, continuar leitura, favoritar e compartilhar (`StoryDetail.tsx`)
- Criar e editar história com capítulos (`NewStory.tsx`, `EditStory.tsx`, rotas em `server/routes/stories.js`)
- Autenticação real JWT com recuperação de senha (`server/routes/auth.js`) — Sprint 7.3 do `progresso.md`, feita (sem OAuth Google/GitHub)
- Backend Node/Express + MongoDB — Sprint 7.1/7.2, feita
- Analytics GA (`src/Analytics.ts`, ligado em `main.tsx`) — Sprint 8.4, feita
- Skeleton loading (`src/components/Skeleton.tsx`), animações Framer Motion nas telas que o usam

**Implementado mas órfão / não ligado:**
- Comentários por capítulo e parágrafo: modelo e rota existem (`commentSchema` com `paragraphIndex`, `POST /stories/:id/comments`, avaliação embutida), mas **nenhuma tela ligada exibe ou envia comentários**. O `ParagraphModal.tsx` e o `interactionService.ts` da fase localStorage estão órfãos.
- Seguir autor: rota `POST /users/:id/follow` e campos `followers/following` existem; **nenhum botão Seguir** no perfil atual.
- Curtir história: rota `POST /stories/:id/like` existe; nenhuma tela ligada chama.
- Avaliações: média exibida no detalhe, mas não há como avaliar pela interface (a avaliação só entraria via comentário, que não tem tela).
- Perfis antigos `AuthorProfile.tsx`/`ReaderProfile.tsx`, `Authors.tsx` (sem rota), `BadgeModal.tsx`, `ThemeSelector.tsx`, `UploadStory.tsx`, `Modal_temp.tsx`, `Home_new.tsx`, hooks `useAuthors/useReaders/useTodos`, dados mock `src/data/*`: código morto da fase anterior.
- `backend/` inteiro: cópia antiga do servidor, divergente de `server/`; produção usa `api/index.js` → `server/`. Manter os dois é risco de editar o lugar errado.
- Dark mode: `DarkModeContext.tsx` ainda é importado por telas antigas; o produto atual é dark fixo (alternador removido em 2026-12-16).

**Parcial / quebrado entre contratos:**
- Favoritos: detalhe grava via API (`POST /stories/:id/favorite`), mas `Favorites.tsx` lê IDs numéricos do localStorage (`interactionService.getFavorites(): number[]`) contra IDs string da API — na prática, a tela de favoritos não reflete os favoritos reais.
- "Em alta": seção existe na Home, mas ordena a mesma lista recente (sem usar `views`/`popularity` de forma distinta).
- Recomendações por gênero/popularidade: não há seção de recomendadas no detalhe atual.
- Criação: publica direto (`status: "published"` fixo na tela); sem salvar rascunho, sem capa por upload (campo `image` é URL e a tela não oferece), sem excluir história pela interface (rota DELETE existe).
- Leitor: sem comentários, sem ajuste de fonte/espaçamento, sem modo imersivo — itens que o `referencia.md` listava como feitos na fase mock e não migraram.

**Ausente (planejado e nunca feito):**
- Notificações (comentário, seguidor, novo capítulo) — Sprint 7.5
- Upload de imagens para capas — Sprint 7.4
- OAuth Google/GitHub
- PWA/offline, SEO dinâmico/sitemap (há meta/OG estático no `index.html`)
- Testes automatizados além de `server/validation/storyPayload.test.js`
- Ranking de autores, estatísticas do leitor, trilhas sonoras, ilustrações no texto, tradução, IA assistida (fases 4–6 do `referencia.md` / Sprint 9 do `progresso.md`)

---

## O que já existe e pode ser aproveitado imediatamente

1. **Backend social pronto esperando tela**: comentários (capítulo e parágrafo,
   com avaliação), seguir, curtir e favoritar já têm modelo e rota em
   `server/routes/stories.js` e `users.js`. Ligar a interface é trabalho de
   front, não de arquitetura.
2. **Economia funcionando**: moedas iniciais, ganho idempotente por leitura,
   loja com compra/equipar validados no servidor e inventário persistido.
   Falta só dar mais fontes e mais itens.
3. **Perfil-vitrine montado**: camadas, banner, moldura, tema com arte própria,
   citação, nível e painel de edição — a vitrine existe; falta conteúdo para
   ela mostrar (badges concedidos, leituras recentes, obras fixadas).
4. **Dados já coletados e não exibidos**: `economy.recentReads` (continuar
   lendo), `stats`, `views`, `ratings`, `followers/following`.
5. **Leitura/autoria ponta a ponta**: publicar, editar, sumário, continuar
   leitura e progresso já funcionam contra a API real.
6. **Catálogo extensível**: adicionar item à loja é uma linha no catálogo do
   servidor + uma no front; o padrão de arte local do Observatório Celeste
   está estabelecido.

## Ordem recomendada de retomada

Esforço relativo: **P** = horas, **M** = dias, **G** = semana(s), para uma
pessoa trabalhando com IA, sem contar testes com usuários reais.

### (a) Essencial para lançar com escritores

1. **Consertar favoritos** para ler da API (hoje a tela não reflete o que o
   detalhe marca). **P** — é bug visível no primeiro uso.
2. **Comentários na tela** (capítulo primeiro; parágrafo depois, se sobrar
   fôlego) usando a rota que já existe, com avaliação junto. **M** — é o
   retorno que segura autor na plataforma.
3. **Botão seguir autor** no perfil + contadores. **P** — rota pronta.
4. **Rascunho e excluir na autoria**: salvar como draft, publicar quando
   pronto, excluir pela tela. **P–M** — autor não publica texto inacabado
   sem rede de segurança.
5. **Capa da história**: upload ou, no mínimo, campo de URL com prévia e
   capas geradas por gênero como padrão. **P** (URL/prévia) a **M** (upload
   com armazenamento).
6. **"Continuar lendo" na Home** a partir de `recentReads`. **P** — dado já
   existe.
7. **Limpeza do código morto** (`backend/`, páginas/componentes órfãos, mocks)
   para ninguém editar o lugar errado. **P** — fazer antes de crescer.
8. **Histórias-semente + conta de autor do Murilo** e teste do fluxo completo
   em celular real. **P** — sem conteúdo, nenhuma das telas acima se prova.

### (b) Diferencial gamificado (o que separa do Wattpad)

9. **Regras de badge** simples e verificáveis (primeira história, primeiro
   capítulo lido, 10 capítulos, primeiro comentário, primeira citação) com
   concessão no backend e seleção no perfil. **M** — destrava a vitrine de
   conquistas que hoje é enfeite vazio.
10. **XP persistido** somando leitura, publicação e comentário, com nível
    derivado no servidor. **P–M** — reaproveita os eventos que já existem.
11. **Mais fontes de moeda idempotentes**: capítulo publicado, comentário
    recebido, sequência de dias lendo. **P** cada uma, sobre o padrão atual.
12. **Vitrine de verdade**: fixar obras escolhidas, exibir leituras recentes,
    citação vinculada à obra. **M**.
13. **Mais itens e temas no catálogo** (os três temas nomeados no documento
    Galáxia são um bom roteiro), com prévia no perfil antes de equipar. **P**
    por item.
14. **Constelação do autor** em SVG: cada história um planeta, brilho por
    leituras, hover com título/link. **M–G** — é a peça-assinatura visual;
    fazer depois que houver histórias reais para brilhar.

### (c) Premium / futuro (só com comunidade ativa)

15. Notificações (novo capítulo de quem sigo, comentário, seguidor). **M–G**
    — vira essencial assim que houver leitores recorrentes; antes disso é
    infraestrutura sem audiência.
16. Música de fundo no perfil, banner animado, molduras dinâmicas, fonte
    customizável, stickers. **M** cada bloco — cosmético premium clássico.
17. Pagamentos (Pix/cartão) para pacotes de moeda/itens, com regras de
    reembolso e política de itens digitais. **G** — só depois de provar que
    alguém quer comprar; a loja atual já valida o desejo sem dinheiro real.
18. Itens de fundador/autores parceiros como concessão verificada. **P–M**
    tecnicamente; depende de critério público, não de código.
19. PWA, SEO dinâmico, ranking de autores, estatísticas do leitor, tradução,
    IA assistida. **M–G** cada — nenhum bloqueia o lançamento.

## Resumo honesto

Não falta ideia nem esqueleto: falta **ligar o que já existe** (comentários,
seguir, favoritos, continuar lendo) e **dar regras ao jogo** (badges, XP,
fontes de moeda). Com o bloco (a) feito, a plataforma lança com escritores de
verdade; o bloco (b) é o que transforma o perfil na vitrine que os documentos
prometem; o bloco (c) só faz sentido com gente dentro.
