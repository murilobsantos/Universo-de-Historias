import { Link } from "react-router-dom";

// Página de manutenção honesta: sem contagem regressiva inventada e sem
// links externos não verificados. Usada só quando a rota é acionada.
export default function Maintenance() {
  return (
    <main className="relative grid min-h-[80vh] place-items-center overflow-hidden bg-universo-fundo px-[7%] py-24 text-slate-100">
      <span className="uh-ideograma right-[4%] top-10 text-[16rem]" aria-hidden="true">修</span>
      <div className="relative max-w-2xl">
        <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
          <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
          Manutenção — a oficina
        </p>
        <h1 className="mt-6 text-5xl font-black leading-[0.95] sm:text-7xl">
          O arquivo está em <span className="uh-mito">reparo.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg leading-8 text-slate-300">
          Estamos ajustando a plataforma. Não prometemos um horário que não
          sabemos cumprir — volte em alguns minutos e tente de novo.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-6">
          <Link to="/home" className="uh-enso" aria-label="Tentar o arquivo"><span aria-hidden="true">↗</span></Link>
          <Link to="/contact" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4 hover:text-white">
            Avisar um problema ↗
          </Link>
        </div>
      </div>
    </main>
  );
}
