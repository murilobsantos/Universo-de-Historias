import { Compass } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center bg-universo-fundo px-6 py-16 text-center text-slate-100">
      <div>
        <Compass className="mx-auto text-cyan-300" size={40} />
        <p className="mt-5 text-sm font-bold tracking-[.25em] text-cyan-300">404</p>
        <h1 className="mt-2 text-3xl font-black">Esta página se perdeu no universo</h1>
        <p className="mx-auto mt-3 max-w-md text-slate-400">
          O endereço que você procurou não existe ou foi movido. Volte para a biblioteca e continue explorando.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/home" className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-bold hover:bg-violet-400">Explorar histórias</Link>
          <Link to="/welcome" className="rounded-xl bg-white/10 px-5 py-3 text-sm font-bold hover:bg-white/15">Página inicial</Link>
        </div>
      </div>
    </main>
  );
}
