import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Coins, Heart, Loader2, UserCheck, UserPlus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { API_ENDPOINTS } from "../services/api";
import ChapterComments, { type ChapterComment } from "../components/ChapterComments";
import SupportAuthor from "../components/SupportAuthor";
import StoryCard from "../components/StoryCard";
import BadgeIcon from "../components/BadgeIcon";
import { badgeById } from "../gamification";
import { useAuth } from "../contexts/AuthContext";
import useStories from "../hooks/useStories";
import { ganchoDaHistoria } from "../data/ganchos";

type Story = {
  _id: string;
  title: string;
  author?: { _id: string; username: string; profile?: { pixKey?: string; followers?: (string | { _id: string })[] } };
  chapters: { id: number; title: string }[];
  comments?: ChapterComment[];
  favorites?: (string | { _id: string })[];
};
type Chapter = { id: number; title: string; content: string; authorQuestion?: string };

const includesUser = (list: (string | { _id: string })[] | undefined, userId?: string) =>
  Boolean(userId && (list || []).some((entry) => String(typeof entry === "string" ? entry : entry._id) === String(userId)));

export default function ChapterReader() {
  const { id, chapterId } = useParams<{ id: string; chapterId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getRecommendations } = useStories();
  const [story, setStory] = useState<Story | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [notice, setNotice] = useState("");
  const [newBadgeIds, setNewBadgeIds] = useState<string[]>([]);
  const [favorited, setFavorited] = useState(false);
  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [followFeedback, setFollowFeedback] = useState("");

  useEffect(() => {
    if (!id || !chapterId) return;
    const headers: Record<string, string> = localStorage.getItem("token")
      ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
      : {};
    Promise.all([
      fetch(API_ENDPOINTS.STORY_BY_ID(id), { headers }),
      fetch(`${API_ENDPOINTS.STORY_BY_ID(id)}/chapters/${chapterId}`, { headers }),
    ])
      .then(async ([storyResponse, chapterResponse]) => {
        if (!storyResponse.ok || !chapterResponse.ok) throw new Error();
        return [await storyResponse.json(), await chapterResponse.json()] as [Story, Chapter];
      })
      .then(([loadedStory, loadedChapter]) => {
        setStory(loadedStory);
        setChapter(loadedChapter);
        localStorage.setItem(`last-read-chapter-${id}`, String(loadedChapter.id));
        localStorage.setItem(`chapter-read-${id}-${loadedChapter.id}`, "true");
        if (localStorage.getItem("token")) {
          fetch(`${API_ENDPOINTS.STORY_BY_ID(id)}/chapters/${chapterId}/read`, { method: "POST", headers })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (data?.awarded) {
                setNewBadgeIds(data.newBadges ?? []);
                setNotice(`+${data.coinsGained ?? 5} moedas · +${data.xpGained ?? 0} XP · saldo: ${data.coins}${data.newBadges?.length ? " · Nova conquista desbloqueada!" : ""}`);
              }
            });
        }
      })
      .catch(() => setNotice("Não foi possível carregar este capítulo."));
  }, [id, chapterId]);

  // Estado inicial dos botões de fim de capítulo, do payload da obra.
  useEffect(() => {
    if (!story) return;
    setFavorited(includesUser(story.favorites, user?.id));
    setFollowing(includesUser(story.author?.profile?.followers, user?.id));
  }, [story, user]);

  if (!story || !chapter) {
    return (
      <div className="grid min-h-screen place-items-center bg-universo-fundo text-slate-300">
        <div className="text-center">{notice || <Loader2 className="mx-auto animate-spin" />}</div>
      </div>
    );
  }

  const position = story.chapters.findIndex((item) => item.id === chapter.id);
  const previous = story.chapters[position - 1];
  const next = story.chapters[position + 1];
  const isOwnStory = Boolean(user && story.author && String(story.author._id) === String(user.id));
  const recommendations = getRecommendations(story._id).slice(0, 3);

  const toggle = async (kind: "favorite" | "follow") => {
    if (!user || !localStorage.getItem("token")) return navigate("/login");
    if (followBusy) return;
    setFollowBusy(true);
    setFollowFeedback("");
    try {
      const url = kind === "favorite"
        ? API_ENDPOINTS.FAVORITE_STORY(story._id)
        : API_ENDPOINTS.FOLLOW_USER(story.author?._id || "");
      const response = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Não foi possível atualizar agora.");
      if (kind === "favorite") setFavorited(Boolean(data.favorited));
      else setFollowing(Boolean(data.following));
    } catch (error) {
      setFollowFeedback(error instanceof Error ? error.message : "Não foi possível atualizar agora.");
    } finally {
      setFollowBusy(false);
    }
  };

  const toggleButton = (active: boolean) =>
    `inline-flex min-h-[44px] items-center gap-2 border px-4 py-2 text-sm font-bold transition disabled:opacity-50 ${
      active
        ? "border-[#e8422e] text-[#b02e1e]"
        : "border-[#12140f]/30 text-[#3a3c33] hover:border-[#e8422e] hover:text-[#12140f]"
    }`;

  return (
    <main className="min-h-screen bg-universo-fundo">
      <div className="uh-leitura relative overflow-hidden px-[7%] py-12 sm:py-20">
        <span className="uh-ideograma right-[2%] top-4 text-[10rem]" style={{ color: "rgb(18 20 15 / 0.05)" }} aria-hidden="true">書</span>
        <article className="relative mx-auto max-w-3xl">
          <Link to={`/story/${story._id}`} className="uh-eyebrow inline-flex items-center gap-2 text-[#6f6d64] hover:text-[#12140f]">
            <ArrowLeft size={16} />Voltar para {story.title}
          </Link>
          <header className="mt-12 border-b border-[#12140f]/20 pb-10">
            <p className="uh-eyebrow flex items-center gap-4 text-[#6f6d64]">
              <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />{story.title}
            </p>
            <h1 className="mt-5 text-4xl font-black text-[#12140f] sm:text-6xl">{chapter.title}</h1>
            <p className="uh-numeral mt-5 text-lg text-[#6f6d64]">Capítulo {position + 1} de {story.chapters.length}</p>
            {notice && (
              <p className="mt-5 inline-flex items-center gap-2 border border-[#e8422e]/40 px-3 py-1.5 text-xs font-bold text-[#b02e1e]">
                <Coins size={14} />{notice}
                {newBadgeIds.map((badgeId) => {
                  const badge = badgeById(badgeId);
                  return badge ? <BadgeIcon key={badgeId} badge={badge} size={26} /> : null;
                })}
              </p>
            )}
          </header>
          <div className="uh-leitura-corpo mx-auto max-w-2xl py-12">
            {chapter.content.split("\n").filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          {story.author?.profile?.pixKey && (
            <div className="flex flex-col items-start gap-3 border-t border-[#12140f]/20 py-8 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-6 text-[#3a3c33]">
                Gostou do capítulo? Apoie <strong>{story.author.username}</strong> direto via Pix —{" "}
                <span className="font-bold text-[#b02e1e]">100% vai pro autor</span>, o Universo não fica com nada.
              </p>
              <SupportAuthor authorName={story.author.username} pixKey={story.author.profile.pixKey} variant="paper" />
            </div>
          )}
          <nav className="flex items-center justify-between border-t border-[#12140f]/20 pt-8">
            {previous ? (
              <button onClick={() => navigate(`/story/${story._id}/chapter/${previous.id}`)} className="inline-flex items-center gap-2 text-sm font-bold text-[#3a3c33] hover:text-[#12140f]">
                <ArrowLeft size={16} />Anterior
              </button>
            ) : <span />}
            {next ? (
              <button onClick={() => navigate(`/story/${story._id}/chapter/${next.id}`)} className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold hover:bg-amber-500">
                Próximo<ArrowRight size={16} />
              </button>
            ) : (
              <Link to={`/story/${story._id}`} className="inline-flex items-center gap-2 text-sm font-bold text-[#b02e1e]">
                <BookOpen size={16} />Voltar à obra
              </Link>
            )}
          </nav>
          {!isOwnStory && (
            <div className="mt-8 flex flex-col items-start gap-3 border-t border-[#12140f]/20 py-8 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-6 text-[#3a3c33]">
                {next
                  ? "Quer saber quando sair o próximo capítulo?"
                  : "Você chegou ao capítulo mais recente. Quer saber quando sair o próximo?"}{" "}
                <span className="text-[#6f6d64]">Avisamos no sino, sem spam.</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void toggle("favorite")} disabled={followBusy} aria-pressed={favorited} className={toggleButton(favorited)}>
                  <Heart size={16} className={favorited ? "fill-[#e8422e] text-[#e8422e]" : ""} />
                  {favorited ? "Favoritada" : "Favoritar história"}
                </button>
                {story.author && (
                  <button type="button" onClick={() => void toggle("follow")} disabled={followBusy} aria-pressed={following} className={toggleButton(following)}>
                    {following ? <UserCheck size={16} /> : <UserPlus size={16} />}
                    {following ? `Seguindo ${story.author.username}` : `Seguir ${story.author.username}`}
                  </button>
                )}
              </div>
              {followFeedback && <p className="text-xs font-bold text-[#b02e1e]">{followFeedback}</p>}
            </div>
          )}
        </article>
      </div>
      <section className="px-[7%] py-16 text-slate-100">
        <div className="mx-auto max-w-3xl">
          {recommendations.length > 0 && (
            <div className="pb-14">
              <p className="uh-eyebrow flex items-center gap-4 text-slate-400">
                <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />Continue no Universo
              </p>
              <div className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-3">
                {recommendations.map((item, index) => (
                  <StoryCard
                    key={item.id}
                    indice={index}
                    genero={item.genres?.[0]}
                    title={item.title}
                    description={item.description}
                    image={item.image}
                    storyId={item.id}
                    origin={item.origin}
                    ageRating={item.ageRating}
                    gancho={ganchoDaHistoria(item.id)?.gancho}
                    tropes={ganchoDaHistoria(item.id)?.tropes}
                    onClick={() => navigate(`/story/${item.id}`)}
                  />
                ))}
              </div>
            </div>
          )}
          <p className="uh-eyebrow flex items-center gap-4 text-slate-400">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />À margem do capítulo
          </p>
          <ChapterComments
            key={`${story._id}-${chapter.id}`}
            storyId={story._id}
            chapterId={chapter.id}
            initialComments={story.comments ?? []}
            authorQuestion={chapter.authorQuestion}
          />
        </div>
      </section>
    </main>
  );
}
