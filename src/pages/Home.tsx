import React, { useEffect, useState } from "react";
import { BookOpen, Compass, Feather, History, Loader2, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import StoryCard from "../components/StoryCard";
import useStories from "../hooks/useStories";
import { ganchoDaHistoria } from "../data/ganchos";
import { useAuth } from "../contexts/AuthContext";
import { API_ENDPOINTS } from "../services/api";
import useReveal from "../hooks/useReveal";
import { loadLocalReads } from "../readingProgress";

export default function Home() {
  const { stories, loading, error, refreshStories, getTopStories } = useStories();
  const { user } = useAuth();
  const navigate = useNavigate();
  const top = getTopStories().slice(0, 4);
  const revelar = useReveal<HTMLElement>();
  return <main ref={revelar} className="min-h-screen bg-universo-fundo text-slate-100"><div><section className="relative overflow-hidden px-[7%] pb-10 pt-10 sm:pb-12 sm:pt-14"><span className="uh-ideograma right-[2%] top-2 text-[9rem]" aria-hidden="true">書</span><div className="uh-reveal relative max-w-3xl"><p className="uh-eyebrow flex items-center gap-4 text-slate-400"><span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true"/>O arquivo — descobrir</p><h1 className="mt-4 text-4xl font-black sm:text-6xl">Um arquivo feito para <span className="uh-mito">explorar.</span></h1><p className="mt-4 max-w-xl leading-7 text-slate-300">Histórias publicadas pela comunidade, organizadas em uma experiência de leitura mais calma e pessoal.</p><div className="mt-6 flex flex-wrap items-center gap-6"><Link to="/search" className="uh-enso" aria-label="Buscar histórias"><Compass size={22}/></Link><Link to="/search" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">Buscar histórias</Link>{user?.role === "author" && <Link to="/nova" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-slate-100"><Feather size={15}/>Escrever</Link>}</div></div></section><ContinueReading stories={stories}/><section className="uh-faixa-papel relative overflow-hidden px-[7%] py-12 sm:py-16"><span className="uh-ideograma right-[2%] top-4 text-[11rem]" aria-hidden="true">開</span><div className="relative"><div className="uh-reveal mb-8 flex items-end justify-between gap-4"><div><p className="uh-eyebrow flex items-center gap-4 text-slate-500"><span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true"/>Arquivo</p><h2 className="mt-3 text-3xl font-black sm:text-4xl">Histórias <span className="uh-mito">recentes</span></h2></div><span className="uh-numeral text-xl text-slate-500">{stories.length} abertas</span></div>{loading ? <div className="grid place-items-center gap-3 py-20 text-slate-400"><Loader2 className="animate-spin"/><p className="text-sm">Abrindo o arquivo...</p></div> : error ? <div className="border-y border-[#e8422e]/40 px-6 py-14 text-center"><h3 className="text-lg font-bold">O arquivo não carregou</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">{error instanceof Error ? error.message : "Tente novamente em alguns minutos."}</p><button onClick={refreshStories} className="mt-5 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold hover:bg-amber-500">Tentar de novo</button></div> : stories.length ? <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{stories.map((story, i) => <div key={story.id} className="uh-cascata" style={{ "--uh-reveal-atraso": `${(i % 4) * 70}ms` } as React.CSSProperties}><StoryCard indice={i} genero={story.genres?.[0]} title={story.title} description={story.description} image={story.image} storyId={story.id} origin={story.origin} ageRating={story.ageRating} gancho={ganchoDaHistoria(story.id)?.gancho} tropes={ganchoDaHistoria(story.id)?.tropes} onClick={() => navigate(`/story/${story.id}`)}/></div>)}</div> : <Empty/>}</div></section>{top.length > 0 && <section className="relative overflow-hidden px-[7%] py-14 sm:py-20"><p className="uh-reveal uh-eyebrow flex items-center gap-4 text-slate-400"><span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true"/>Em alta</p><h2 className="mt-4 text-4xl font-black sm:text-5xl">Para começar <span className="uh-mito">agora</span></h2><div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">{top.map((story, i) => <div key={`top-${story.id}`} className="uh-cascata" style={{ "--uh-reveal-atraso": `${i * 70}ms` } as React.CSSProperties}><StoryCard indice={i} genero={story.genres?.[0]} title={story.title} description={story.description} image={story.image} storyId={story.id} origin={story.origin} ageRating={story.ageRating} gancho={ganchoDaHistoria(story.id)?.gancho} tropes={ganchoDaHistoria(story.id)?.tropes} onClick={() => navigate(`/story/${story.id}`)}/></div>)}</div></section>}</div></main>;
}
function Empty() { return <div className="border-y border-[#12140f]/25 px-6 py-16 text-center"><BookOpen className="mx-auto text-slate-600" size={34}/><h3 className="mt-4 text-lg font-bold">O arquivo aguarda a primeira história</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">Quando autores publicarem, suas obras aparecerão aqui. Essa é uma ótima hora para iniciar uma.</p><Link to="/nova" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold hover:bg-amber-500"><Sparkles size={16}/>Criar história</Link></div>; }

type RecentRead = {
  storyId: string;
  chapterId: string;
  readAt?: string;
  title: string;
  image?: string;
  chapterTitle?: string;
  chapterNumber?: number | null;
  chapterCount?: number;
  unread?: number;
};

// "Continuar lendo": logado vem do backend (recentReads); visitante sem
// conta vem do progresso salvo no aparelho, com selo de capítulos novos
// desde a última leitura. Some sem leituras ou se a busca falhar — a
// Home não pode quebrar por causa desta seção.
function ContinueReading({ stories }: { stories: { id: string | number; chapters?: unknown[] }[] }) {
  const { user } = useAuth();
  const [reads, setReads] = useState<RecentRead[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!user || !token) {
      // Anônimo: progresso local + capítulos publicados desde então.
      const local = loadLocalReads().map((read) => {
        const story = stories.find((item) => String(item.id) === read.storyId);
        const currentCount = story?.chapters?.length ?? read.chapterCount;
        const unread = Math.max(0, currentCount - read.chapterCount);
        return {
          storyId: read.storyId,
          chapterId: String(read.chapterId),
          readAt: read.updatedAt,
          title: read.title,
          image: read.image,
          chapterTitle: read.chapterTitle,
          chapterNumber: read.chapterNumber,
          chapterCount: currentCount,
          unread,
        };
      });
      setReads(local.slice(0, 6));
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(API_ENDPOINTS.MY_RECENT_READS, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!cancelled && Array.isArray(data.recentReads)) {
          setReads(data.recentReads.slice(0, 6));
        }
      } catch {
        /* seção opcional: silêncio em erro de rede */
      }
    })();
    return () => { cancelled = true; };
  }, [user, stories]);

  if (reads.length === 0) return null;

  return (
    <section className="px-[7%] pb-12">
      <p className="uh-eyebrow inline-flex items-center gap-3 text-slate-400">
        <History size={16} />CONTINUAR LENDO
      </p>
      <h2 className="mt-4 text-3xl font-black">De onde você <span className="uh-mito">parou</span></h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reads.map((read) => (
          <Link
            key={`${read.storyId}-${read.chapterId}`}
            to={`/story/${read.storyId}/chapter/${read.chapterId}`}
            className="group flex gap-4 border-b border-white/15 py-4 transition-colors hover:border-[#e8422e]/60"
          >
            <div className="grid h-20 w-14 shrink-0 place-items-center overflow-hidden bg-slate-900 text-xs font-black">
              {read.image ? (
                <img
                  src={read.image}
                  alt={`Capa de ${read.title}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
              ) : "UH"}
            </div>
            <div className="min-w-0 self-center">
              <h3 className="truncate font-bold group-hover:text-slate-100">{read.title}</h3>
              <p className="mt-1 truncate text-sm text-slate-400">
                {read.chapterNumber && read.chapterCount
                  ? `Capítulo ${read.chapterNumber} de ${read.chapterCount}`
                  : read.chapterTitle || `Capítulo ${read.chapterId}`}
                {read.chapterNumber && read.chapterTitle ? ` · ${read.chapterTitle}` : ""}
              </p>
              {(read.unread ?? 0) > 0 ? (
                <p className="mt-1 inline-block bg-[#e8422e] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                  {read.unread === 1 ? "1 capítulo novo" : `${read.unread} capítulos novos`}
                </p>
              ) : read.readAt ? (
                <p className="mt-1 text-xs text-slate-500">
                  Lido em {new Date(read.readAt).toLocaleDateString("pt-BR")}
                </p>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
