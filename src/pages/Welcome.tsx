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
      <section className="relative flex min-h-[calc(100svh-4rem)] items-end overflow-hidden px-[7%] pb-20 pt-32">
        <div className="uh-hero-fundo absolute inset-0" aria-hidden="true" />
        {/* Arte wuxia é o fundo; o shader de estrelas brigava com a pintura a tinta e saiu do hero. */}
        <span className="uh-ideograma right-[2%] top-10 text-[16rem] sm:text-[24rem]" aria-hidden="true">書</span>
        <div ref={heroConteudoRef} className="relative max-w-3xl will-change-transform">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Capítulo I — O limiar
          </p>
          <h1 className="mt-6 text-6xl font-black sm:text-8xl">
            Encontre seu próximo <span className="uh-mito">universo.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
            Leia, publique e construa um pavilhão que conte quem você é. Cada história é uma página nova no pergaminho.
          </p>
          <div className="mt-10 flex items-center gap-6">
            <Link to="/home" className="uh-enso" aria-label="Explorar histórias">
              <ArrowRight size={22} />
            </Link>
            <div className="flex flex-col gap-2">
              <Link to="/home" className="font-bold text-slate-100 underline decoration-[#e8422e] decoration-2 underline-offset-4">Explorar o arquivo</Link>
              <Link to="/login" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-slate-100">
                <Feather size={15} />Criar meu pavilhão
              </Link>
            </div>
          </div>
          <div className="mt-16 grid max-w-xl grid-cols-3 gap-6 border-t border-white/15 pt-6 text-left">
            <Mini icon={<BookOpen />} value={stories.length} label="histórias" />
            <Mini icon={<Feather />} value="∞" label="mundos" />
            <Mini icon={<Sparkles />} value="1" label="universo" />
          </div>
        </div>
      </section>

      <section className="uh-faixa-papel relative overflow-hidden px-[7%] py-24 sm:py-32">
        <span className="uh-ideograma -right-6 top-6 text-[13rem]" aria-hidden="true">開</span>
        <div className="relative max-w-6xl">
          <p className="uh-reveal uh-eyebrow flex items-center gap-4 text-slate-500">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Capítulo II — O arquivo
          </p>
          <h2 className="uh-reveal mt-6 max-w-3xl text-4xl font-black sm:text-6xl" style={{ "--uh-reveal-atraso": "80ms" } as React.CSSProperties}>
            Ler, escrever e mostrar quem você é — no mesmo <span className="uh-mito">céu.</span>
          </h2>
          <div className="mt-16 grid gap-12 md:grid-cols-3 md:gap-8">
            <Passo
              atraso="0ms"
              icon={<Library />}
              titulo="Explore o arquivo"
              texto="Histórias publicadas pela comunidade, organizadas para uma leitura calma e pessoal, capítulo a capítulo."
            />
            <Passo
              atraso="120ms"
              icon={<Feather />}
              titulo="Tire o selo da sua"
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

      <section className="uh-faixa-taupe relative overflow-hidden px-[7%] py-24 sm:py-32">
        <span className="uh-ideograma -left-4 bottom-0 text-[12rem]" aria-hidden="true">封</span>
        <div className="uh-reveal relative max-w-4xl">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-500">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Capítulo III — O primeiro traço
          </p>
          <h2 className="mt-6 text-4xl font-black sm:text-6xl">Sua primeira página começa com um traço de <span className="uh-mito">tinta.</span></h2>
          <p className="mt-6 max-w-xl leading-8 text-slate-400">
            Entre para ler, favoritar e comentar — ou crie uma conta de artesão e tire o selo da história que só você pode contar.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Link to="/home" className="uh-enso" aria-label="Começar a explorar">
              <ArrowRight size={22} />
            </Link>
            <Link to="/login?mode=register&role=author" className="inline-flex items-center gap-2 font-bold text-slate-100 underline decoration-[#e8422e] decoration-2 underline-offset-4">
              <Feather size={16} />Escrever minha história
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function Mini({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
  return (
    <div>
      <strong className="uh-numeral block text-3xl text-slate-100">{value}</strong>
      <span className="uh-eyebrow mt-1 block text-slate-500">{label}</span>
    </div>
  );
}

function Passo({ icon, titulo, texto, atraso }: { icon: React.ReactNode; titulo: string; texto: string; atraso: string }) {
  return (
    <article
      className="uh-reveal border-t border-[#12140f]/25 pt-6"
      style={{ "--uh-reveal-atraso": atraso } as React.CSSProperties}
    >
      <span className="text-[#e8422e]">{icon}</span>
      <h3 className="mt-5 text-2xl font-extrabold">{titulo}</h3>
      <p className="mt-3 text-sm leading-7 text-slate-400">{texto}</p>
    </article>
  );
}
