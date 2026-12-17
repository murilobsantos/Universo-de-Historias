import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="relative grid min-h-[80vh] place-items-center overflow-hidden bg-universo-fundo px-[7%] py-24 text-slate-100">
      <span className="uh-ideograma right-[4%] top-10 text-[16rem]" aria-hidden="true">迷</span>
      <div className="relative max-w-2xl">
        <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
          <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
          404 — caminho perdido
        </p>
        <h1 className="mt-6 text-5xl font-black leading-[0.95] sm:text-7xl">
          Esta página se <span className="uh-mito">perdeu.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg leading-8 text-slate-300">
          O endereço não existe ou foi movido. O arquivo continua logo ali.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-6">
          <Link to="/home" className="uh-enso" aria-label="Explorar o arquivo"><span aria-hidden="true">↗</span></Link>
          <Link to="/welcome" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4 hover:text-white">
            Voltar ao limiar ↗
          </Link>
        </div>
      </div>
    </main>
  );
}
