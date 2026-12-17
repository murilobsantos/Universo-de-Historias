import { useEffect, useState } from "react";
import { BookOpen, Compass, Feather, History, Loader2, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import StoryCard from "../components/StoryCard";
import useStories from "../hooks/useStories";
import { useAuth } from "../contexts/AuthContext";
import { API_ENDPOINTS } from "../services/api";

export default function Home() {
  const { stories, loading, error, refreshStories, getTopStories } = useStories();
  const { user } = useAuth();
  const navigate = useNavigate();
  const top = getTopStories().slice(0, 4);
  return <main className="min-h-screen bg-universo-fundo px-4 pb-16 pt-10 text-slate-100 sm:px-8"><div className="mx-auto max-w-7xl"><section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-950 via-slate-900 to-cyan-950 p-7 sm:p-12"><div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl"/><div className="relative max-w-2xl"><p className="inline-flex items-center gap-2 text-sm font-bold text-cyan-200"><Compass size={16}/>DESCOBRIR</p><h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Uma biblioteca feita para explorar.</h1><p className="mt-4 text-lg leading-8 text-slate-300">Histórias publicadas pela comunidade, organizadas em uma experiência de leitura mais calma e pessoal.</p><div className="mt-7 flex flex-wrap gap-3"><Link to="/search" className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-100">Buscar histórias</Link>{user?.role === "author" && <Link to="/nova" className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-bold hover:bg-violet-400"><Feather size={16}/>Escrever</Link>}</div></div></section><ContinueReading/><section className="mt-12"><div className="mb-6 flex items-end justify-between"><div><p className="text-sm font-bold text-cyan-300">BIBLIOTECA</p><h2 className="mt-1 text-2xl font-bold">Histórias recentes</h2></div><span className="text-sm text-slate-500">{stories.length} publicadas</span></div>{loading ? <div className="grid place-items-center gap-3 py-20 text-slate-400"><Loader2 className="animate-spin"/><p className="text-sm">Carregando a biblioteca...</p></div> : error ? <div className="rounded-3xl border border-rose-400/25 bg-rose-400/5 px-6 py-14 text-center"><h3 className="text-lg font-bold">A biblioteca não carregou</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">{error instanceof Error ? error.message : "Tente novamente em alguns minutos."}</p><button onClick={refreshStories} className="mt-5 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-bold hover:bg-violet-400">Tentar de novo</button></div> : stories.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{stories.map((story) => <StoryCard key={story.id} title={story.title} description={story.description} image={story.image} storyId={story.id} origin={story.origin} onClick={() => navigate(`/story/${story.id}`)}/>)}</div> : <Empty/>}</section>{top.length > 0 && <section className="mt-16"><p className="text-sm font-bold text-violet-300">EM ALTA</p><h2 className="mt-1 text-2xl font-bold">Para começar agora</h2><div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{top.map((story) => <StoryCard key={`top-${story.id}`} title={story.title} description={story.description} image={story.image} storyId={story.id} origin={story.origin} onClick={() => navigate(`/story/${story.id}`)}/>)}</div></section>}</div></main>;
}
function Empty() { return <div className="rounded-3xl border border-dashed border-white/15 bg-white/[.025] px-6 py-16 text-center"><BookOpen className="mx-auto text-slate-600" size={34}/><h3 className="mt-4 text-lg font-bold">A biblioteca está aguardando a primeira história</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">Quando autores publicarem, suas obras aparecerão aqui. Essa é uma ótima hora para iniciar uma.</p><Link to="/nova" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-bold hover:bg-violet-400"><Sparkles size={16}/>Criar história</Link></div>; }

type RecentRead = {
  storyId: string;
  chapterId: string;
  readAt?: string;
  title: string;
  image?: string;
  chapterTitle?: string;
};

// "Continuar lendo" a partir de economy.recentReads (gravado pelo backend a
// cada capítulo lido, até 6). Some para deslogado, sem leituras ou se a
// busca falhar — a Home não pode quebrar por causa desta seção.
function ContinueReading() {
  const { user } = useAuth();
  const [reads, setReads] = useState<RecentRead[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!user || !token) {
      setReads([]);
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
  }, [user]);

  if (!user || reads.length === 0) return null;

  return (
    <section className="mt-12">
      <p className="inline-flex items-center gap-2 text-sm font-bold text-pink-300">
        <History size={16} />CONTINUAR LENDO
      </p>
      <h2 className="mt-1 text-2xl font-bold">De onde você parou</h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reads.map((read) => (
          <Link
            key={`${read.storyId}-${read.chapterId}`}
            to={`/story/${read.storyId}/chapter/${read.chapterId}`}
            className="group flex gap-4 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 p-3 transition-colors hover:border-pink-300/40"
          >
            <div className="grid h-20 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-violet-700 to-cyan-700 text-xs font-black">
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
              <h3 className="truncate font-bold group-hover:text-pink-100">{read.title}</h3>
              <p className="mt-1 truncate text-sm text-slate-400">
                {read.chapterTitle || `Capítulo ${read.chapterId}`}
              </p>
              {read.readAt && (
                <p className="mt-1 text-xs text-slate-500">
                  Lido em {new Date(read.readAt).toLocaleDateString("pt-BR")}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
