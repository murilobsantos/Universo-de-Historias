import { useEffect, useRef } from "react";
import { ArrowRight, BookOpen, Feather, Library, Sparkles, Telescope } from "lucide-react";
import { Link } from "react-router-dom";
import useReveal from "../hooks/useReveal";
import useStories from "../hooks/useStories";

export default function Welcome() {
  const { stories } = useStories();
  const paginaRef = useReveal<HTMLElement>();
  const heroConteudoRef = useRef<HTMLDivElement>(null);

  // Parallax leve do conteúdo do hero: sobe mais devagar que a rolagem
  // e desvanece. Só transform/opacity, com rAF e listener passivo;
  // desligado com prefers-reduced-motion.
  useEffect(() => {
    const elemento = heroConteudoRef.current;
    if (!elemento) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let agendado = false;
    const aplicar = () => {
      agendado = false;
      const rolagem = window.scrollY;
      if (rolagem > window.innerHeight) return;
      elemento.style.transform = `translateY(${rolagem * 0.14}px)`;
      elemento.style.opacity = String(Math.max(0, 1 - rolagem / (window.innerHeight * 0.75)));
    };
    const aoRolar = () => {
      if (!agendado) {
        agendado = true;
        requestAnimationFrame(aplicar);
      }
    };
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => {
      window.removeEventListener("scroll", aoRolar);
      elemento.style.transform = "";
      elemento.style.opacity = "";
    };
  }, []);

  return (
    <main ref={paginaRef} className="min-h-screen overflow-hidden bg-universo-fundo text-slate-100">
      <section className="relative grid min-h-[calc(100vh-4rem)] place-items-center px-6 py-24">
        <div className="uh-hero-fundo absolute inset-0" aria-hidden="true" />
        {/* Arte wuxia é o fundo; o shader de estrelas brigava com a pintura a tinta e saiu do hero. */}
        <div ref={heroConteudoRef} className="relative mx-auto max-w-4xl text-center will-change-transform">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-4 py-2 text-sm font-bold text-teal-100">
            <Sparkles size={16} />Uma biblioteca social para histórias
          </span>
          <h1 className="mt-8 text-5xl font-black tracking-tight sm:text-7xl">
            Encontre seu próximo <span className="text-teal-300">universo.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-300">
            Leia, publique e construa um pavilhão que conte quem você é. Cada história é uma página nova no pergaminho.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/home" className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-6 py-3.5 font-bold hover:bg-amber-500">
              Explorar histórias <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 font-bold hover:bg-white/10">
              <Feather size={18} />Criar meu pavilhão
            </Link>
          </div>
          <div className="mt-14 grid grid-cols-3 gap-3 text-left sm:mx-auto sm:max-w-xl">
            <Mini icon={<BookOpen />} value={stories.length} label="histórias" />
            <Mini icon={<Feather />} value="∞" label="mundos" />
            <Mini icon={<Sparkles />} value="1" label="universo" />
          </div>
        </div>
      </section>

      <section className="relative px-6 py-24">
        <div className="uh-pincelada mx-auto mb-16 max-w-3xl" aria-hidden="true" />
        <div className="mx-auto max-w-6xl">
          <p className="uh-reveal text-sm font-bold tracking-[.22em] text-teal-300">COMO FUNCIONA</p>
          <h2 className="uh-reveal mt-3 max-w-2xl text-3xl font-black tracking-tight sm:text-4xl" style={{ "--uh-reveal-atraso": "80ms" } as React.CSSProperties}>
            Ler, escrever e mostrar quem você é — no mesmo céu.
          </h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <Passo
              atraso="0ms"
              icon={<Library />}
              titulo="Explore a biblioteca"
              texto="Histórias publicadas pela comunidade, organizadas para uma leitura calma e pessoal, capítulo a capítulo."
            />
            <Passo
              atraso="120ms"
              icon={<Feather />}
              titulo="Publique a sua"
              texto="Crie mundos com capa, capítulos e rascunhos. Você decide quando cada história está pronta para brilhar."
            />
            <Passo
              atraso="240ms"
              icon={<Telescope />}
              titulo="Monte seu pavilhão"
              texto="Seu perfil como pavilhão pessoal: nível, conquistas, citações e cosméticos conquistados lendo — sem dinheiro real."
            />
          </div>
        </div>
      </section>

      <section className="relative px-6 pb-28">
        <div className="uh-reveal uh-pergaminho mx-auto max-w-4xl rounded-3xl bg-universo-superficie px-6 py-14 text-center sm:px-12">
          <Sparkles className="mx-auto text-teal-300" size={30} />
          <h2 className="mt-5 text-3xl font-black tracking-tight">Sua primeira página começa com um traço de tinta.</h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-400">
            Entre para ler, favoritar e comentar — ou crie uma conta de autor e publique a história que só você pode contar.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/home" className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-6 py-3.5 font-bold hover:bg-amber-500">
              Começar a explorar <ArrowRight size={18} />
            </Link>
            <Link to="/login?mode=register&role=author" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 font-bold hover:bg-white/10">
              <Feather size={18} />Escrever minha história
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function Mini({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4 backdrop-blur-sm">
      <span className="text-teal-300">{icon}</span>
      <strong className="mt-3 block text-xl">{value}</strong>
      <span className="text-xs text-slate-500">{label}</span>
    </div>
  );
}

function Passo({ icon, titulo, texto, atraso }: { icon: React.ReactNode; titulo: string; texto: string; atraso: string }) {
  return (
    <article
      className="uh-reveal uh-pergaminho rounded-2xl bg-universo-superficie p-6"
      style={{ "--uh-reveal-atraso": atraso } as React.CSSProperties}
    >
      <span className="text-teal-300">{icon}</span>
      <h3 className="mt-4 text-lg font-bold">{titulo}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-400">{texto}</p>
    </article>
  );
}
