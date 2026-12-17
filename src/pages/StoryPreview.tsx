import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Loader2, Share2 } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { API_ENDPOINTS } from "../services/api";
import OriginBadge from "../components/OriginBadge";

// Página de prévia (/previa/:id): destino dos anúncios estilo WebNovel.
// Mostra o começo do primeiro capítulo, corta no gancho e chama para a
// história completa. Só obra publicada aparece (a API já garante isso);
// o trecho é recorte do que a página da história já expõe, sem vazar
// capítulo além do primeiro.
type PreviewData = {
  _id: string;
  title: string;
  description: string;
  image?: string;
  origin?: string;
  author?: { _id: string; username: string };
  genres?: string[];
  chapters?: { id: number; title: string; content?: string }[];
};

const MAX_PARAGRAPHS = 7;
const MAX_CHARS = 1600;

function excerpt(content: string): string[] {
  const paragraphs = content.split(/\n\s*\n|\n/).map((part) => part.trim()).filter(Boolean);
  const picked: string[] = [];
  let chars = 0;
  for (const paragraph of paragraphs) {
    if (picked.length >= MAX_PARAGRAPHS || chars + paragraph.length > MAX_CHARS) break;
    picked.push(paragraph);
    chars += paragraph.length;
  }
  return picked.length ? picked : paragraphs.slice(0, 1);
}

export default function StoryPreview() {
  const { id } = useParams<{ id: string }>();
  const [story, setStory] = useState<PreviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(API_ENDPOINTS.STORY_BY_ID(id))
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setStory)
      .catch(() => setFeedback("Esta prévia não está disponível."))
      .finally(() => setLoading(false));
  }, [id]);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFeedback("Link da prévia copiado — é esse que vai no anúncio.");
    } catch {
      setFeedback("Copie o endereço desta página para compartilhar.");
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#080b1c] text-slate-300">
        <Loader2 className="animate-spin" />
      </div>
    );
  }
  if (!story) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#080b1c] px-4 text-slate-200">
        <div className="text-center">
          <p>{feedback}</p>
          <Link className="mt-4 inline-block text-cyan-300" to="/home">Explorar histórias</Link>
        </div>
      </main>
    );
  }

  const firstChapter = story.chapters?.[0];
  const paragraphs = firstChapter?.content ? excerpt(firstChapter.content) : [];

  return (
    <main className="min-h-screen bg-[#080b1c] px-4 py-10 text-slate-100 sm:px-8">
      <article className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[.22em] text-cyan-300">Prévia · Universo de Histórias</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <OriginBadge origin={story.origin} />
          {story.genres?.map((genre) => (
            <span key={genre} className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-bold text-cyan-100">
              {genre}
            </span>
          ))}
        </div>
        <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">{story.title}</h1>
        <p className="mt-3 text-sm text-slate-400">
          Por {story.author?.username || "Autor desconhecido"}
          {story.origin === "ai" && " · obra gerada com IA, rotulada como História de IA"}
        </p>
        {story.description && <p className="mt-5 leading-7 text-slate-300">{story.description}</p>}

        {paragraphs.length > 0 && (
          <section className="relative mt-9 rounded-3xl border border-white/10 bg-[#111a2d] p-6 sm:p-9">
            {firstChapter && <h2 className="text-sm font-bold uppercase tracking-[.18em] text-violet-300">{firstChapter.title}</h2>}
            <div className="mt-5 space-y-5 text-[17px] leading-8 text-slate-200">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 rounded-b-3xl bg-gradient-to-t from-[#111a2d] to-transparent" />
            <p className="relative mt-2 text-center text-lg font-black text-slate-100">E então…</p>
          </section>
        )}

        <div className="mt-8 flex flex-col items-center gap-3">
          <Link
            to={`/story/${story._id}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-500 px-6 py-4 text-base font-black transition hover:bg-violet-400 sm:w-auto sm:min-w-96"
          >
            <BookOpen size={19} />
            Continue lendo no Universo de Histórias
            <ArrowRight size={19} />
          </Link>
          <button
            onClick={share}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold hover:border-cyan-300/60"
          >
            <Share2 size={16} />
            Copiar link da prévia
          </button>
          {feedback && <p className="text-sm text-cyan-200">{feedback}</p>}
        </div>
      </article>
    </main>
  );
}
