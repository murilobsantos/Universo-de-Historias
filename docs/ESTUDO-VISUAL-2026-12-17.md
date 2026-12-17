# Estudo visual — Scrolltide, Refero Styles e Scroll Shaders (2026-12-17)

Avaliação de três referências de mercado para o visual do Universo de
Histórias, com o que foi aproveitado **como técnica** (código e arte
próprios) e o que foi descartado. Nenhuma compra foi feita, nenhum código,
template, token de marca ou shader de terceiros foi copiado.

## O que cada site oferece

### Scrolltide (scrolltide.co)

- **Oferta:** templates prontos de páginas com scroll animado
  (GSAP/Three.js/Lenis), vendidos por template; também uma skill gratuita
  no GitHub com 9 starters.
- **Licença:** os templates são copyright deles; a licença permite usar em
  site próprio ou de cliente, mas não republicar como template.
- **Leitura para o Universo:** o efeito desejado (hero vivo + momento de
  scroll) não exige template nem biblioteca pesada. GSAP/Three.js/Lenis
  somariam peso e uma linguagem visual genérica de "landing animada" a um
  produto cujo centro é leitura. A técnica por trás — revelar conteúdo ao
  rolar e parallax leve — é padrão aberto e foi implementada com
  IntersectionObserver + CSS, sem dependência nova.

### Refero Styles (styles.refero.design)

- **Oferta:** biblioteca gratuita que extrai design systems de produtos
  reais e os entrega em `DESIGN.md` com tokens (cores, tipografia,
  espaçamento).
- **Licença:** não declarada. Sem licença explícita, os tokens extraídos
  são **referência visual apenas** — copiar tokens de marca de outro
  produto seria apropriar-se da identidade dele e ainda destoaria da nossa.
- **Leitura para o Universo:** o formato é a lição, não os valores. A
  auditoria de 2026-12-17 já tinha apontado o problema real: tokens quase
  inexistentes (`index.css` com 2 variáveis, `#080b1c` repetido 28 vezes).
  Criamos o `DESIGN.md` **do Universo**, com os valores que a interface já
  usava, variáveis `--uh-*` em `index.css` e cores `universo-*` no
  Tailwind; 44 classes de cor fixa foram migradas sem mudar o visual.

### Scroll Shaders (scrollshaders.com)

- **Oferta:** shaders WebGL de fundo em loop, por assinatura
  (a partir de US$ 29/mês), código atrás de paywall.
- **Licença:** uso mediante assinatura; o código não é nosso e some se a
  assinatura acabar.
- **Leitura para o Universo:** fundo animado combina com a identidade
  ("universo", constelações), mas pagar mensalidade por um fundo é
  desproporcional para um produto pré-lançamento sem receita. Escrevemos
  um fragment shader original (`src/components/FundoNebulosa.tsx`):
  nebulosa violeta/ciano com deformação de domínio + dois planos de
  estrelas, nas cores dos nossos tokens, com pausa fora da tela/aba
  oculta, respeito a `prefers-reduced-motion`, fallback em gradiente CSS
  e resolução reduzida para celular. Quadro renderizado do shader em
  `docs/screenshots/nebulosa-hero-shader.png` (compilado e desenhado
  headless via Mesa/Xvfb; a página completa ainda precisa de conferência
  visual em navegador/celular reais).

## Aproveitado × descartado

| Técnica | Origem da ideia | Como entrou | Custo |
|---|---|---|---|
| Fundo shader em loop no hero | Scroll Shaders | Shader WebGL2 original, ~120 linhas de GLSL | R$ 0 |
| `DESIGN.md` com tokens | Refero Styles (formato) | Tokens próprios extraídos do código atual | R$ 0 |
| Reveal/parallax ao rolar | Scrolltide (efeito) | IntersectionObserver + CSS, sem GSAP/Lenis | R$ 0 |
| Templates prontos | Scrolltide | **Descartado**: copyright deles, visual genérico, peso | — |
| Tokens de marcas reais | Refero Styles | **Descartado**: licença não declarada, identidade alheia | — |
| Assinatura de shaders | Scroll Shaders | **Descartado**: custo recorrente sem receita que o justifique | — |

## Recomendação: pagar ou não?

**Não pagar nenhum dos três agora.** A técnica própria cobre o que o
Universo precisa nesta fase: hero com identidade (nebulosa nas cores da
marca, não um fundo genérico de catálogo), sistema de tokens que resolve a
dívida apontada na auditoria e um momento de scroll leve e acessível.

Reavaliar só se o cenário mudar:

- **Scrolltide** faria sentido para uma landing de campanha pontual com
  prazo curto — não para o produto, onde o scroll é leitura.
- **Scroll Shaders** só se um dia quisermos dezenas de fundos temáticos
  (ex.: temas de perfil premium) e a receita cobrir a assinatura; mesmo
  assim, shader próprio por tema tende a sair mais barato e virar ativo.
- **Refero Styles** continua útil como referência visual gratuita para
  estudar como produtos maduros organizam tokens — sem copiar valores.

O gargalo visual do Universo hoje não é falta de efeito: é conteúdo
(histórias-semente) e consistência (tokens agora existem; falta aplicar o
mesmo cuidado às telas antigas). Dinheiro e tempo rendem mais aí.
