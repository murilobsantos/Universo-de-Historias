import { Link } from "react-router-dom";

// Páginas institucionais em linguagem simples: /regras, /termos e
// /privacidade (e /terms, endereço antigo, com termos + privacidade).
// Texto honesto de projeto pequeno: ainda sem revisão jurídica formal,
// e isso está dito na própria página.

type Secao = [string, string, string[]];

const REGRAS: Secao[] = [
  ["01", "Publique só o que é seu", [
    "Você só pode publicar histórias escritas por você ou que você tenha direito de publicar. Plágio — copiar a obra de outra pessoa, com ou sem pequenas mudanças — é proibido e a obra pode ser ocultada ou removida.",
    "Traduções, fanfics e obras derivadas só entram se você tiver permissão de quem detém os direitos, ou se a obra original estiver em domínio público. Na dúvida, não publique.",
    "Se a sua obra foi copiada por alguém aqui dentro, use o botão “Denunciar” na página da história e conte no detalhe de onde ela foi copiada. A moderação revisa a denúncia.",
  ]],
  ["02", "IA sempre rotulada", [
    "História gerada com inteligência artificial precisa ser marcada com o selo “História de IA” ao publicar. O selo é permanente para o autor e só pode ser revisto pela administração.",
    "Obra de autor humano não carrega selo. Rotular errado — nos dois sentidos — quebra a confiança do arquivo e pode ser denunciado.",
  ]],
  ["03", "Classificação etária honesta", [
    "Toda história tem classificação indicativa (Livre, 12, 14, 16 ou 18), escolhida pelo autor ao publicar. A responsabilidade pela classificação é do autor: na dúvida, escolha a mais alta.",
    "Conteúdo adulto explícito só em obra classificada como 18. Classificação incorreta pode ser denunciada pelo botão “Denunciar” e corrigida ou ocultada pela moderação.",
  ]],
  ["04", "O que não entra, de jeito nenhum", [
    "Conteúdo ilegal; qualquer conteúdo sexual envolvendo menores; assédio, ameaça ou discurso de ódio contra pessoas ou grupos; dados pessoais de terceiros (endereço, telefone, documentos); spam, golpe ou propaganda disfarçada de história.",
    "Isso vale para histórias, capítulos, comentários, título, sinopse, capa e perfil.",
  ]],
  ["05", "Comentários também são da casa", [
    "Comente a obra, não ataque a pessoa. Crítica dura é bem-vinda; xingamento, perseguição e spam não são.",
    "Comentário fora das regras pode ser denunciado pelo botão “Denunciar” ao lado dele e ocultado pela moderação.",
  ]],
  ["06", "Denúncia e moderação", [
    "Qualquer pessoa com conta pode denunciar história ou comentário pelo botão “Denunciar”, escolhendo um motivo e, se quiser, um detalhe. Quem denunciou não é exposto publicamente.",
    "A moderação pode ocultar o conteúdo (ele sai das listagens e da leitura pública, sem ser apagado), corrigir classificação, descartar denúncia improcedente e, em casos graves ou repetidos, bloquear a conta.",
    "Ocultar não é apagar: se a denúncia for improcedente ou o problema for corrigido, o conteúdo pode voltar. Se a sua obra foi ocultada e você acha que foi engano, fale com a gente pelo contato.",
  ]],
  ["07", "Conta e idade mínima", [
    "Para criar conta é preciso ter 13 anos ou mais — a confirmação é feita no cadastro, sem guardar data de nascimento.",
    "Respeite a classificação das obras: história 16 ou 18 não é feita para menores daquela idade, mesmo com conta ativa.",
  ]],
];

