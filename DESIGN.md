# DESIGN.md — Atmosfera wuxia do Universo de Histórias

Identidade traduzida do portfólio de Murilo (portifoliomurilo.vercel.app):
não é decoração sobre um tema escuro, é **transformação de atmosfera**.
A camada anterior (tinta azul-marinho, ouro antigo, teal, cards
arredondados) foi aposentada em 2026-12-17 — julgamento do Murilo:
"só trocou umas palavras e colocou um fundo diferente".

**Fonte da verdade:** `src/index.css` (variáveis `--uh-*` e classes
`.uh-*`) + remapeamento das escalas do Tailwind em
`tailwind.config.js` (slate = tinta/papel, amber = vermelhão,
teal = cinza-tinta quieto), para nenhuma tela escapar do sistema.

## Paleta

| Cor | Valor | Uso |
|---|---|---|
| Papel | `#EFE9D8` / `#F3EFE2` | faixas claras, página de leitura |
| Preto-tinta quente esverdeado | `#12140F` / `#171913` | faixas escuras, texto sobre papel |
| Vermelhão | `#E8422E` | **única cor saturada, dose ≤5%**: palavra-mito, selo, CTA, estado ativo |
| Creme | `#F4EFE1` | texto sobre tinta |
| Taupe | `#D9D2BF` | faixa de transição |
| Cinza-tinta | `#6F6D64` | rótulos, metadados |
| Fio | 1px, creme 14–28% ou tinta 18–25% | toda separação |

Sem dourado relevante, sem teal, sem azul-marinho, sem roxo.

## Tipografia-assinatura

- Títulos: sans grande (Inter 800/900), tracking −0.03em, entrelinha
  < 1. **Uma palavra em serifada itálica vermelhão** (`.uh-mito`,
  Fraunces italic) no mesmo tamanho: a sans diz o fato; a serifada
  vermelha diz o mito.
- Eyebrows (`.uh-eyebrow`): caixa-alta minúscula, tracking 0.3em,
  com fio vermelho de 40px antes — "CAPÍTULO I — O LIMIAR".
- Numerais serifados itálicos (`.uh-numeral`): posição na lista,
  moedas, estatísticas, capítulos.
- Ideogramas gigantes como marca-d'água fantasma (`.uh-ideograma`),
  cada um com significado: 書 escrita (hero, leitura, pavilhão),
  開 aberto/publicado (arquivo, detalhe, card), 封 selado/rascunho,
  史 história (selo da marca), 寶 tesouro (loja).

## Estrutura

- Faixas full-bleed de corte seco: imagem → preto-tinta → papel →
  taupe. Sem gradiente de transição entre faixas.
- Cantos retos em tudo (raios zerados no Tailwind); só o círculo
  sobrevive (ensō, avatar, molduras).
- Sem sombras, sem vidro (backdrop-blur), sem brilho. Separação por
  fio 1px e vazio.
- Margens laterais ~7%, padding de seção 80–120px, assimetria,
  densidade baixa. Mobile primeiro.

## Componentes

- **Card de história sem caixa** (`StoryCard`): capa de canto reto
  deslocada, numeral serifado na calha, gênero em eyebrow, fio fino
  embaixo. Hover/foco/toque acende: capa escurece, 開 surge em
  vermelhão. Foco visível com contorno vermelhão; Enter/Espaço abre.
- **CTA ensō** (`.uh-enso`): círculo de fio fino que se preenche de
  vermelhão no hover/foco/toque. Movimento quieto e reativo — nada
  se move sozinho. `prefers-reduced-motion` respeitado.
- **Selo** (`.uh-selo`): quadrado vermelhão rotacionado −3°, caractere
  史 — logo, favicon e selo "História de IA".
- **Leitura** (`.uh-leitura` / `.uh-leitura-corpo`): página de papel
  claro, corpo serifado 18px/1.85; comentários voltam para a faixa
  de tinta ("À margem do capítulo").
- **Hero jianghu**: paisagem dessaturada em tela cheia
  (`hero-wuxia.webp` com `saturate(0.55)`), título gigante no terço
  inferior, eyebrow de capítulo com fio vermelho, 書 fantasma.
- Badges e cosméticos existentes permanecem com arte própria; só o
  entorno muda. Tema colecionável "Observatório celeste" e ids
  internos (`theme:cosmic`, `theme:nebula`) mantêm nome antigo — são
  item/identificador, não identidade do site.

## Vocabulário

Biblioteca = **arquivo**; autor = **artesão**; publicar = **tirar o
selo**; rascunho = **封 selada**; publicada = **開 aberta** (sempre
com rótulo textual acessível ao lado do ideograma); perfil =
**pavilhão**. Moedas, XP, nível e conquistas mantêm nomes claros.

## Contraste

Creme sobre tinta e tinta sobre papel passam AA com folga.
Vermelhão sobre tinta é acento grande (título/CTA), nunca texto
pequeno; sobre papel, texto pequeno em vermelhão usa o tom escuro
`#B02E1E`. Cinza-tinta sobre papel só em rótulos grandes/eyebrows;
corpo de texto usa `#3A3C33`/`#575B45`.

## Telas secundárias (2026-12-17)
Sobre 源, Contato 信, Apoiar 支, Fundadores 匠, Termos 律, 404 迷,
Manutenção 修 e Prévia seguem o mesmo sistema: faixa tinta com
eyebrow/título-mito/ideograma, faixa papel/taupe com itens numerados
sobre fio. Apoiar não pede dinheiro (sem meio de pagamento real);
Fundadores nomeia só o artesão real. Manutenção sem contagem
regressiva nem links externos não verificados.
