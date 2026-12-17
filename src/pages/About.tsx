import { Link } from "react-router-dom";

export default function About() {
  return (
    <main className="min-h-screen overflow-hidden bg-universo-fundo text-slate-100">
      <section className="relative px-[7%] pb-24 pt-28">
        <span className="uh-ideograma right-[2%] top-8 text-[14rem] sm:text-[20rem]" aria-hidden="true">源</span>
        <div className="relative max-w-3xl">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Sobre — a origem
          </p>
          <h1 className="mt-6 text-5xl font-black leading-[0.95] sm:text-7xl">
            Um arquivo de <span className="uh-mito">mundos.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-8 text-slate-300">
            O Universo de Histórias é uma plataforma brasileira de leitura e
            publicação: artesãos publicam capítulos, leitores acompanham,
            comentam, avaliam e constroem um pavilhão que mostra quem são.
          </p>
        </div>
      </section>
      <section className="uh-faixa-papel relative overflow-hidden px-[7%] py-24">
        <span className="uh-ideograma right-[2%] top-6 text-[12rem]" aria-hidden="true">書</span>
        <div className="relative grid gap-12 md:grid-cols-3">
          {[
            ["01", "Ler", "Capítulos curtos, continuar de onde parou, favoritos e comentários à margem de cada capítulo."],
            ["02", "Escrever", "Rascunho selado ou história aberta: o artesão decide quando tirar o selo e publicar."],
            ["03", "Pertencer", "Conquistas, moedas e cosméticos de pavilhão — reconhecimento por ler e criar, nunca por pagar."],
          ].map(([n, titulo, texto]) => (
            <article key={n} className="border-t border-[#12140f]/25 pt-6">
              <span className="uh-numeral text-2xl text-[#e8422e]">{n}</span>
              <h2 className="mt-3 text-3xl font-black">{titulo}</h2>
              <p className="mt-3 leading-7 text-slate-400">{texto}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="px-[7%] py-24">
        <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
          <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
          Transparência
        </p>
        <h2 className="mt-6 max-w-2xl text-4xl font-black leading-tight sm:text-5xl">
          História de IA vem <span className="uh-mito">selada.</span>
        </h2>
        <p className="mt-6 max-w-2xl leading-8 text-slate-300">
          Obras geradas com inteligência artificial são marcadas como tal no
          card e na página da história, e o selo não pode ser removido pelo
          autor. O arquivo é dos artesãos humanos; a IA entra identificada,
          nunca disfarçada.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-6">
          <Link to="/home" className="uh-enso" aria-label="Explorar o arquivo"><span aria-hidden="true">↗</span></Link>
          <Link to="/founders" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4 hover:text-white">
            Quem constrói isto ↗
          </Link>
        </div>
      </section>
    </main>
  );
}