const TERMOS: Secao[] = [
  ["01", "O que é o Universo", [
    "O Universo de Histórias é uma plataforma gratuita para publicar e ler histórias. Ao criar conta e usar o site, você concorda com estes termos e com as Regras de publicação.",
    "Estes textos foram escritos em linguagem simples pelo próprio projeto e ainda não passaram por revisão jurídica formal. Se algo aqui estiver confuso ou injusto, avise pelo contato — a ideia é regra clara, sem letra miúda.",
  ]],
  ["02", "A obra continua sendo do autor", [
    "Publicar aqui não transfere a sua obra para a plataforma. Os direitos autorais continuam seus, e você pode publicar a mesma história em outros lugares quando quiser.",
    "Ao publicar, você concede ao Universo apenas uma licença limitada e não exclusiva para exibir a obra dentro da plataforma: mostrar título, capa, sinopse e capítulos para leitores, e usar esses elementos na divulgação do próprio site (por exemplo, na prévia de link compartilhado). Nada de vender a sua obra ou usá-la fora daqui.",
  ]],
  ["03", "Remover e exportar", [
    "Você pode editar, despublicar (voltar para rascunho) e excluir as suas histórias a qualquer momento pelo editor. Excluir tira a obra do site de forma definitiva.",
    "Para levar uma cópia completa do que você publicou, use o botão de exportação no seu pavilhão (perfil), na área “Arquivo pessoal”: ele baixa todas as suas histórias — publicadas e rascunhos, com os capítulos completos — em Markdown ou JSON, na hora, sem precisar pedir para ninguém. Se algo der errado na exportação, fale pelo contato.",
  ]],
  ["04", "Plágio e direitos de terceiros", [
    "Você é responsável pelo conteúdo que publica e garante que tem direito de publicá-lo. Se alguém publicar a sua obra aqui sem permissão, denuncie pelo botão “Denunciar” na página da história, escolhendo “Plágio” e contando a origem no detalhe.",
    "Denúncia procedente pode resultar em ocultação ou remoção do conteúdo e, em caso repetido, bloqueio da conta.",
  ]],
  ["05", "IA rotulada e classificação etária", [
    "História gerada com inteligência artificial deve ser marcada com o selo “História de IA” ao publicar; o selo é permanente para o autor e só pode ser revisto pela administração.",
    "A classificação etária (Livre, 12, 14, 16, 18) é declarada e de responsabilidade do autor. A moderação pode corrigir a classificação ou ocultar obra classificada de forma incorreta.",
  ]],
  ["06", "Moderação e contas", [
    "Podemos ocultar ou remover conteúdo que viole as Regras de publicação e bloquear contas em casos graves ou repetidos, conforme descrito nas regras.",
    "Para criar conta é preciso ter 13 anos ou mais. Você é responsável por manter a sua senha em segurança e pelo que é feito com a sua conta.",
  ]],
  ["07", "Moedas e itens internos", [
    "Moedas, conquistas e cosméticos são itens internos da plataforma, sem valor monetário, sem saque e sem transferência para fora do site. Eles podem mudar ou ser descontinuados com o tempo.",
  ]],
  ["08", "Apoio direto ao autor", [
    "Autores podem, se quiserem, cadastrar a própria chave Pix no pavilhão (perfil). Com a chave cadastrada, um botão “Apoiar o autor” aparece nas histórias e no fim dos capítulos, mostrando a chave para o leitor copiar e apoiar pelo próprio banco, no valor que quiser.",
    "O Universo não processa pagamentos: não recebemos, não repassamos e não cobramos taxa sobre o apoio. A relação é direta entre leitor e autor, pelas regras do Pix e dos bancos de cada um. Apoiar é voluntário e não desbloqueia capítulos nem vantagens — a leitura é gratuita para todo mundo.",
    "A chave cadastrada fica pública para quem abrir as obras do autor. A responsabilidade pela chave é do autor: recomendamos chave aleatória, que não expõe CPF, telefone ou e-mail. Para remover, basta apagar o campo no pavilhão e salvar. Não cadastre chave de outra pessoa.",
  ]],
  ["09", "Mudanças e disponibilidade", [
    "O site é mantido por um projeto pequeno: pode sair do ar, mudar de endereço ou encerrar funcionalidades. Estes termos podem ser atualizados; mudanças importantes serão avisadas no próprio site.",
    "Recomendamos guardar cópia das suas obras fora da plataforma. O arquivo aqui é a vitrine — o original é sempre seu.",
  ]],
];

const PRIVACIDADE: Secao[] = [
  ["01", "O que coletamos", [
    "Apenas o necessário para operar a conta: nome de exibição, e-mail, senha protegida por hash, a confirmação de idade mínima feita no cadastro (sem data de nascimento) e suas interações na plataforma (histórias, comentários, favoritos, conquistas).",
    "Denúncias guardam quem denunciou, o motivo e o detalhe enviado, visíveis apenas para a moderação — nunca publicamente.",
    "Se você cadastrar uma chave Pix de apoio no pavilhão, ela fica pública nas suas histórias e no fim dos capítulos, para o leitor copiar. É um dado que você escolhe expor: recomendamos chave aleatória e você pode apagar o campo quando quiser.",
  ]],
  ["02", "Analytics anônimo", [
    "Contamos visitas de forma anônima para saber o que é lido e se quem chega volta: caminho da página, site ou campanha de origem (parâmetros UTM do link, quando existem), tipo de aparelho e data. Também registramos, de forma agregada, quantos visitantes abrem uma história, iniciam um capítulo, concluem cadastro e retornam em outro dia.",
    "Para contar visitantes únicos sem identificar ninguém, o navegador guarda um identificador anônimo de medição: um código aleatório gerado no seu aparelho (localStorage), sem relação com seu nome, e-mail ou conta. Não guardamos IP nem impressão digital do navegador nessas contagens, e o identificador não é usado para publicidade nem compartilhado com terceiros — a finalidade é só estatística, para o projeto saber se está alcançando leitores.",
    "Se você limpar os dados do navegador, o identificador some e você volta a contar como visitante novo. Apagar a conta não depende dele: ele não sabe quem você é.",
    "Além da contagem própria, o site usa o Google Analytics (GA4), serviço de medição do Google que registra visitas e páginas acessadas com cookies próprios do Google, para estatísticas de audiência. Os dados dessa medição são processados pelo Google conforme a política dele; não enviamos seu nome, e-mail ou conteúdo das suas histórias para o Google Analytics, e não usamos essa medição para publicidade direcionada. Você pode bloquear cookies no navegador ou usar extensões de bloqueio — a leitura continua funcionando.",
  ]],
  ["03", "Compartilhamento", [
    "Não vendemos seus dados pessoais. Compartilhamos apenas o necessário para operar o site, com os serviços que o sustentam: hospedagem e banco de dados, envio de e-mail (boas-vindas e recuperação de senha) e medição de audiência (Google Analytics, como descrito acima) — ou quando exigido por lei.",
  ]],
  ["04", "Exclusão dos seus dados", [
    "Você pode solicitar a exclusão dos seus dados a qualquer momento pelo formulário de contato do site (assunto “Direitos e privacidade”), informando o e-mail da conta. Histórias e comentários públicos podem ser removidos junto com a conta, conforme o pedido.",
  ]],
];

