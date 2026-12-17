# Perfil social e gamificação

## Regra de camadas

Personalização pessoal e itens de inventário não disputam a mesma propriedade:

1. **Identidade pessoal:** avatar, banner e bio enviados pelo usuário.
2. **Tema equipado:** atmosfera das laterais, cores e superfícies da página.
3. **Moldura equipada:** camada ao redor do avatar, nunca substitui a foto.
4. **Vitrine equipada:** define os blocos que o perfil privilegia.
5. **Conteúdo social:** obras, leituras, citações e badges.

### Implementação da sprint — Perfil Comunidade Literária

- A foto e o banner permanecem estritamente pessoais; ambos são armazenados
  separadamente dos itens da loja.
- O tema ocupa o cenário externo e pode aparecer como fallback visual do
  cabeçalho, mas não substitui um banner pessoal.
- A moldura é renderizada em volta do avatar, portanto a foto continua visível.
- O perfil ganhou estrutura de comunidade: cabeçalho com nível, atividade,
  vitrine de obras/estante, citação, conquistas, resumo e painel de camadas.
- **Observatório Celeste** é o primeiro tema com arte original local da
  plataforma. Esse padrão evita dependência de imagens externas e permite que
  futuros autores liberem artes próprias como recompensas verificadas.

## Progressão

- Capítulo lido pela primeira vez: +5 moedas de leitura.
- Primeiro cadastro: 100 moedas iniciais.
- Implementado em 2026-12-17: badges com regra no backend, XP persistido,
  moedas por capítulo publicado e por comentário/avaliação recebidos, tudo
  idempotente com tetos diários anti-farm. Catálogo, valores e curva de
  nível em `docs/GAMIFICACAO.md` (fonte única: `shared/gamification.json`).
- Ainda futuras: sequência de leitura e participação em eventos.

## Vitrines

- Obras próprias: autor fixa até cinco histórias.
- Leituras recentes: leitor exibe capítulos recentes.
- Citações favoritas: frase, história e autor vinculados.
- Conquistas: seleção de badges raras.
- Progresso de autor: capítulo atual, palavras e meta da obra.

## Badges e nível

Nível é calculado por XP de leitura, avaliações e publicação. Badges são
conquistas verificáveis por gênero, escrita, eventos e comunidade; títulos são
itens cosméticos equipáveis e não privilégios de moderação.

Desde 2026-12-17 o XP persiste no backend e o nível é derivado no servidor
(curva em `docs/GAMIFICACAO.md`); o perfil exibe XP/nível vindos da API.

## Loja

Não há dinheiro real nesta fase. Itens usam moedas de leitura e têm custo,
propriedade e estado equipado persistidos. Fundos de autores/parcerias devem
ser liberados por conquista ou compra de pontos, nunca por URL externa.
