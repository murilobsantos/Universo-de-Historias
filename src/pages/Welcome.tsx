import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Feather, Library, Sparkles, Telescope } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import StoryCard from "../components/StoryCard";
import useReveal from "../hooks/useReveal";
import useStories from "../hooks/useStories";
import { HISTORIA_DA_SEMANA_ID, ganchoDaHistoria } from "../data/ganchos";
import Contador from "../components/Contador";

export default function Welcome() {
  const { stories, totalStories, loading, error } = useStories();
  // Números reais do arquivo (listagem atual): capítulos somados e
  // autores distintos, no lugar do "∞ mundos / 1 universo" decorativo.
  const totalCapitulos = stories.reduce((soma, story) => soma + story.chapters.length, 0);
  const totalAutores = new Set(stories.map((story) => story.author)).size;
  const navigate = useNavigate();
  // História da semana (plano de crescimento H1): o hero vende uma
  // história e um desejo, não a plataforma. Fallback: primeira do arquivo.
  const destaque = stories.find((story) => story.id === HISTORIA_DA_SEMANA_ID) ?? stories[0];
  const ganchoDestaque = destaque ? ganchoDaHistoria(destaque.id) : undefined;
  const paginaRef = useReveal<HTMLElement>();
  const heroConteudoRef = useRef<HTMLDivElement>(null);
  const gradeRef = useRef<HTMLDivElement>(null);

  // Título do hero revelado por linha só na primeira visita da sessão.
  const [primeiraVisita] = useState(() => {
    try {
      return !sessionStorage.getItem("uh-hero-visto");
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem("uh-hero-visto", "1");
    } catch {
      /* sessão sem storage: título fica estático, sem dano */
    }
  }, []);

  // Cards em destaque entram em cascata ao rolar. Eles chegam depois
  // do fetch, então o useReveal (que observa na montagem) não os vê;
  // este observador roda quando a grade existe. Mesmo padrão
  // progressivo: sem IO ou com movimento reduzido, tudo visível direto.
  useLayoutEffect(() => {
    const grade = gradeRef.current;
    if (!grade || !stories.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const alvos = Array.from(grade.querySelectorAll<HTMLElement>(".uh-cascata"));
    if (!alvos.length) return;
    grade.dataset.animar = "true";
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add("uh-visivel");
            observador.unobserve(entrada.target);
          }
        }
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" },
    );
    alvos.forEach((alvo) => observador.observe(alvo));
    return () => {
      observador.disconnect();
      delete grade.dataset.animar;
    };
  }, [stories.length]);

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
      <section className="relative flex min-h-[calc(100svh-4rem)] items-end overflow-hidden px-[7%] pb-14 pt-24 sm:pb-20 sm:pt-32">
        <div className="uh-hero-fundo absolute inset-0" aria-hidden="true" />
        {/* Arte wuxia é o fundo; o shader de estrelas brigava com a pintura a tinta e saiu do hero. */}
        <span className="uh-ideograma uh-deriva right-[2%] top-10 text-[16rem] sm:text-[24rem]" aria-hidden="true">書</span>
        <div ref={heroConteudoRef} className="relative max-w-3xl will-change-transform">
          <p className="uh-eyebrow inline-flex items-center gap-4 bg-black/55 px-3 py-2 text-slate-100 backdrop-blur-sm">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Capítulo I — O limiar
          </p>
          <h1 className="mt-5 text-5xl font-black sm:mt-6 sm:text-8xl" data-primeira={primeiraVisita ? "true" : undefined}>
            <span className="uh-linha"><span>Encontre seu próximo</span></span>
            <span className="uh-linha"><span className="uh-mito" style={{ "--uh-linha-atraso": "140ms" } as React.CSSProperties}>universo.</span></span>
          </h1>
          <p className="mt-6 max-w-xl bg-gradient-to-r from-[#12140f]/85 via-[#12140f]/60 to-transparent px-4 py-3 text-lg leading-8 text-slate-100 [text-shadow:0_1px_12px_rgba(18,20,15,0.9)]">
            Leia, publique e construa um pavilhão que conte quem você é. Cada história é uma página nova no pergaminho.
          </p>
          {destaque ? (
            <div className="mt-8 max-w-xl border-t border-white/20 pt-5 sm:mt-10 sm:pt-6">
              <p className="uh-eyebrow text-slate-300">História da semana</p>
              <Link to={`/story/${destaque.id}`} className="mt-2 block text-2xl font-extrabold leading-snug text-slate-100 underline decoration-[#e8422e] decoration-2 underline-offset-4 sm:text-3xl">
                {destaque.title}
              </Link>
              <p className="mt-3 leading-7 text-slate-200 [text-shadow:0_1px_12px_rgba(18,20,15,0.9)]">
                {ganchoDestaque?.gancho ?? destaque.description}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link
                  to={`/story/${destaque.id}/chapter/1`}
                  className="inline-flex items-center gap-2 bg-[#e8422e] px-6 py-3.5 font-bold text-white transition hover:bg-[#c93420] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8422e]"
                >
                  <BookOpen size={18} />Ler o capítulo 1
                </Link>
                <Link to="/home" className="font-bold text-slate-100 underline decoration-[#e8422e] decoration-2 underline-offset-4">Explorar o arquivo</Link>
              </div>
              <p className="mt-4 text-sm text-slate-300">
                Leia sem criar conta · {destaque.chapters.length} capítulos publicados{destaque.origin === "ai" ? " · capítulo novo toda segunda" : ""}
              </p>
              <p className="mt-1.5 text-sm text-slate-300">
                E aqui o apoio vai <span className="font-bold text-slate-100">100% pro autor</span> — direto via Pix, sem corte da plataforma.
              </p>
            </div>
          ) : (
            <div className="mt-10 flex items-center gap-6">
              <Link to="/home" className="uh-enso" aria-label="Explorar histórias">
                <ArrowRight size={22} />
              </Link>
              <Link to="/home" className="font-bold text-slate-100 underline decoration-[#e8422e] decoration-2 underline-offset-4">Explorar o arquivo</Link>
            </div>
          )}
          <div className="mt-10 grid max-w-xl grid-cols-3 gap-6 border-t border-white/15 pt-6 text-left sm:mt-16">
            <Mini icon={<BookOpen />} value={totalStories} label={totalStories === 1 ? "história" : "histórias"} />
            <Mini icon={<Feather />} value={totalCapitulos} label={totalCapitulos === 1 ? "capítulo" : "capítulos"} />
            {totalAutores >= 10 ? <Mini icon={<Sparkles />} value={totalAutores} label="autores" /> : <Mini icon={<Sparkles />} value="segunda" label="capítulo novo" />}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden px-[7%] py-20 sm:py-28">
        <span className="uh-ideograma right-[2%] top-4 text-[11rem]" aria-hidden="true">開</span>
        <div className="relative">
          <p className="uh-reveal uh-eyebrow flex items-center gap-4 text-slate-400">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Em destaque no arquivo
          </p>
          <h2 className="uh-reveal mt-5 max-w-3xl text-4xl font-black sm:text-6xl">
            Comece a ler <span className="uh-mito">agora.</span>
          </h2>
          {loading ? (
            <p className="mt-12 text-sm text-slate-400">Abrindo o arquivo…</p>
          ) : error ? (
            <p className="mt-12 max-w-md text-sm leading-6 text-slate-400">
              O arquivo demorou a responder. <Link to="/home" className="font-bold text-slate-100 underline decoration-[#e8422e] decoration-2 underline-offset-4">Tentar pelo arquivo completo</Link>
            </p>
          ) : stories.length ? (
            <div ref={gradeRef} className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {stories.slice(0, 4).map((story, i) => (
                <div key={story.id} className="uh-cascata" style={{ "--uh-reveal-atraso": `${i * 90}ms` } as React.CSSProperties}>
                  <StoryCard
                    indice={i}
                    genero={story.genres?.join(" · ")}
                    title={story.title}
                    description={story.description}
                    image={story.image}
                    storyId={story.id}
                    origin={story.origin} ageRating={story.ageRating}
                    gancho={ganchoDaHistoria(story.id)?.gancho}
                    tropes={ganchoDaHistoria(story.id)?.tropes}
                    onClick={() => navigate(`/story/${story.id}`)}
                  />
                  <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
                    {story.chapters.length} {story.chapters.length === 1 ? "capítulo" : "capítulos"}{story.origin === "ai" ? " · novo toda segunda" : ""}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-12 text-sm text-slate-400">O arquivo aguarda a primeira história.</p>
          )}
          <Link to="/home" className="mt-14 inline-flex items-center gap-2 font-bold text-slate-100 underline decoration-[#e8422e] decoration-2 underline-offset-4">
            Ver todas as histórias <ArrowRight size={16} />
          </Link>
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
              titulo="Tire o selo da sua história"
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
      <strong className="uh-numeral block text-3xl text-slate-100">{typeof value === "number" ? <Contador valor={value}/> : value}</strong>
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
