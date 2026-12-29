import { useEffect, useMemo, useState } from "react";
import { Award, BookOpen, Check, ChevronRight, Download, Edit3, Eye, Feather, Heart, Library, Loader2, MessageCircle, Palette, Quote, Save, Share2, Sparkles, Star, Trophy, UserCheck, UserPlus, Users, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import observatoryTheme from "../assets/profile-themes/observatorio-celeste.webp";
import papelTintaTheme from "../assets/profile-themes/papel-e-tinta.webp";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import OriginBadge from "../components/OriginBadge";
import { AgeRatingBadge } from "../components/AgeRating";
import BadgeIcon from "../components/BadgeIcon";
import SupportAuthor from "../components/SupportAuthor";
import { useSeo } from "../hooks/useSeo";
import useReveal from "../hooks/useReveal";
import Contador from "../components/Contador";
import ArteAnimada from "../components/ArteAnimada";
import { ANIMADOS_POR_ID, COSMETICOS_ANIMADOS } from "../cosmeticosAnimados";
import { badgeById, badgeCatalog, maxSelectedBadges, type Gamification } from "../gamification";

type ProfileData = { _id: string; username: string; email?: string; role: "author" | "reader"; profile?: { avatar?: string; bio?: string; pixKey?: string; backgroundImage?: string; title?: string; favoriteQuote?: { text?: string; source?: string }; selectedBadges?: string[]; badges?: string[]; showcases?: string[]; followers?: ({ _id: string } | string)[]; following?: ({ _id: string } | string)[]; equipped?: { theme?: string; frame?: string; showcase?: string; banner?: string; seal?: string } }; stats?: { storiesRead?: number; storiesCreated?: number; totalReads?: number }; gamification?: Gamification; economy?: { coins?: number; recentReads?: { storyId: string; chapterId: string; readAt: string }[] }; createdAt?: string };
type StoryPreview = { _id: string; title: string; description: string; image?: string; chapters?: { id: number }[]; views?: number; origin?: string; ageRating?: string };
type Dashboard = {
  totals: { stories: number; published: number; views: number; chapterReads: number; favorites: number; likes: number; comments: number; followers: number };
  stories: { _id: string; title: string; status: string; views: number; chapterReads: number; favorites: number; comments: number }[];
  topChapters: { storyId: string; storyTitle: string; id: number; title: string; reads: number; scheduled: boolean }[];
  recentComments: { _id: string; storyId: string; storyTitle: string; chapterId: number | null; text: string; date: string; user: { username: string } | null }[];
};

const safeDataUrl = (value?: string) => value?.startsWith("data:") ? value : "";
// Nomes de exibição dos cosméticos (ids internos nunca aparecem na tela;
// mesmos nomes da Oficina do Pavilhão).
const COSMETIC_NAMES: Record<string, string> = {
  "theme:cosmic": "Cosmos profundo",
  "theme:nebula": "Observatório celeste",
  "frame:aurora": "Aurora",
  "frame:gold": "Moldura dourada",
  "frame:bambu-ameixeira": "Bambu e ameixeira",
  "showcase:library": "Biblioteca",
  "showcase:featured": "Em destaque",
  "banner:biblioteca-noturna": "Biblioteca noturna",
  "banner:pavilhao-nuvens": "Pavilhão nas nuvens",
  "theme:papel-tinta": "Papel e tinta",
  "frame:carvao": "Moldura de carvão",
  "frame:pinheiro-lua": "Pinheiro e lua",
  "banner:vale-nevoa": "Vale da névoa",
  "banner:rio-lanternas": "Rio das lanternas",
  "banner:espadachim-lua": "Espadachim sob a lua",
  "banner:ponte-bambuzal": "Ponte do bambuzal",
  "banner:pavilhao-amanhecer": "Pavilhão do amanhecer",
  "banner:chuva-rua-antiga": "Chuva na rua antiga",
  "banner:dragao-tempestade": "Dragão da tempestade",
  "banner:templo-cerejeiras": "Templo das cerejeiras",
  "banner:lobo-lua": "Lobo sob a lua",
  "banner:ruinas-submersas": "Ruínas submersas",
  "banner:caravana-deserto": "Caravana do deserto",
  "seal:enso": "Selo enso",
  "banner:ilhas-flutuantes": "Ilhas flutuantes",
  "banner:forja-ferreiro": "Forja do ferreiro",
  "banner:biblioteca-lanternas": "Biblioteca das lanternas",
  "banner:fenix-bordos": "Fênix dos bordos",
  "banner:vila-pescadores": "Vila de pescadores",
  "banner:observatorio-via-lactea": "Observatório da Via Láctea",
  "banner:duelo-lago-gelado": "Duelo no lago congelado",
  "seal:vermelhao": "Selo vermelhão",
  "seal:tinta": "Selo de tinta",
  "showcase:arquivo": "Arquivo do cronista",
  ...Object.fromEntries(COSMETICOS_ANIMADOS.map((item) => [item.id, item.name])),
};
const cosmeticName = (id: string) =>
  COSMETIC_NAMES[id] || id.split(":").slice(1).join(" ").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
const defaultTheme = "linear-gradient(116deg, #171913 0%, #12140f 45%, #171913 100%)";

export default function Profile() {
  const revelar = useReveal<HTMLElement>();
  const { id, username } = useParams<{ id: string; username: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [stories, setStories] = useState<StoryPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [draft, setDraft] = useState({ bio: "", avatar: "", backgroundImage: "", title: "", quote: "", quoteSource: "", pixKey: "", selectedBadges: [] as string[] });
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [exportBusy, setExportBusy] = useState<"" | "json" | "md">("");
  const [exportFeedback, setExportFeedback] = useState("");
  const [followBusy, setFollowBusy] = useState(false);
  const [followFeedback, setFollowFeedback] = useState("");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [shareFeedback, setShareFeedback] = useState("");

  useEffect(() => { if (!id && !username) return; void loadProfile(); }, [id, username]);
  const loadProfile = async () => {
    setLoading(true);
    try {
      const profileResponse = await fetch(username ? API_ENDPOINTS.USER_BY_USERNAME(username) : API_ENDPOINTS.USER_BY_ID(id!));
      if (!profileResponse.ok) throw new Error();
      const loaded: ProfileData = await profileResponse.json();
      const storiesResponse = await fetch(`${API_ENDPOINTS.USERS}/${loaded._id}/stories?limit=5`);
      setProfile(loaded);
      setDraft({ bio: loaded.profile?.bio || "", avatar: safeDataUrl(loaded.profile?.avatar), backgroundImage: safeDataUrl(loaded.profile?.backgroundImage), title: loaded.profile?.title || "", quote: loaded.profile?.favoriteQuote?.text || "", quoteSource: loaded.profile?.favoriteQuote?.source || "", pixKey: loaded.profile?.pixKey || "", selectedBadges: loaded.gamification?.selectedBadges || loaded.profile?.selectedBadges || [] });
      if (storiesResponse.ok) setStories((await storiesResponse.json()).stories || []);
    } catch { setFeedback("Não foi possível carregar este pavilhão."); }
    finally { setLoading(false); }
  };
  const isOwner = Boolean(user && profile && (String(user.id) === String(profile._id) || user.email === profile.email));
  useEffect(() => {
    if (!isOwner) return;
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch(API_ENDPOINTS.MY_DASHBOARD, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data) setDashboard(data); })
      .catch(() => undefined);
  }, [isOwner]);
  useSeo(profile ? {
    title: `${profile.username} · Universo de Histórias`,
    description: profile.profile?.bio || `${profile.username} no Universo de Histórias — obras, capítulos e apoio direto ao autor.`,
    canonicalPath: `/autor/${encodeURIComponent(profile.username)}`,
    type: "profile",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Person",
      name: profile.username,
      url: `https://universohistorias.vercel.app/autor/${encodeURIComponent(profile.username)}`,
      ...(profile.profile?.bio ? { description: profile.profile.bio } : {}),
    },
  } : {});
  const shareProfile = async () => {
    if (!profile) return;
    const url = `${window.location.origin}/autor/${encodeURIComponent(profile.username)}`;
    try {
      if (navigator.share) { await navigator.share({ title: `${profile.username} · Universo de Histórias`, url }); return; }
      await navigator.clipboard.writeText(url);
      setShareFeedback("Link do pavilhão copiado.");
    } catch { setShareFeedback(url); }
  };
  const theme = profile?.profile?.equipped?.theme || "theme:cosmic";
  const frame = profile?.profile?.equipped?.frame || "frame:aurora";
  const showcase = profile?.profile?.equipped?.showcase || "showcase:library";
  const earnedBadges = profile?.gamification?.badges || profile?.profile?.badges || [];
  const badges = (profile?.gamification?.selectedBadges || profile?.profile?.selectedBadges || [])
    .filter((id) => earnedBadges.includes(id)).slice(0, maxSelectedBadges);
  const isAuthor = profile?.role === "author";
  // XP/nível vêm persistidos do backend (docs/GAMIFICACAO.md), não de conta local.
  const level = profile?.gamification?.level || 1;
  const xpTotal = profile?.gamification?.xp || 0;
  const xpProgress = profile?.gamification?.progressPercent || 0;
  const xpToNextLevel = profile?.gamification?.xpToNextLevel;
  const avatar = safeDataUrl(profile?.profile?.avatar);
  const banner = safeDataUrl(profile?.profile?.backgroundImage);
  const name = profile?.username || "Viajante";
  const initials = name.slice(0, 2).toUpperCase();
  const themeArt: Record<string, string> = { "theme:nebula": observatoryTheme, "theme:papel-tinta": papelTintaTheme };
  const artTheme = Boolean(themeArt[theme]);
  const outerStyle = artTheme ? { backgroundImage: `linear-gradient(90deg, rgba(6,9,23,.82), rgba(6,9,23,.46), rgba(6,9,23,.84)), url(${themeArt[theme]})`, backgroundSize: "cover", backgroundAttachment: "fixed", backgroundPosition: "center" } : { background: defaultTheme };
  const bannerArt: Record<string, string> = { "banner:biblioteca-noturna": "/assets/banners/biblioteca-noturna.webp", "banner:pavilhao-nuvens": "/assets/banners/pavilhao-nuvens.webp", "banner:vale-nevoa": "/assets/banners/vale-da-nevoa.webp", "banner:rio-lanternas": "/assets/banners/rio-das-lanternas.webp", "banner:espadachim-lua": "/assets/banners/espadachim-lua.webp" , "banner:ponte-bambuzal": "/assets/banners/ponte-bambuzal.webp", "banner:pavilhao-amanhecer": "/assets/banners/pavilhao-amanhecer.webp", "banner:chuva-rua-antiga": "/assets/banners/chuva-rua-antiga.webp", "banner:dragao-tempestade": "/assets/banners/dragao-tempestade.webp", "banner:templo-cerejeiras": "/assets/banners/templo-cerejeiras.webp", "banner:lobo-lua": "/assets/banners/lobo-lua.webp", "banner:ruinas-submersas": "/assets/banners/ruinas-submersas.webp", "banner:caravana-deserto": "/assets/banners/caravana-deserto.webp", "banner:ilhas-flutuantes": "/assets/banners/ilhas-flutuantes.webp", "banner:forja-ferreiro": "/assets/banners/forja-ferreiro.webp", "banner:biblioteca-lanternas": "/assets/banners/biblioteca-lanternas.webp", "banner:fenix-bordos": "/assets/banners/fenix-bordos.webp", "banner:vila-pescadores": "/assets/banners/vila-pescadores.webp", "banner:observatorio-via-lactea": "/assets/banners/observatorio-via-lactea.webp", "banner:duelo-lago-gelado": "/assets/banners/duelo-lago-gelado.webp" };
  for (const item of COSMETICOS_ANIMADOS) if (item.id.startsWith("banner:") && item.artwork) bannerArt[item.id] = item.artwork;
  const equippedBannerId = profile?.profile?.equipped?.banner || "";
  const equippedBanner = bannerArt[equippedBannerId] || "";
  const bannerEfeito = ANIMADOS_POR_ID[equippedBannerId]?.efeito;
  const frameArt: Record<string, string> = { "frame:gold": "/assets/frames/moldura-dourada.png", "frame:bambu-ameixeira": "/assets/frames/moldura-bambu-ameixeira.png", "frame:pinheiro-lua": "/assets/frames/moldura-pinheiro-lua.webp", "frame:pinheiro-lua-vivo": "/assets/frames/moldura-pinheiro-lua.webp" };
  const portraitStyle = equippedBanner ? { backgroundImage: `linear-gradient(90deg, rgba(8,20,32,.78), rgba(8,20,32,.15)), url(${equippedBanner})`, backgroundSize: "cover", backgroundPosition: "center" } : banner ? { backgroundImage: `linear-gradient(90deg, rgba(9,14,31,.82), rgba(9,14,31,.18)), url(${banner})`, backgroundSize: "cover", backgroundPosition: "center" } : artTheme ? { backgroundImage: `linear-gradient(90deg, rgba(9,14,31,.82), rgba(9,14,31,.2)), url(${themeArt[theme]})`, backgroundSize: "cover", backgroundPosition: "center 38%" } : { background: "linear-gradient(100deg,#171913,#171913,#3a3c33)" };
  const frameStyle = frame === "frame:gold" ? "bg-gradient-to-br from-[#f4efe1] via-amber-400 to-[#b02e1e]" : (frame === "frame:carvao" || frame === "frame:carvao-vivo") ? "bg-gradient-to-br from-[#3a3c33] via-[#171913] to-[#0d0f0b]" : "bg-gradient-to-br from-amber-600 via-teal-300 to-emerald-400";
  const seal = profile?.profile?.equipped?.seal || "";
  const sealArt = (seal === "seal:enso" || seal === "seal:enso-vivo") ? "/assets/seals/selo-enso.webp" : "";
  const sealVivo = seal.endsWith("-vivo");
  const sealStamp = (seal === "seal:vermelhao" || seal === "seal:vermelhao-vivo") ? { ideograma: "史", className: "bg-[#b02e1e] text-[#f4efe1]" } : seal === "seal:tinta" ? { ideograma: "書", className: "bg-[#232a20] text-[#f4efe1] ring-1 ring-[#f4efe1]/40" } : null;

  const save = async () => {
    const token = localStorage.getItem("token"); if (!token) return;
    setSaving(true); setFeedback("");
    try {
      const response = await fetch(API_ENDPOINTS.UPDATE_PROFILE, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ profile: { bio: draft.bio, avatar: draft.avatar, backgroundImage: draft.backgroundImage, title: draft.title, favoriteQuote: { text: draft.quote, source: draft.quoteSource }, pixKey: draft.pixKey.trim(), selectedBadges: draft.selectedBadges } }) });
      if (!response.ok) throw new Error();
      const updated = await response.json(); setProfile(updated); setEditing(false);
    } catch { setFeedback("Não foi possível salvar as alterações."); } finally { setSaving(false); }
  };
  const toggleBadge = (id: string) => setDraft(current => ({
    ...current,
    selectedBadges: current.selectedBadges.includes(id)
      ? current.selectedBadges.filter((badgeId) => badgeId !== id)
      : current.selectedBadges.length >= maxSelectedBadges ? current.selectedBadges : [...current.selectedBadges, id],
  }));
  const readFile = (file: File, field: "avatar" | "backgroundImage") => { const reader = new FileReader(); reader.onload = () => setDraft(current => ({ ...current, [field]: String(reader.result) })); reader.readAsDataURL(file); };
  // Contadores e estado "seguindo" vêm de profile.followers/following
  // (populados na API); sincroniza quando perfil ou sessão chegam.
  useEffect(() => {
    if (!profile) return;
    const followers = profile.profile?.followers || [];
    setFollowersCount(followers.length);
    setFollowingCount(profile.profile?.following?.length || 0);
    setIsFollowing(Boolean(user && followers.some(follower => String(typeof follower === "string" ? follower : follower._id) === String(user.id))));
  }, [profile, user]);
  const toggleFollow = async () => {
    if (!profile || followBusy) return;
    const token = localStorage.getItem("token");
    if (!user || !token) { navigate("/login"); return; }
    setFollowBusy(true); setFollowFeedback("");
    try {
      const response = await fetch(API_ENDPOINTS.FOLLOW_USER(profile._id), { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setIsFollowing(Boolean(data.following));
      if (typeof data.followersCount === "number") setFollowersCount(data.followersCount);
    } catch { setFollowFeedback("Não foi possível atualizar. Tente de novo."); }
    finally { setFollowBusy(false); }
  };
  // Exportação das próprias histórias (JSON/Markdown): a rota autenticada
  // só devolve obras do dono da sessão, com capítulos completos.
  const exportStories = async (format: "json" | "md") => {
    const token = localStorage.getItem("token");
    if (!token || exportBusy) return;
    setExportBusy(format); setExportFeedback("");
    try {
      const response = await fetch(API_ENDPOINTS.MY_EXPORT(format), { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const filename = disposition.match(/filename="([^"]+)"/)?.[1] || `universo-historias.${format}`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = filename; link.click();
      URL.revokeObjectURL(url);
      setExportFeedback("Arquivo baixado. Guarde onde quiser — suas histórias são suas.");
    } catch { setExportFeedback("Não foi possível exportar agora. Tente de novo."); }
    finally { setExportBusy(""); }
  };
  if (loading) return <div className="grid min-h-screen place-items-center bg-universo-fundo text-slate-300"><Loader2 className="animate-spin" /></div>;
  if (!profile) return <div className="grid min-h-screen place-items-center bg-universo-fundo text-slate-200">{feedback || "Perfil não encontrado."}</div>;

  return <main ref={revelar} className="min-h-screen bg-universo-profundo pb-16 text-slate-100" style={outerStyle}>
    <div className="min-h-screen bg-universo-profundo/55"><div>
      <section className="relative overflow-hidden" style={portraitStyle}>{bannerEfeito && <ArteAnimada efeito={bannerEfeito} />}<span className="uh-ideograma right-[2%] top-2 text-[10rem]" aria-hidden="true">書</span>
        <div className="relative mx-auto flex min-h-72 w-full max-w-6xl flex-col justify-end bg-gradient-to-t from-universo-veu via-universo-veu/42 to-transparent px-[7%] pb-10 pt-24">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div className="flex items-end gap-4"><div className={`relative h-28 w-28 shrink-0 p-1.5 ${frameArt[frame] ? "" : frameStyle}`}><div className="grid h-full w-full place-items-center overflow-hidden rounded-full border-4 border-universo-painel bg-slate-800 text-3xl font-black">{avatar ? <img src={avatar} alt="Avatar" className="h-full w-full object-cover" /> : initials}</div>{frameArt[frame] && <img src={frameArt[frame]} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-contain" />}{ANIMADOS_POR_ID[frame]?.efeito === "moldura" && <ArteAnimada efeito="moldura" />}</div><div><p className="uh-eyebrow flex items-center gap-3 text-slate-300"><span className="inline-block h-px w-8 bg-[#e8422e]" aria-hidden="true"/>{isAuthor ? "Artesão" : "Leitor"} · nível {level}</p><h1 className="mt-3 flex items-center gap-3 text-5xl font-black sm:text-6xl">{name}{sealStamp && <span aria-hidden="true" className={`relative inline-grid h-10 w-10 shrink-0 rotate-[-4deg] place-items-center overflow-hidden font-serif text-xl ${sealVivo ? "uh-selo-vivo" : ""} ${sealStamp.className}`}>{sealStamp.ideograma}{sealVivo && <ArteAnimada efeito="brilho" />}</span>}{sealArt && <span aria-hidden="true" className={`relative inline-block h-10 w-10 shrink-0 rotate-[-4deg] overflow-hidden ring-1 ring-[#f4efe1]/40 ${sealVivo ? "uh-selo-vivo" : ""}`}><img src={sealArt} alt="" className="h-full w-full object-cover" />{sealVivo && <ArteAnimada efeito="brilho" />}</span>}</h1><p className="mt-1 text-sm text-slate-300">{profile.profile?.title || (isAuthor ? "Cronista em ascensão" : "Explorador de histórias")}</p></div></div>{isOwner ? <button onClick={() => setEditing(true)} className="inline-flex items-center justify-center gap-2 border border-white/20 bg-slate-950/50 px-4 py-2 text-sm font-bold transition hover:bg-amber-600"><Edit3 size={16}/>Editar perfil</button> : <div className="flex flex-col items-start gap-2 sm:items-end"><button onClick={() => void toggleFollow()} disabled={followBusy} className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold transition disabled:opacity-50 ${isFollowing ? "uh-carimbado border border-teal-300/50 bg-teal-400/10 text-teal-100 hover:border-rose-300/60 hover:text-rose-100" : "bg-amber-600 hover:bg-amber-500"}`}>{isFollowing ? <UserCheck size={16}/> : <UserPlus size={16}/>}{followBusy ? "Atualizando..." : isFollowing ? "Seguindo" : user ? "Seguir" : "Entrar para seguir"}</button>{followFeedback && <p className="text-xs text-rose-200">{followFeedback}</p>}</div>}</div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button onClick={() => void shareProfile()} className="inline-flex min-h-[44px] items-center gap-2 border border-white/25 px-4 py-2 text-sm font-bold transition hover:border-[#e8422e]"><Share2 size={16}/>Compartilhar pavilhão</button>
            {!isOwner && profile.profile?.pixKey && <SupportAuthor authorName={profile.username} pixKey={profile.profile.pixKey} />}
            {shareFeedback && <span className="text-xs text-slate-300">{shareFeedback}</span>}
          </div>
        </div>
      </section>
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-[7%] py-16 lg:grid-cols-[1fr_240px]">
        <section className="space-y-5">
          {isOwner && dashboard && (
            <section className="uh-reveal border-t border-[#e8422e]/50 pt-6" aria-label="Painel do autor">
              <h2 className="uh-eyebrow flex items-center gap-3 text-slate-300"><Eye size={17}/>Painel do autor <span className="normal-case tracking-normal text-slate-500">(só você vê)</span></h2>
              <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
                <Stat label="Leituras de capítulo" value={dashboard.totals.chapterReads} icon={<BookOpen size={16}/>}/>
                <Stat label="Visitas às obras" value={dashboard.totals.views} icon={<Eye size={16}/>}/>
                <Stat label="Favoritos" value={dashboard.totals.favorites} icon={<Heart size={16}/>}/>
                <Stat label="Seguidores" value={dashboard.totals.followers} icon={<Users size={16}/>}/>
                <Stat label="Comentários" value={dashboard.totals.comments} icon={<MessageCircle size={16}/>}/>
                <Stat label="Curtidas" value={dashboard.totals.likes} icon={<Star size={16}/>}/>
                <Stat label="Obras publicadas" value={dashboard.totals.published} icon={<Feather size={16}/>}/>
              </div>
              {dashboard.topChapters.some((chapter) => chapter.reads > 0) && (
                <div className="mt-7">
                  <p className="uh-eyebrow text-slate-400">Capítulos mais lidos</p>
                  <ul className="mt-3 divide-y divide-white/10">
                    {dashboard.topChapters.filter((chapter) => chapter.reads > 0).map((chapter) => (
                      <li key={`${chapter.storyId}-${chapter.id}`} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                        <Link to={`/story/${chapter.storyId}/chapter/${chapter.id}`} className="min-w-0 truncate font-semibold hover:text-slate-100">{chapter.title} <span className="font-normal text-slate-500">· {chapter.storyTitle}</span></Link>
                        <b className="uh-numeral shrink-0 text-lg">{chapter.reads}</b>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {dashboard.recentComments.length > 0 && (
                <div className="mt-7">
                  <p className="uh-eyebrow text-slate-400">Comentários recentes nas suas obras</p>
                  <ul className="mt-3 space-y-3">
                    {dashboard.recentComments.map((comment) => (
                      <li key={comment._id} className="border-l-2 border-[#e8422e]/60 pl-4 text-sm leading-6 text-slate-300">
                        <span className="line-clamp-2">“{comment.text}”</span>
                        <span className="text-xs text-slate-500">{comment.user?.username || "Leitor"} · {comment.storyTitle} · {new Date(comment.date).toLocaleDateString("pt-BR")}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="mt-5 text-xs leading-5 text-slate-500">Leituras de capítulo contam a partir de agora (autor e bots fora); visitas às obras são o contador histórico da página da história.</p>
            </section>
          )}
          {(isOwner || xpTotal > 0) && <div className="border-t border-white/20 pt-6"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="uh-eyebrow text-slate-300">Atividade literária</h2><span className="text-sm text-slate-300">{xpTotal} XP · nível {level}{xpToNextLevel !== undefined ? ` · faltam ${xpToNextLevel} XP para o nível ${level + 1}` : ""}</span></div><div className="mt-4 h-2 overflow-hidden bg-black/35"><div className="h-full bg-[#e8422e]" style={{ width: `${Math.min(100, Math.max(0, xpProgress))}%` }} /></div><p className="mt-3 text-sm text-slate-400">Leia capítulos inéditos (+10 XP e <b className="text-amber-200">5 moedas</b>), comente (+5 XP) e publique capítulos (+25 XP e <b className="text-amber-200">10 moedas</b>) para evoluir e desbloquear conquistas.</p></div>}
          <Showcase title={showcase === "showcase:arquivo" ? "Arquivo do cronista" : showcase === "showcase:featured" ? "Pavilhão em destaque" : isAuthor ? "Obras em destaque" : "Estante de leitura"} icon={<BookOpen size={17}/>}><div className="space-y-3">{stories.length ? stories.map((story) => <Link key={story._id} to={`/story/${story._id}`} className="group flex gap-4 border-b border-white/15 py-4 transition hover:border-[#e8422e]/60"><div className="grid h-16 w-12 shrink-0 place-items-center overflow-hidden bg-slate-900 text-xs font-black">{story.image ? <img className="h-full w-full object-cover" src={story.image} alt="" /> : "UH"}</div><div className="min-w-0"><h3 className="flex flex-wrap items-center gap-2 truncate font-bold group-hover:text-slate-100">{story.title}<OriginBadge origin={story.origin} /><AgeRatingBadge ageRating={story.ageRating} /></h3><p className="mt-1 line-clamp-2 text-sm text-slate-400">{story.description}</p></div><ChevronRight className="ml-auto self-center text-slate-600" size={18}/></Link>) : <Empty owner={isOwner} author={isAuthor} />}</div></Showcase>
          {(isOwner || profile.profile?.favoriteQuote?.text || earnedBadges.length > 0) && <div className="grid gap-5 md:grid-cols-2">{(isOwner || profile.profile?.favoriteQuote?.text) && <Showcase title="Citação favorita" icon={<Quote size={17}/>}><blockquote className="min-h-28 border-l-2 border-[#e8422e] py-1 pl-5 font-serif text-lg italic leading-8 text-slate-200">{profile.profile?.favoriteQuote?.text ? <>“{profile.profile.favoriteQuote.text}”<footer className="mt-3 text-xs font-bold text-teal-200">— {profile.profile.favoriteQuote.source || "Pavilhão pessoal"}</footer></> : <span className="text-slate-400">Uma frase marcante pode ficar guardada aqui.</span>}</blockquote></Showcase>}{(isOwner || earnedBadges.length > 0) && <Showcase title="Conquistas" icon={<Trophy size={17}/>}><div className="grid grid-cols-4 gap-3">{(badges.length ? badges.map((id) => badgeById(id)).filter(Boolean) : badgeCatalog.slice(0, 4)).map((badge) => { const earned = badges.includes(badge!.id); return <div key={badge!.id} title={badge!.description} className={`grid aspect-square place-items-center border-t p-2 text-center text-xs font-bold ${earned ? "border-[#e8422e]/60 text-slate-100" : "border-white/25 text-slate-300 opacity-80"}`}><BadgeIcon badge={badge!} size={44} /><span>{badge!.name}</span></div>; })}</div><p className="mt-3 text-sm text-slate-300">{earnedBadges.length} de {badgeCatalog.length} conquistas desbloqueadas.{isOwner && earnedBadges.length > 0 ? ` Em "Editar perfil" você escolhe até ${maxSelectedBadges} para exibir aqui.` : ""}</p></Showcase>}</div>}
        </section>
        <aside className="space-y-10"><div className="border-t border-white/20 pt-6"><p className="uh-eyebrow text-slate-300">Resumo</p>{(isOwner || profile.profile?.bio) && <p className="mt-3 text-sm leading-6 text-slate-300">{profile.profile?.bio || "Este pavilhão ainda está recebendo suas primeiras páginas."}</p>}<div className="mt-5 space-y-3 text-sm">{(isOwner || (profile.stats?.storiesRead || 0) > 0) && <Stat label="Capítulos lidos" value={profile.stats?.storiesRead || 0} icon={<Library size={16}/>}/>}{(isOwner || (profile.stats?.storiesCreated || stories.length) > 0) && <Stat label="Obras" value={profile.stats?.storiesCreated || stories.length} icon={<Feather size={16}/>}/>}{(isOwner || (profile.stats?.totalReads || 0) > 0) && <Stat label="Leituras recebidas" value={profile.stats?.totalReads || 0} icon={<Eye size={16}/>}/>}{(isOwner || followersCount > 0) && <Stat label="Seguidores" value={followersCount} icon={<Users size={16}/>}/>}{(isOwner || followingCount > 0) && <Stat label="Seguindo" value={followingCount} icon={<UserPlus size={16}/>}/>}</div></div><div className="border-t border-[#e8422e]/50 pt-6"><div className="flex items-center gap-2 font-bold text-amber-100"><Palette size={16}/>Camadas equipadas</div><p className="mt-2 text-sm leading-6 text-slate-300">Sua foto e banner continuam pessoais. Tema, moldura e pavilhão atuam por cima sem apagar sua identidade.</p><ul className="mt-3 space-y-1.5 text-sm text-amber-100"><li><Check size={12} className="mr-1 inline"/>Tema: {cosmeticName(theme)}</li><li><Check size={12} className="mr-1 inline"/>Moldura: {cosmeticName(frame)}</li><li><Check size={12} className="mr-1 inline"/>Pavilhão: {cosmeticName(showcase)}</li>{profile.profile?.equipped?.banner && <li><Check size={12} className="mr-1 inline"/>Banner: {cosmeticName(profile.profile.equipped.banner)}</li>}{seal && <li><Check size={12} className="mr-1 inline"/>Selo: {cosmeticName(seal)}</li>}</ul>{isOwner && <Link to="/customization" className="mt-4 inline-flex w-full items-center justify-center gap-2 border border-white/15 px-3 py-2 text-sm font-bold transition hover:bg-amber-600"><Sparkles size={15}/>Loja de pontos</Link>}</div>{isOwner && <div className="border-t border-white/20 pt-6"><div className="flex items-center gap-2 font-bold text-amber-100"><Download size={16}/>Arquivo pessoal</div><p className="mt-2 text-sm leading-6 text-slate-300">Baixe todas as suas histórias — publicadas e rascunhos, com os capítulos completos — para guardar fora da plataforma.</p><div className="mt-4 grid grid-cols-2 gap-2"><button onClick={() => void exportStories("md")} disabled={Boolean(exportBusy)} className="inline-flex items-center justify-center gap-2 border border-white/15 px-3 py-2 text-sm font-bold transition hover:bg-amber-600 disabled:opacity-50"><Download size={15}/>{exportBusy === "md" ? "Gerando..." : "Markdown"}</button><button onClick={() => void exportStories("json")} disabled={Boolean(exportBusy)} className="inline-flex items-center justify-center gap-2 border border-white/15 px-3 py-2 text-sm font-bold transition hover:bg-amber-600 disabled:opacity-50"><Download size={15}/>{exportBusy === "json" ? "Gerando..." : "JSON"}</button></div>{exportFeedback && <p className="mt-3 text-xs leading-5 text-slate-300">{exportFeedback}</p>}</div>}</aside>
      </div>
    </div></div>
    {editing && (
      <div className="uh-modal-veu fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-universo-sobreposicao/85 p-4">
        <div className="uh-modal-folha uh-faixa-papel uh-pergaminho relative my-6 w-full max-w-2xl overflow-hidden p-7 sm:p-10">
          <span className="uh-ideograma -right-4 -top-10 text-[11rem]" aria-hidden="true">書</span>
          <div className="relative">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="uh-eyebrow flex items-center gap-3 text-[#575b45]">
                  <span className="inline-block h-px w-8 bg-[#e8422e]" aria-hidden="true" />
                  Identidade pessoal
                </p>
                <h2 className="mt-3 text-4xl font-black sm:text-5xl">
                  Editar <span className="uh-mito">pavilhão</span>
                </h2>
              </div>
              <div className="flex shrink-0 items-start gap-3">
                <span className="uh-selo hidden h-9 w-9 text-base font-bold sm:grid" aria-hidden="true">史</span>
                <button onClick={() => setEditing(false)} aria-label="Fechar" className="p-1.5 text-[#575b45] transition hover:text-[#b02e1e]">
                  <X />
                </button>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-6 text-[#3a3c33]">
              Estes dados nunca substituem os cosméticos equipados: a moldura segue sobre o avatar e o tema continua ao redor dos painéis.
            </p>

            <div className="mt-9 space-y-8">
              <Field label="Título de perfil">
                <input className="uh-campo" maxLength={48} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Ex.: Poeta da madrugada" />
              </Field>
              <Field label="Bio">
                <textarea className="uh-campo" rows={3} value={draft.bio} onChange={e => setDraft({ ...draft, bio: e.target.value })} placeholder="Quem escreve neste pavilhão?" />
              </Field>

              <div className="grid gap-8 border-t border-[#12140f]/15 pt-8 sm:grid-cols-2">
                <UploadField label="Avatar pessoal" ideograma="像" value={draft.avatar} previewClass="h-20 w-20 rounded-full" onFile={(file) => readFile(file, "avatar")} />
                <UploadField label="Banner pessoal" ideograma="幅" value={draft.backgroundImage} previewClass="h-20 w-36" onFile={(file) => readFile(file, "backgroundImage")} />
              </div>

              <div className="space-y-8 border-t border-[#12140f]/15 pt-8">
                <Field label="Citação favorita">
                  <textarea className="uh-campo font-serif text-lg italic" rows={2} maxLength={280} value={draft.quote} onChange={e => setDraft({ ...draft, quote: e.target.value })} placeholder="Uma frase de uma obra da plataforma" />
                </Field>
                <Field label="Origem da citação">
                  <input className="uh-campo" maxLength={100} value={draft.quoteSource} onChange={e => setDraft({ ...draft, quoteSource: e.target.value })} placeholder="Título da história" />
                </Field>
              </div>

              <div className="border-t border-[#12140f]/15 pt-8">
                <Field label="Chave Pix de apoio (opcional)">
                  <input className="uh-campo font-mono text-sm" maxLength={120} value={draft.pixKey} onChange={e => setDraft({ ...draft, pixKey: e.target.value })} placeholder="Sua chave Pix — ou deixe vazio" autoComplete="off" />
                </Field>
                <p className="mt-3 border-l-2 border-[#e8422e] px-4 py-2 text-sm leading-6 text-[#3a3c33]">
                  Se preencher, um botão <strong>“Apoiar o autor”</strong> aparece nas suas histórias e no fim dos capítulos, mostrando esta chave para o leitor copiar. <strong>A chave fica pública</strong> para quem abrir suas obras — recomendamos uma <strong>chave aleatória</strong>, que não expõe seu CPF, telefone ou e-mail. O apoio vai direto para você: o Universo não recebe, não repassa e não cobra taxa. Apague o campo e salve para remover.
                </p>
              </div>

              <div className="border-t border-[#12140f]/15 pt-8">
                <Field label={`Conquistas em exibição (até ${maxSelectedBadges})`}>
                  <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                    {badgeCatalog.map((badge) => {
                      const earned = earnedBadges.includes(badge.id);
                      const selected = draft.selectedBadges.includes(badge.id);
                      return (
                        <button key={badge.id} type="button" disabled={!earned} onClick={() => toggleBadge(badge.id)} title={badge.description}
                          className={`flex items-center gap-3 border p-3 text-left text-xs font-bold transition ${selected ? "border-[#e8422e] bg-[#e8422e]/10 text-[#12140f]" : "border-[#12140f]/20 text-[#3a3c33]"} ${earned ? "hover:border-[#e8422e]/70" : "cursor-not-allowed opacity-55"}`}>
                          <BadgeIcon badge={badge} size={32} />
                          <span>{badge.name}
                            <span className="block font-normal text-[#575b45]">{earned ? (selected ? "Em exibição" : "Toque para exibir") : badge.description}</span>
                          </span>
                          {selected && <Check size={15} className="ml-auto shrink-0 text-[#b02e1e]" />}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              </div>

              {feedback && <p className="text-sm font-bold text-[#b02e1e]">{feedback}</p>}

              <div className="flex flex-col-reverse gap-3 border-t border-[#12140f]/15 pt-7 sm:flex-row sm:items-center sm:justify-between">
                <button onClick={() => setEditing(false)} className="px-2 py-2 text-sm font-bold text-[#575b45] transition hover:text-[#b02e1e]">
                  Voltar sem salvar
                </button>
                <button onClick={save} disabled={saving} className="inline-flex items-center justify-center gap-2 bg-[#12140f] px-8 py-3.5 font-bold text-[#f4efe1] transition hover:bg-[#e8422e] disabled:opacity-50">
                  <Save size={16} />{saving ? "Salvando..." : "Salvar perfil"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )}
  </main>;
}
function Showcase({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) { return <section className="uh-reveal border-t border-white/20 pt-6"><h2 className="uh-eyebrow mb-6 flex items-center gap-3 text-slate-300">{icon}{title}</h2>{children}</section>; }
function Stat({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) { return <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-slate-400">{icon}{label}</span><b className="uh-numeral text-xl"><Contador valor={value}/></b></div>; }
function Empty({ owner, author }: { owner: boolean; author: boolean }) { return <div className="border border-dashed border-white/15 p-7 text-center text-sm text-slate-500">{author ? "Suas obras publicadas aparecerão neste pavilhão." : "As leituras recentes aparecerão conforme você explorar a comunidade."}{owner && author && <Link to="/nova" className="mx-auto mt-4 flex w-fit items-center gap-2 text-teal-200"><Feather size={15}/>Criar história</Link>}</div>; }
// Upload no sistema visual: moldura tracejada com ideograma quando
// vazio, prévia quando há imagem, botão de fio fino — sem o botão
// nativo "Escolher arquivo" destoando da folha.
function UploadField({ label, ideograma, value, previewClass, onFile }: { label: string; ideograma: string; value: string; previewClass: string; onFile: (file: File) => void }) {
  return (
    <div>
      <p className="uh-eyebrow text-[#575b45]">{label}</p>
      <div className="mt-3 flex items-center gap-4">
        {value ? (
          <img src={value} alt={`Prévia: ${label}`} className={`${previewClass} shrink-0 border border-[#12140f]/25 object-cover`} />
        ) : (
          <span className={`${previewClass} grid shrink-0 place-items-center border border-dashed border-[#12140f]/35 text-center`}>
            <span>
              <span className="block font-serif text-2xl leading-none text-[#12140f]/30" aria-hidden="true">{ideograma}</span>
              <span className="mt-1 block font-serif text-xs italic text-[#6f6d64]">sem imagem</span>
            </span>
          </span>
        )}
        <label className="inline-flex cursor-pointer items-center gap-2 border border-[#12140f]/35 px-4 py-2 text-sm font-bold text-[#12140f] transition hover:border-[#e8422e] hover:text-[#b02e1e]">
          <Edit3 size={15} />{value ? "Trocar imagem" : "Escolher imagem"}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="uh-eyebrow text-[#575b45]">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
