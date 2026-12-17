# Anúncio estilo WebNovel — 90 Dias Casada com o CEO

Formato da onda das novelinhas de IA: um trecho curto que termina no
gancho, uma chamada e o link para continuar lendo. Aqui, o link aponta
para a **página de prévia** da obra (`/previa/<id-da-historia>`), que
mostra o começo do Capítulo 1, corta no "E então…" e tem o botão
**"Continue lendo no Universo de Histórias"** para a história completa.
Trocar `<id-da-historia>` pelo id real depois de publicar (o botão
"Copiar link da prévia", na própria página, já copia o link certo).

## Regra de ouro: rotular como IA no próprio anúncio

Toda variação abaixo já nasce rotulada ("História de IA 🤖" / "novelinha
gerada com IA"). **Não remover o rótulo para "parecer" obra humana**: o
selo é a proposta do Universo — separar IA de autores humanos — e anúncio
sem rótulo que leva a obra rotulada quebra a confiança do leitor e pode
derrubar a postagem nas plataformas (Instagram/TikTok exigem declarar
conteúdo gerado por IA; usar também o selo nativo da plataforma quando
houver). O gancho vende a história; o rótulo vende a honestidade.

## Variação 1 — A proposta (trecho do Capítulo 1)

> — Casa comigo por noventa dias. Eu pago a cirurgia da sua avó.
>
> Marina era só a recepcionista temporária. Ele, o CEO que nunca sorri.
> Ela assinou o contrato pela avó doente… e descobriu o rosto da própria
> mãe no retrato atrás da mesa dele. 😱
>
> 📖 "90 Dias Casada com o CEO" — novelinha gerada com IA 🤖
> Continue lendo no Universo de Histórias 👉 <link da prévia>

## Variação 2 — O medalhão (trecho do Capítulo 2)

> "Para minha filha, quando ela voltar para casa."
>
> Foi isso que Marina leu dentro do medalhão que herdou da mãe — com o
> brasão da família do marido de contrato gravado na prata.
> E ele estava parado na porta, olhando.
>
> — Onde você conseguiu isso?
>
> 📖 História de IA 🤖 "90 Dias Casada com o CEO"
> Continue lendo no Universo de Histórias 👉 <link da prévia>

## Variação 3 — A ameaça (trecho do Capítulo 3)

> — Eu pago o dobro para você sumir hoje.
>
> O tio do CEO apareceu com rosas, uma oferta e um segredo:
> "Sua mãe não roubou nada, menina. Ela era dona de 40% deste grupo.
> E não morreu num acidente."
>
> Marina tinha 90 dias de contrato. Agora tem uma guerra.
>
> 📖 Novelinha de IA 🤖 "90 Dias Casada com o CEO"
> Continue lendo no Universo de Histórias 👉 <link da prévia>

## Onde postar (ordem sugerida)

1. **Reels/TikTok/Shorts (formato principal da onda):** ler o trecho em
   voz alta ou com legenda grande na tela, capa com o título + selo
   "História de IA", link na bio/descrição para a prévia. É onde as
   novelinhas de IA circulam; o trecho cortado no gancho é o formato.
2. **Stories/Status (Instagram/WhatsApp):** variação 1 em texto com
   enquete ("Você assinaria esse contrato? Sim / Nem pela cirurgia") e
   link da prévia. Barato de testar antes de gravar vídeo.
3. **Grupos e comunidades de leitura (Facebook/Discord):** só onde as
   regras permitirem divulgação e sempre com o rótulo de IA no texto —
   grupo de autor humano não é lugar de despejar anúncio de IA.
4. **Dentro do próprio Universo:** a prévia serve de destino; quando
   houver mais histórias-semente, uma seção "Histórias de IA" na Home
   pode reusar o filtro de origem que já existe na busca.

## Medir sem se enganar

- Anotar por variação: data, onde postou, visualizações e cliques no
  link (a prévia é a página de destino; comparar com as leituras do
  Capítulo 1 na página da obra).
- Testar uma variação por vez, no mesmo horário, antes de concluir qual
  gancho funciona.
- Se o clique vier mas a leitura não continuar, o problema é a prévia ou
  o Capítulo 1 — não adianta trocar o anúncio.

## Desenho da rota de prévia (já implementada nesta branch)

`/previa/:id` (`src/pages/StoryPreview.tsx`): busca a história publicada
pela API existente, exibe selo de IA quando a obra é de IA, título,
autor, sinopse e um recorte do primeiro capítulo (até 7 parágrafos /
~1.600 caracteres) com esmaecimento no fim e o CTA "Continue lendo no
Universo de Histórias" para `/story/:id`. Obra em rascunho não aparece
(a API já barra). Não precisou de rota nova no backend.