const PAGINAS = {
  regras: {
    eyebrow: "Regras de publicação — as regras da casa",
    titulo: <>Escreva livre, <span className="uh-mito">jogue limpo.</span></>,
    ideograma: "規",
    secoes: REGRAS,
  },
  termos: {
    eyebrow: "Termos de uso — o combinado, por escrito",
    titulo: <>Regras claras, sem <span className="uh-mito">letra miúda.</span></>,
    ideograma: "律",
    secoes: TERMOS,
  },
  privacidade: {
    eyebrow: "Privacidade — o que guardamos de você",
    titulo: <>Pouco dado, <span className="uh-mito">guardado direito.</span></>,
    ideograma: "秘",
    secoes: PRIVACIDADE,
  },
  terms: {
    eyebrow: "Termos e privacidade — as regras da casa",
    titulo: <>Regras claras, sem <span className="uh-mito">letra miúda.</span></>,
    ideograma: "律",
    secoes: [...TERMOS, ...PRIVACIDADE.map(([n, t, p], i): Secao => [String(TERMOS.length + i + 1).padStart(2, "0"), `Privacidade — ${t.toLowerCase()}`, p])],
  },
} as const;

export type PaginaInstitucional = keyof typeof PAGINAS;

export default function TermsAndPrivacy({ pagina = "terms" }: { pagina?: PaginaInstitucional }) {
  const { eyebrow, titulo, ideograma, secoes } = PAGINAS[pagina];
  return (
    <main className="min-h-screen overflow-hidden bg-universo-fundo text-slate-100">
      <section className="relative px-[7%] pb-16 pt-28">
        <span className="uh-ideograma right-[2%] top-8 text-[14rem] sm:text-[20rem]" aria-hidden="true">{ideograma}</span>
        <div className="relative max-w-3xl">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            {eyebrow}
          </p>
          <h1 className="mt-6 text-5xl font-black leading-[0.95] sm:text-7xl">{titulo}</h1>
          <p className="mt-6 text-sm text-slate-400">Atualizado em 29 de dezembro de 2026.</p>
          <nav className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold" aria-label="Páginas institucionais">
            <Link to="/regras" className="underline decoration-[#e8422e] decoration-2 underline-offset-4 hover:text-white">Regras de publicação</Link>
            <Link to="/termos" className="underline decoration-[#e8422e] decoration-2 underline-offset-4 hover:text-white">Termos de uso</Link>
            <Link to="/privacidade" className="underline decoration-[#e8422e] decoration-2 underline-offset-4 hover:text-white">Privacidade</Link>
          </nav>
        </div>
      </section>
      <section className="uh-faixa-papel px-[7%] py-20">
        <div className="max-w-3xl space-y-16">
          {secoes.map(([n, tituloSecao, paragrafos]) => (
            <article key={`${n}-${tituloSecao}`} className="border-t border-[#12140f]/25 pt-8">
              <span className="uh-numeral text-2xl text-[#e8422e]">{n}</span>
              <h2 className="mt-3 text-4xl font-black">{tituloSecao}</h2>
              {paragrafos.map((p) => (
                <p key={p.slice(0, 24)} className="mt-5 text-lg leading-8 text-slate-400">{p}</p>
              ))}
            </article>
          ))}
          <p className="leading-8 text-slate-400">
            Dúvidas sobre estas regras ou sobre seus dados:{" "}
            <Link to="/contact" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">
              fale com o arquivo ↗
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
