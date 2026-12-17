# DESIGN.md — Sistema visual do Universo de Histórias

Identidade editorial literária (rework de 2026-12-17, aprovado por Murilo):
**tinta azul-marinho profunda, pergaminho quente e ouro antigo**, com acentos
teal, laranja queimado e vermelho profundo por contexto. A linguagem roxa
genérica anterior foi aposentada — nada de violeta/roxo como cor dominante.
A mesma linguagem vale para os badges (pins esmaltados em
`public/assets/badges/`), a moldura dourada e o banner biblioteca noturna.

**Fonte da verdade:** `src/index.css` (variáveis `--uh-*`).
**Uso no Tailwind:** cores `universo-*` em `tailwind.config.js`, ligadas às
variáveis em tripleto RGB — opacidade sem duplicar valor:
`bg-universo-fundo`, `bg-universo-superficie-alta/90`, `border-universo-painel`.

## Cores

### Superfícies (tinta, do mais profundo ao mais elevado)

| Token | Variável | Valor | Uso |
|---|---|---|---|
| `universo-profundo` | `--uh-profundo` | `#050d16` | Fundo externo do perfil |
| `universo-fundo` | `--uh-fundo` | `#0a1622` | Fundo padrão das páginas |
| `universo-veu` | `--uh-veu` | `#0b1a29` | Véu em gradiente sobre banner |
| `universo-superficie-baixa` | `--uh-superficie-baixa` | `#0e1e2e` | Itens dentro de painéis |
| `universo-painel` | `--uh-painel` | `#122636` | Painel principal do perfil |
| `universo-superficie` | `--uh-superficie` | `#132636` | Cartão/painel padrão |
| `universo-superficie-alta` | `--uh-superficie-alta` | `#183144` | Painel elevado do perfil |
| `universo-sobreposicao` | `--uh-sobreposicao` | `#040b13` | Fundo de modal (com opacidade) |

### Marca e texto

| Variável | Valor | Uso |
|---|---|---|
| `--uh-primaria` | `#c9973f` | Ouro antigo das ações principais |
| `--uh-primaria-hover` | `#e0b45c` | Hover da ação principal |
| `--uh-acento` | `#35b5a5` | Teal de destaque e foco |
| `--uh-acento-suave` | `#7fd1c0` | Teal de títulos, ícones e selos |
| `--uh-texto` | `#ede4d3` | Pergaminho — texto padrão |
| `--uh-texto-forte` | `#fbf6ea` | Pergaminho claro — texto em campos |
| `--uh-borda` | pergaminho 12% | Bordas de cartões e campos |
| `--uh-borda-forte` | pergaminho 20% | Bordas de botões secundários |

Acentos por contexto (classes Tailwind): ouro/âmbar para ação e conquista,
teal para destaque/foco/links, laranja queimado para calor e vitrine,
vermelho profundo (`rose`/`red`) para erro e romance. Botão primário é
`amber-600` com hover `amber-500` (contraste sobre tinta).

Regras: fundo de página é sempre `universo-fundo`; cartão sobre fundo é
`universo-superficie`; item dentro de cartão desce um nível
(`universo-superficie-baixa`) ou usa pergaminho translúcido. Cor nova só
entra se virar token aqui e em `index.css` — nada de hex solto em página.

> Resíduo histórico: a arte do tema "Observatório celeste"
> (`src/assets/profile-themes/`) e os ids internos `theme:cosmic`/
> `theme:nebula` mantêm a nomenclatura antiga; são itens colecionáveis e
> identificadores, não a identidade do site. Trocar a arte é decisão futura.

## Tipografia

- Títulos (`h1`, `h2`): `--uh-fonte-display` — **Fraunces** (serifada
  editorial literária, Google Fonts) com fallback Georgia.
- Interface: `--uh-fonte` — Inter com fallback de sistema.
- Leitura de capítulo: `--uh-fonte-leitura` — Fraunces/Georgia, corpo
  grande e entrelinha generosa.
- Rótulos de seção: caixa alta, `text-xs`/`text-sm`, tracking largo,
  teal suave ou ouro.

## Espaçamento, raio e sombra

- Espaçamento em escala de 4px: `--uh-espaco-1` … `--uh-espaco-16`.
- Raios: `--uh-raio-md` (0,75rem) botões/campos, `--uh-raio-lg` (1rem)
  cartões, `--uh-raio-xl` (1,5rem) painéis grandes, `--uh-raio-total` selos.
- Sombras: `--uh-sombra-painel`; `--uh-sombra-foco` (anel teal) para foco
  de campo. Foco visível é obrigatório.

## Movimento

- Durações: `--uh-duracao-rapida` (160ms) e `--uh-duracao-reveal` (700ms),
  curva `--uh-curva-suave`.
- Reveal de scroll: `.uh-reveal` + hook `useReveal`; conteúdo nunca nasce
  escondido.
- Fundo do hero: arte wuxia própria (`public/assets/hero-wuxia.webp`,
  espadachim/lua/bambu) com véu de tinta para legibilidade. O shader
  WebGL2 (`FundoNebulosa`) saiu do hero: as estrelas brigavam com a
  pintura a tinta.
- **`prefers-reduced-motion` sempre respeitado.**

## Camada wuxia (2026-12-17)

Sobre a base tinta/pergaminho/ouro, a assinatura wuxia do portfólio do
Murilo: pintura a tinta, espaço negativo, selo de carimbo.

- **Selo vermelho** (`--uh-selo` #b23a2e, classe `.uh-selo`): quadrado
  levemente rotacionado com o caractere 史 no logo (cabeçalho/rodapé);
  mesmo vermelho no selo "História de IA". Uso contido — acento de
  marca, nunca fundo de seção.
- **Divisor de pincelada** (`.uh-pincelada`): traço SVG próprio que
  afina nas pontas, entre seções da welcome.
- **Cartão pergaminho** (`.uh-pergaminho`): borda dupla sutil + textura
  de papel leve (ruído SVG inline, sem arquivo). Cards principais:
  StoryCard, passos e CTA da welcome.
- **Cosméticos wuxia na loja:** moldura Bambu e ameixeira (80 moedas),
  banner Pavilhão nas nuvens (90 moedas) — arte original processada em
  `public/assets/frames/` e `public/assets/banners/`.
- **Microcopy:** a vitrine do perfil virou **Pavilhão** ("Oficina do
  Pavilhão", "Criar meu pavilhão", "Editar pavilhão"). Moedas, XP, nível
  e nomes das conquistas seguem claros, sem jargão de cultivo.
