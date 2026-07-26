# Auditoria de interface — julho de 2026

## Problemas transversais encontrados

1. O CSS global tratava a aplicação como uma demo (`#app` com largura máxima,
   padding e texto centralizado), deformando todas as páginas.
2. Há dois sistemas visuais concorrentes: componentes com gradiente cósmico
   antigo e o novo sistema editorial usado no acesso.
3. Há dois contratos de dados em páginas antigas (mocks/localStorage versus
   API), o que causa erros de perfil e experiências inconsistentes.
4. Cards, navegação e estados vazios não têm linguagem compartilhada.

## Decisões da migração

- A base agora ocupa a viewport inteira; páginas definem seu próprio layout.
- Cards recebem superfície escura, borda discreta, hierarquia tipográfica e
  movimento contido.
- O redesign não preservará telas antigas por compatibilidade visual. O que
  será preservado são capacidades reais: leitura, autoria e personalização.

## Sequência de revisão

| Prioridade | Área | Objetivo |
| --- | --- | --- |
| P0 | Header, Footer, Home e Welcome | Uma navegação e descoberta coerentes |
| P0 | Perfis | Vitrine Steam: banner, avatar, badges e showcases |
| P1 | Detalhe, leitor e criação | Leitura longa e autoria sem ruído |
| P1 | Busca, categorias e favoritos | Estados vazios e filtros úteis |
| P2 | Apoio, fundadores e loja | Catálogo real antes de pagamentos |
