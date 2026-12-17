import { Link } from "react-router-dom";

export default function Founders() {
  return (
    <main className="min-h-screen overflow-hidden bg-universo-fundo text-slate-100">
      <section className="relative px-[7%] pb-20 pt-28">
        <span className="uh-ideograma right-[2%] top-8 text-[14rem] sm:text-[20rem]" aria-hidden="true">匠</span>
        <div className="relative max-w-3xl">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Fundadores — o primeiro artesão
          </p>
          <h1 className="mt-6 text-5xl font-black leading-[0.95] sm:text-7xl">
            Por enquanto, um <span className="uh-mito">artesão.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-8 text-slate-300">
            O Universo de Histórias é construído por Murilo Barbosa dos Santos,
            desenvolvedor brasileiro — código, design e direção, sem equipe e
            sem mural de nomes inventados. Quando houver fundadores da
            comunidade para reconhecer, eles entram aqui com nome real,
            consentimento e critérios públicos.
          </p>
        </div>
      </section>
      <section className="uh-faixa-taupe relative overflow-hidden px-[7%] py-24">
        <span className="uh-ideograma right-[2%] top-6 text-[12rem]" aria-hidden="true">礎</span>
        <div className="relative grid gap-12 md:grid-cols-3">
          {[
            ["01", "Construir primeiro", "A fundação é a plataforma: leitura, publicação, segurança e uma identidade que mereça comunidade."],
            ["02", "Reconhecer com clareza", "Qualquer selo de fundador terá critérios, duração e visibilidade definidos antes de ser oferecido."],
            ["03", "Cosméticos, não privilégios", "Reconhecimento pode render itens visuais de pavilhão — nunca poder de moderação ou acesso injusto."],
          ].map(([n, titulo, texto]) => (
            <article key={n} className="border-t border-[#12140f]/25 pt-6">
              <span className="uh-numeral text-2xl text-[#e8422e]">{n}</span>
              <h2 className="mt-3 text-3xl font-black">{titulo}</h2>
              <p className="mt-3 leading-7 text-slate-400">{texto}</p>
            </article>
          ))}
        </div>
        <div className="relative mt-14 flex flex-wrap items-center gap-6">
          <Link to="/support" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">
            Como apoiar nesta fase ↗
          </Link>
          <Link to="/about" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">
            Sobre o arquivo ↗
          </Link>
        </div>
      </section>
    </main>
  );
}
