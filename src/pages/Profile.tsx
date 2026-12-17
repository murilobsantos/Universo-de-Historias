import { useEffect, useMemo, useState } from "react";
import { Award, BookOpen, Check, ChevronRight, Edit3, Eye, Feather, Library, Loader2, Palette, Quote, Save, Sparkles, Star, Trophy, UserCheck, UserPlus, Users, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import observatoryTheme from "../assets/profile-themes/observatorio-celeste.png";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import OriginBadge from "../components/OriginBadge";
import BadgeIcon from "../components/BadgeIcon";
import { badgeById, badgeCatalog, maxSelectedBadges, type Gamification } from "../gamification";

type ProfileData = { _id: string; username: string; email?: string; role: "author" | "reader"; profile?: { avatar?: string; bio?: string; backgroundImage?: string; title?: string; favoriteQuote?: { text?: string; source?: string }; selectedBadges?: string[]; badges?: string[]; showcases?: string[]; followers?: ({ _id: string } | string)[]; following?: ({ _id: string } | string)[]; equipped?: { theme?: string; frame?: string; showcase?: string; banner?: string } }; stats?: { storiesRead?: number; storiesCreated?: number; totalReads?: number }; gamification?: Gamification; economy?: { coins?: number; recentReads?: { storyId: string; chapterId: string; readAt: string }[] }; createdAt?: string };
type StoryPreview = { _id: string; title: string; description: string; image?: string; chapters?: { id: number }[]; views?: number; origin?: string };

const safeDataUrl = (value?: string) => value?.startsWith("data:") ? value : "";
const defaultTheme = "linear-gradient(116deg, #122636 0%, #0f2233 45%, #13202c 100%)";

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [stories, setStories] = useState<StoryPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [draft, setDraft] = useState({ bio: "", avatar: "", backgroundImage: "", title: "", quote: "", quoteSource: "", selectedBadges: [] as string[] });
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [followFeedback, setFollowFeedback] = useState("");

  useEffect(() => { if (!id) return; void loadProfile(); }, [id]);
  const loadProfile = async () => {
    setLoading(true);
    try {
      const [profileResponse, storiesResponse] = await Promise.all([fetch(API_ENDPOINTS.USER_BY_ID(id!)), fetch(`${API_ENDPOINTS.USERS}/${id}/stories?limit=5`)]);
      if (!profileResponse.ok) throw new Error();
      const loaded: ProfileData = await profileResponse.json();
      setProfile(loaded);
      setDraft({ bio: loaded.profile?.bio || "", avatar: safeDataUrl(loaded.profile?.avatar), backgroundImage: safeDataUrl(loaded.profile?.backgroundImage), title: loaded.profile?.title || "", quote: loaded.profile?.favoriteQuote?.text || "", quoteSource: loaded.profile?.favoriteQuote?.source || "", selectedBadges: loaded.gamification?.selectedBadges || loaded.profile?.selectedBadges || [] });
      if (storiesResponse.ok) setStories((await storiesResponse.json()).stories || []);
    } catch { setFeedback("Não foi possível carregar este pavilhão."); }
    finally { setLoading(false); }
  };
  const isOwner = Boolean(user && profile && (String(user.id) === String(profile._id) || user.email === profile.email));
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
  const artTheme = theme === "theme:nebula";
  const outerStyle = artTheme ? { backgroundImage: `linear-gradient(90deg, rgba(6,9,23,.82), rgba(6,9,23,.46), rgba(6,9,23,.84)), url(${observatoryTheme})`, backgroundSize: "cover", backgroundAttachment: "fixed", backgroundPosition: "center" } : { background: defaultTheme };
  const bannerArt: Record<string, string> = { "banner:biblioteca-noturna": "/assets/banners/biblioteca-noturna.webp", "banner:pavilhao-nuvens": "/assets/banners/pavilhao-nuvens.webp" };
  const equippedBanner = bannerArt[profile?.profile?.equipped?.banner || ""] || "";
  const frameArt: Record<string, string> = { "frame:gold": "/assets/frames/moldura-dourada.png", "frame:bambu-ameixeira": "/assets/frames/moldura-bambu-ameixeira.png" };
  const portraitStyle = equippedBanner ? { backgroundImage: `linear-gradient(90deg, rgba(8,20,32,.78), rgba(8,20,32,.15)), url(${equippedBanner})`, backgroundSize: "cover", backgroundPosition: "center" } : banner ? { backgroundImage: `linear-gradient(90deg, rgba(9,14,31,.82), rgba(9,14,31,.18)), url(${banner})`, backgroundSize: "cover", backgroundPosition: "center" } : artTheme ? { backgroundImage: `linear-gradient(90deg, rgba(9,14,31,.82), rgba(9,14,31,.2)), url(${observatoryTheme})`, backgroundSize: "cover", backgroundPosition: "center 38%" } : { background: "linear-gradient(100deg,#172554,#15264b,#0f5d68)" };
  const frameStyle = frame === "frame:gold" ? "bg-gradient-to-br from-[#fff2ad] via-amber-400 to-[#9d4d12]" : "bg-gradient-to-br from-amber-600 via-teal-300 to-emerald-400";

  const save = async () => {
    const token = localStorage.getItem("token"); if (!token) return;
    setSaving(true); setFeedback("");
    try {
      const response = await fetch(API_ENDPOINTS.UPDATE_PROFILE, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ profile: { bio: draft.bio, avatar: draft.avatar, backgroundImage: draft.backgroundImage, title: draft.title, favoriteQuote: { text: draft.quote, source: draft.quoteSource }, selectedBadges: draft.selectedBadges } }) });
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
  if (loading) return <div className="grid min-h-screen place-items-center bg-universo-fundo text-slate-300"><Loader2 className="animate-spin" /></div>;
  if (!profile) return <div className="grid min-h-screen place-items-center bg-universo-fundo text-slate-200">{feedback || "Perfil não encontrado."}</div>;

  return <main className="min-h-screen bg-universo-profundo pb-16 text-slate-100" style={outerStyle}>
    <div className="min-h-screen bg-universo-profundo/55 py-8 sm:py-12"><div className="mx-auto max-w-5xl px-4">
      <section className="overflow-hidden border border-white/10 bg-universo-painel/90 shadow-2xl shadow-black/40" style={portraitStyle}>
        <div className="flex min-h-56 flex-col justify-end bg-gradient-to-t from-universo-veu via-universo-veu/42 to-transparent p-5 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div className="flex items-end gap-4"><div className={`relative h-28 w-28 shrink-0 p-1.5 ${frameArt[frame] ? "" : frameStyle}`}><div className="grid h-full w-full place-items-center overflow-hidden rounded-full border-4 border-universo-painel bg-slate-800 text-3xl font-black">{avatar ? <img src={avatar} alt="Avatar" className="h-full w-full object-cover" /> : initials}</div>{frameArt[frame] && <img src={frameArt[frame]} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-contain" />}</div><div><p className="text-xs font-bold uppercase tracking-[.2em] text-teal-200">{isAuthor ? "Autor" : "Leitor"} · nível {level}</p><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{name}</h1><p className="mt-1 text-sm text-slate-300">{profile.profile?.title || (isAuthor ? "Cronista em ascensão" : "Explorador de histórias")}</p></div></div>{isOwner ? <button onClick={() => setEditing(true)} className="inline-flex items-center justify-center gap-2 border border-white/20 bg-slate-950/50 px-4 py-2 text-sm font-bold backdrop-blur transition hover:bg-amber-600"><Edit3 size={16}/>Editar perfil</button> : <div className="flex flex-col items-start gap-2 sm:items-end"><button onClick={() => void toggleFollow()} disabled={followBusy} className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold backdrop-blur transition disabled:opacity-50 ${isFollowing ? "border border-teal-300/50 bg-teal-400/10 text-teal-100 hover:border-rose-300/60 hover:text-rose-100" : "bg-amber-600 hover:bg-amber-500"}`}>{isFollowing ? <UserCheck size={16}/> : <UserPlus size={16}/>}{followBusy ? "Atualizando..." : isFollowing ? "Seguindo" : user ? "Seguir" : "Entrar para seguir"}</button>{followFeedback && <p className="text-xs text-rose-200">{followFeedback}</p>}</div>}</div>
        </div>
      </section>
      <div className="grid gap-5 bg-[#0d1826]/90 p-4 sm:p-6 lg:grid-cols-[1fr_210px]">
        <section className="space-y-5">
          <div className="border border-white/10 bg-universo-superficie-alta/90 p-5"><div className="flex items-center justify-between"><h2 className="font-bold">Atividade literária recente</h2><span className="text-xs text-slate-400">{xpTotal} XP · nível {level}{xpToNextLevel !== undefined ? ` · faltam ${xpToNextLevel} XP para o nível ${level + 1}` : ""}</span></div><div className="mt-4 h-2 overflow-hidden bg-black/35"><div className="h-full bg-gradient-to-r from-teal-400 to-amber-600" style={{ width: `${Math.max(2, xpProgress)}%` }} /></div><p className="mt-3 text-sm text-slate-400">Leia capítulos inéditos (+10 XP e <b className="text-amber-200">5 moedas</b>), comente (+5 XP) e publique capítulos (+25 XP e <b className="text-amber-200">10 moedas</b>) para evoluir e desbloquear conquistas.</p></div>
          <Showcase title={showcase === "showcase:featured" ? "Pavilhão em destaque" : isAuthor ? "Obras em destaque" : "Estante de leitura"} icon={<BookOpen size={17}/>}><div className="space-y-3">{stories.length ? stories.map((story) => <Link key={story._id} to={`/story/${story._id}`} className="group flex gap-4 border border-white/10 bg-universo-superficie-baixa/80 p-3 transition hover:border-teal-300/50"><div className="grid h-16 w-12 shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-amber-700 to-teal-700 text-xs font-black">{story.image ? <img className="h-full w-full object-cover" src={story.image} alt="" /> : "UH"}</div><div className="min-w-0"><h3 className="flex flex-wrap items-center gap-2 truncate font-bold group-hover:text-teal-200">{story.title}<OriginBadge origin={story.origin} /></h3><p className="mt-1 line-clamp-2 text-sm text-slate-400">{story.description}</p></div><ChevronRight className="ml-auto self-center text-slate-600" size={18}/></Link>) : <Empty owner={isOwner} author={isAuthor} />}</div></Showcase>
          <div className="grid gap-5 md:grid-cols-2"><Showcase title="Citação favorita" icon={<Quote size={17}/>}><blockquote className="min-h-28 border-l-2 border-amber-500 bg-universo-superficie-baixa/80 p-4 text-sm leading-6 text-slate-300">{profile.profile?.favoriteQuote?.text ? <>“{profile.profile.favoriteQuote.text}”<footer className="mt-3 text-xs font-bold text-teal-200">— {profile.profile.favoriteQuote.source || "Pavilhão pessoal"}</footer></> : <span className="text-slate-500">Uma frase marcante pode ficar guardada aqui.</span>}</blockquote></Showcase><Showcase title="Conquistas" icon={<Trophy size={17}/>}><div className="grid grid-cols-4 gap-3">{(badges.length ? badges.map((id) => badgeById(id)).filter(Boolean) : badgeCatalog.slice(0, 4)).map((badge) => { const earned = badges.includes(badge!.id); return <div key={badge!.id} title={badge!.description} className={`grid aspect-square place-items-center border p-2 text-center text-[10px] font-bold ${earned ? "border-amber-200/20 bg-amber-300/10 text-amber-100" : "border-white/10 bg-white/5 text-slate-500 opacity-60"}`}><BadgeIcon badge={badge!} size={44} /><span>{badge!.name}</span></div>; })}</div><p className="mt-3 text-xs text-slate-400">{earnedBadges.length} de {badgeCatalog.length} conquistas desbloqueadas.{isOwner && earnedBadges.length > 0 ? ` Em "Editar perfil" você escolhe até ${maxSelectedBadges} para exibir aqui.` : ""}</p></Showcase></div>
        </section>
        <aside className="space-y-4"><div className="border border-white/10 bg-universo-superficie-alta/90 p-4"><p className="text-xs font-bold uppercase tracking-widest text-teal-200">Resumo</p><p className="mt-3 text-sm leading-6 text-slate-400">{profile.profile?.bio || "Este pavilhão ainda está recebendo suas primeiras páginas."}</p><div className="mt-5 space-y-3 text-sm"><Stat label="Capítulos lidos" value={profile.stats?.storiesRead || 0} icon={<Library size={16}/>}/><Stat label="Obras" value={profile.stats?.storiesCreated || stories.length} icon={<Feather size={16}/>}/><Stat label="Leituras recebidas" value={profile.stats?.totalReads || 0} icon={<Eye size={16}/>}/><Stat label="Seguidores" value={followersCount} icon={<Users size={16}/>}/><Stat label="Seguindo" value={followingCount} icon={<UserPlus size={16}/>}/></div></div><div className="border border-amber-300/20 bg-amber-600/10 p-4"><div className="flex items-center gap-2 font-bold text-amber-100"><Palette size={16}/>Camadas equipadas</div><p className="mt-2 text-xs leading-5 text-slate-400">Sua foto e banner continuam pessoais. Tema, moldura e pavilhão atuam por cima sem apagar sua identidade.</p><ul className="mt-3 space-y-1 text-xs text-amber-100"><li><Check size={12} className="mr-1 inline"/>Tema: {theme.replace("theme:", "")}</li><li><Check size={12} className="mr-1 inline"/>Moldura: {frame.replace("frame:", "")}</li><li><Check size={12} className="mr-1 inline"/>Pavilhão: {showcase.replace("showcase:", "")}</li>{profile.profile?.equipped?.banner && <li><Check size={12} className="mr-1 inline"/>Banner: {profile.profile.equipped.banner.replace("banner:", "")}</li>}</ul>{isOwner && <Link to="/customization" className="mt-4 inline-flex w-full items-center justify-center gap-2 border border-white/15 px-3 py-2 text-sm font-bold transition hover:bg-amber-600"><Sparkles size={15}/>Loja de pontos</Link>}</div></aside>
      </div>
    </div></div>
    {editing && <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-universo-sobreposicao/85 p-4 backdrop-blur"><div className="my-6 w-full max-w-xl border border-white/10 bg-[#16222e] p-6 shadow-2xl"><div className="flex items-center justify-between"><div><p className="text-xs font-bold tracking-widest text-teal-200">IDENTIDADE PESSOAL</p><h2 className="mt-1 text-2xl font-black">Editar pavilhão</h2></div><button onClick={() => setEditing(false)} className="p-2 text-slate-400 hover:text-white"><X/></button></div><p className="mt-3 text-sm text-slate-400">Estes dados nunca substituem os cosméticos equipados: a moldura segue sobre o avatar e o tema continua ao redor dos painéis.</p><div className="mt-5 space-y-4"><Field label="Título de perfil"><input className="input" maxLength={48} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Ex.: Poeta da madrugada" /></Field><Field label="Bio"><textarea className="input" rows={3} value={draft.bio} onChange={e => setDraft({ ...draft, bio: e.target.value })}/></Field><Field label="Avatar pessoal"><input className="input" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => e.target.files?.[0] && readFile(e.target.files[0], "avatar")} /></Field><Field label="Banner pessoal"><input className="input" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => e.target.files?.[0] && readFile(e.target.files[0], "backgroundImage")} /></Field><Field label="Citação favorita"><textarea className="input" rows={2} maxLength={280} value={draft.quote} onChange={e => setDraft({ ...draft, quote: e.target.value })} placeholder="Uma frase de uma obra da plataforma" /></Field><Field label="Origem da citação"><input className="input" maxLength={100} value={draft.quoteSource} onChange={e => setDraft({ ...draft, quoteSource: e.target.value })} placeholder="Título da história" /></Field><Field label={`Conquistas em exibição (até ${maxSelectedBadges})`}><div className="grid grid-cols-2 gap-2">{badgeCatalog.map((badge) => { const earned = earnedBadges.includes(badge.id); const selected = draft.selectedBadges.includes(badge.id); return <button key={badge.id} type="button" disabled={!earned} onClick={() => toggleBadge(badge.id)} title={badge.description} className={`flex items-center gap-2 border p-2 text-left text-xs font-bold transition ${selected ? "border-amber-300/60 bg-amber-300/15 text-amber-100" : "border-white/10 bg-white/5 text-slate-300"} ${earned ? "hover:border-amber-300/40" : "cursor-not-allowed opacity-45"}`}><BadgeIcon badge={badge} size={32} /><span>{badge.name}<span className="block font-normal text-slate-400">{earned ? (selected ? "Em exibição" : "Toque para exibir") : badge.description}</span></span>{selected && <Check size={14} className="ml-auto shrink-0"/>}</button>; })}</div></Field>{feedback && <p className="text-sm text-rose-300">{feedback}</p>}<button onClick={save} disabled={saving} className="inline-flex w-full items-center justify-center gap-2 bg-amber-600 px-4 py-3 font-bold transition hover:bg-amber-500 disabled:opacity-50"><Save size={16}/>{saving ? "Salvando..." : "Salvar perfil"}</button></div></div></div>}
  </main>;
}
function Showcase({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) { return <section className="border border-white/10 bg-universo-superficie-alta/90 p-5"><h2 className="mb-4 flex items-center gap-2 font-bold text-teal-100">{icon}{title}</h2>{children}</section>; }
function Stat({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) { return <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-slate-400">{icon}{label}</span><b>{value}</b></div>; }
function Empty({ owner, author }: { owner: boolean; author: boolean }) { return <div className="border border-dashed border-white/15 p-7 text-center text-sm text-slate-500">{author ? "Suas obras publicadas aparecerão neste pavilhão." : "As leituras recentes aparecerão conforme você explorar a comunidade."}{owner && author && <Link to="/nova" className="mx-auto mt-4 flex w-fit items-center gap-2 text-teal-200"><Feather size={15}/>Criar história</Link>}</div>; }
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block text-sm font-bold text-slate-200">{label}<div className="mt-2">{children}</div></label>; }
