# Redesign visual — Universo de Histórias

## Direção

O produto deixa de ser uma coleção de páginas cósmicas isoladas e passa a ser
uma biblioteca social: escura, editorial, legível e com personalidade visível
em cada perfil. A referência funcional é a liberdade de apresentação da Steam,
adaptada para autores e leitores.

## O que permanece

- Avatar, capa, bio, badges e estatísticas do perfil.
- Temas visuais e recompensas de apoiadores.
- Perfis separados para leitores e autores.
- Criação, leitura e descoberta de histórias como fluxos principais.

## Sistema de personalização de perfil

Cada conta terá um **inventário cosmético**, sem impacto na leitura ou no
acesso ao conteúdo:

| Categoria | Exemplos | Uso no perfil |
| --- | --- | --- |
| Plano de fundo | nebulosa, biblioteca, cidade neon | banner/capa |
| Moldura | iniciante, fundador, lendária | avatar |
| Vitrine | história favorita, coleção, conquista | blocos fixados |
| Badges | autor estreante, fundador, evento | identidade social |
| Tema | paleta, tipografia, efeito sutil | acentos pessoais |

A loja não será um botão de pagamento fictício: primeiro ela funcionará como
catálogo e inventário. Compra real só entra após escolher um provedor, regras
de reembolso e política de itens digitais.

## Ordem de entrega

### Sprint A — Fundação visual

- [x] Novo acesso/cadastro conectado à API.
- [ ] Atualizar Header, navegação mobile e rodapé para o novo sistema.
- [ ] Refazer Home como descoberta editorial: hero, continuar lendo, destaques
  e coleções.
- [ ] Definir tokens reutilizáveis de superfície, borda, tipografia e estado.

### Sprint B — Perfil como vitrine

- [ ] Unificar perfis de autor/leitor em uma base visual responsiva.
- [ ] Corrigir persistência de avatar, bio e tema no contrato da API.
- [ ] Criar banner, moldura, badges e vitrines fixadas.
- [ ] Criar painel de edição sem depender de dados mockados.

### Sprint C — Inventário e loja

- [ ] Modelar inventário, itens equipados e catálogo no backend.
- [ ] Exibir catálogo de personalização e prévia antes de equipar.
- [ ] Registrar itens de fundador como concessões administrativas, não vendas.
- [ ] Integrar pagamentos apenas em uma sprint própria.

### Sprint D — Leitura e autoria

- [ ] Modernizar cards, detalhe de história, capítulos e leitor.
- [ ] Atualizar criação/edição de história com o mesmo sistema visual.
- [ ] Adicionar estados vazios, carregamento e erros coerentes.

## Regras de qualidade

- Mobile primeiro e contraste suficiente para leitura longa.
- Sem dados fictícios em fluxos que aparentem ser reais.
- Preferir personalização por dados salvos, nunca CSS codificado por usuário.
- Cada sprint deve validar build e fluxo principal afetado.
