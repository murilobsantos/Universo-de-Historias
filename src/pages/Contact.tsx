import { Link } from "react-router-dom";

const EMAIL = "contato@universodehistorias.com";

export default function Contact() {
  return (
    <main className="min-h-screen overflow-hidden bg-universo-fundo text-slate-100">
      <section className="relative px-[7%] pb-20 pt-28">
        <span className="uh-ideograma right-[2%] top-8 text-[14rem] sm:text-[20rem]" aria-hidden="true">信</span>
        <div className="relative max-w-3xl">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Contato — a carta
          </p>
          <h1 className="mt-6 text-5xl font-black leading-[0.95] sm:text-7xl">
            Escreva para o <span className="uh-mito">arquivo.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-8 text-slate-300">
            Ainda não há central de suporte dentro do site — e preferimos dizer
            isso a fingir que uma mensagem foi recebida. O contato abre no seu
            aplicativo de e-mail.
          </p>
          <a
            href={`mailto:${EMAIL}?subject=${encodeURIComponent("Universo de Histórias — Contato")}`}
            className="mt-10 inline-block border-b-2 border-[#e8422e] pb-1 text-xl font-black hover:text-white"
          >
            {EMAIL} ↗
          </a>
        </div>
      </section>
      <section className="uh-faixa-papel px-[7%] py-20">
        <div className="grid gap-12 md:grid-cols-2">
          <article className="border-t border-[#12140f]/25 pt-6">
            <span className="uh-numeral text-2xl text-[#e8422e]">01</span>
            <h2 className="mt-3 text-3xl font-black">Relate com contexto</h2>
            <p className="mt-3 leading-7 text-slate-400">
              Diga a página, o que esperava acontecer, o que aconteceu e, se
              puder, anexe uma captura de tela. Relato com contexto é conserto
              rápido.
            </p>
          </article>
          <article className="border-t border-[#12140f]/25 pt-6">
            <span className="uh-numeral text-2xl text-[#e8422e]">02</span>
            <h2 className="mt-3 text-3xl font-black">Direitos e privacidade</h2>
            <p className="mt-3 leading-7 text-slate-400">
              Pedidos de remoção de conteúdo, direitos autorais e exclusão de
              dados também vão por este e-mail. Veja os{" "}
              <Link to="/terms" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">
                termos e a privacidade
              </Link>
              .
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
