import { Link } from "react-router-dom";

const secoes: [string, string, string[]][] = [
  ["01", "Termos de uso", [
    "Ao acessar e usar o Universo de Histórias, você concorda com estes termos. O site publica histórias criadas por usuários: você é responsável pelo conteúdo que publica e deve respeitar direitos autorais e as leis aplicáveis.",
    "Não é permitido publicar conteúdo ilegal, ofensivo ou que viole direitos de terceiros. Podemos remover conteúdo inadequado e suspender contas que violem estas regras.",
    "Histórias geradas com inteligência artificial devem ser marcadas com o selo de origem de IA ao publicar. O selo é permanente para o autor e só pode ser revisto pela administração.",
    "O uso do site é gratuito. Moedas, conquistas e cosméticos são itens internos da plataforma, sem valor monetário e sem possibilidade de saque ou transferência. Estes termos podem mudar; recomendamos revisar periodicamente.",
  ]],
  ["02", "Privacidade", [
    "Coletamos apenas o necessário para operar a conta: nome de exibição, e-mail, senha protegida por hash e suas interações na plataforma (histórias, comentários, favoritos, conquistas).",
    "Não vendemos nem compartilhamos seus dados pessoais com terceiros, exceto quando exigido por lei ou para operar serviços essenciais (hospedagem, banco de dados e envio de e-mail de recuperação de senha).",
    "Você pode solicitar a exclusão dos seus dados a qualquer momento pelo e-mail de contato. Histórias e comentários públicos podem ser removidos junto com a conta, conforme o pedido.",
  ]],
];

export default function TermsAndPrivacy() {
  return (
    <main className="min-h-screen overflow-hidden bg-universo-fundo text-slate-100">
      <section className="relative px-[7%] pb-16 pt-28">
        <span className="uh-ideograma right-[2%] top-8 text-[14rem] sm:text-[20rem]" aria-hidden="true">律</span>
        <div className="relative max-w-3xl">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Termos e privacidade — as regras da casa
          </p>
          <h1 className="mt-6 text-5xl font-black leading-[0.95] sm:text-7xl">
            Regras claras, sem <span className="uh-mito">letra miúda.</span>
          </h1>
        </div>
      </section>
      <section className="uh-faixa-papel px-[7%] py-20">
        <div className="max-w-3xl space-y-16">
          {secoes.map(([n, titulo, paragrafos]) => (
            <article key={n} className="border-t border-[#12140f]/25 pt-8">
              <span className="uh-numeral text-2xl text-[#e8422e]">{n}</span>
              <h2 className="mt-3 text-4xl font-black">{titulo}</h2>
              {paragrafos.map((p) => (
                <p key={p.slice(0, 24)} className="mt-5 text-lg leading-8 text-slate-400">{p}</p>
              ))}
            </article>
          ))}
          <p className="leading-8 text-slate-400">
            Dúvidas sobre estes termos ou sobre seus dados:{" "}
            <Link to="/contact" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">
              fale com o arquivo ↗
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
