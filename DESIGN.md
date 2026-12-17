# DESIGN.md — Sistema visual do Universo de Histórias

Tokens próprios do projeto, extraídos das cores que a interface já usava
(tema escuro roxo/ciano). Nenhum valor veio de marca de terceiros: a
consolidação só nomeou e centralizou o que já estava repetido no código
(a auditoria de 2026-12-17 apontou 2 variáveis e cores fixas espalhadas;
`#080b1c` sozinho aparecia 28 vezes).

**Fonte da verdade:** `src/index.css` (variáveis `--uh-*`).
**Uso no Tailwind:** cores `universo-*` em `tailwind.config.js`, ligadas às
variáveis em tripleto RGB — isso permite opacidade sem duplicar valor:
`bg-universo-fundo`, `bg-universo-superficie-alta/90`, `border-universo-painel`.

## Cores

### Superfícies (do mais profundo ao mais elevado)

| Token | Variável | Valor | Uso |
|---|---|---|---|
| `universo-profundo` | `--uh-profundo` | `#060917` | Fundo externo do perfil |
| `universo-fundo` | `--uh-fundo` | `#080b1c` | Fundo padrão das páginas |
| `universo-veu` | `--uh-veu` | `#090d1b` | Véu em gradiente sobre banner |
| `universo-superficie-baixa` | `--uh-superficie-baixa` | `#0b1324` | Itens dentro de painéis |
| `universo-painel` | `--uh-painel` | `#10182a` | Painel principal do perfil |
| `universo-superficie` | `--uh-superficie` | `#111a2d` | Cartão/painel padrão |
| `universo-superficie-alta` | `--uh-superficie-alta` | `#121c30` | Painel elevado do perfil |
| `universo-sobreposicao` | `--uh-sobreposicao` | `#050815` | Fundo de modal (com opacidade) |

### Marca e texto

| Variável | Valor | Uso |
|---|---|---|
| `--uh-primaria` | `#8b5cf6` | Violeta das ações principais (equivale a `violet-500`) |
| `--uh-primaria-hover` | `#a78bfa` | Hover da ação principal (`violet-400`) |
| `--uh-acento` | `#22d3ee` | Ciano de destaque e foco (`cyan-400`) |
| `--uh-acento-suave` | `#67e8f9` | Ciano de títulos, ícones e selos (`cyan-300`) |
| `--uh-texto` | `#e5e7eb` | Texto padrão |
| `--uh-texto-forte` | `#f8fafc` | Texto em campos |
| `--uh-borda` | branco 10% | Bordas de cartões e campos |
| `--uh-borda-forte` | branco 15% | Bordas de botões secundários |

Regras: fundo de página é sempre `universo-fundo`; cartão sobre fundo é
`universo-superficie`; item dentro de cartão desce um nível
(`universo-superficie-baixa`) ou usa branco translúcido. Cor nova só entra
se virar token aqui e em `index.css` — nada de hex solto em página.

> Restam hex únicos de gradientes decorativos (ex.: `#121a2d`, `#11173a`),
> quase-duplicados das superfícies. Não foram migrados para não mudar o
> visual; unificar é decisão visual futura, não refatoração silenciosa.

## Tipografia

- Interface: `--uh-fonte` — Inter com fallback de sistema.
- Leitura de capítulo: `--uh-fonte-leitura` — serifada (Georgia), corpo
  grande e entrelinha generosa; é a única área serifada do produto.
- Títulos: peso 800–900 (`font-black`), `tracking-tight`.
- Rótulos de seção: caixa alta, `text-xs`/`text-sm`, `tracking-[.22em]`,
  ciano suave.

## Espaçamento, raio e sombra

- Espaçamento em escala de 4px: `--uh-espaco-1` … `--uh-espaco-16`
  (0,25rem a 4rem), alinhado à escala padrão do Tailwind.
- Raios: `--uh-raio-md` (0,75rem) botões/campos, `--uh-raio-lg` (1rem)
  cartões, `--uh-raio-xl` (1,5rem) painéis grandes, `--uh-raio-total` selos.
- Sombras: `--uh-sombra-painel` para painéis elevados;
  `--uh-sombra-foco` (anel ciano) para foco de campo. Foco visível é
  obrigatório — nunca remover outline sem substituir.

## Movimento

- Durações: `--uh-duracao-rapida` (160ms, hover) e
  `--uh-duracao-reveal` (700ms, entrada ao rolar), curva
  `--uh-curva-suave`.
- Reveal de scroll: classe `.uh-reveal` + hook `useReveal`
  (IntersectionObserver, sem biblioteca). O conteúdo nunca nasce escondido
  no HTML: só some depois que o JS confirma que vai animar.
- Fundo do hero: shader WebGL2 próprio (`FundoNebulosa`) sobre gradiente
  CSS de fallback; pausa fora da tela e com aba oculta.
- **`prefers-reduced-motion` sempre respeitado**: sem reveal, sem parallax,
  shader vira quadro estático único.

## Como adicionar um token

1. Defina a variável `--uh-*` em `src/index.css` (cor em tripleto RGB +
   versão `rgb()`).
2. Se for cor de utilitário, exponha em `tailwind.config.js` como
   `universo-<nome>: 'rgb(var(--uh-<nome>-rgb) / <alpha-value>)'`.
3. Documente aqui com valor e uso. Sem passo 3, o token não existe.
