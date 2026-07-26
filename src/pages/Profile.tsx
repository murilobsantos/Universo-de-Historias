import { useEffect, useMemo, useState } from "react";
import { Award, BookOpen, Edit3, Eye, Feather, Heart, Library, Loader2, Palette, Save, Sparkles, UserRound, X } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

type ProfileData = {
  _id: string;
  username: string;
  email?: string;
  role: "author" | "reader";
  profile?: { avatar?: string; bio?: string; background?: string; backgroundImage?: string; selectedBadges?: string[]; equipped?: { theme?: string; frame?: string; showcase?: string } };
  stats?: { storiesRead?: number; storiesCreated?: number; totalReads?: number };
  createdAt?: string;
};

type StoryPreview = { _id: string; title: string; description: string; image?: string; genres?: string[]; chapters?: { id: number }[]; views?: number };

const defaultBackground = "linear-gradient(120deg, #17104b 0%, #172554 47%, #0f766e 100%)";

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [stories, setStories] = useState<StoryPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [draft, setDraft] = useState({ bio: "", avatar: "", backgroundImage: "" });

  const toDataUrl = (file: File) => new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); });

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [profileResponse, storiesResponse] = await Promise.all([
          fetch(API_ENDPOINTS.USER_BY_ID(id)),
          fetch(`${API_ENDPOINTS.USERS}/${id}/stories?limit=6`),
        ]);
        if (!profileResponse.ok) throw new Error("Perfil não encontrado");
        const loadedProfile: ProfileData = await profileResponse.json();
        setProfile(loadedProfile);
        setDraft({ bio: loadedProfile.profile?.bio || "", avatar: loadedProfile.profile?.avatar?.startsWith("data:") ? loadedProfile.profile.avatar : "", backgroundImage: loadedProfile.profile?.backgroundImage?.startsWith("data:") ? loadedProfile.profile.backgroundImage : "" });
        if (storiesResponse.ok) {
          const data = await storiesResponse.json();
          setStories(data.stories || []);
        }
      } catch {
        setFeedback("Não foi possível carregar este perfil.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const isOwner = Boolean(user && profile && (String(user.id) === String(profile._id) || Boolean(user.email && profile.email && user.email === profile.email)));
  const badges = useMemo(() => profile?.profile?.selectedBadges?.slice(0, 4) || [], [profile]);
  const isAuthor = profile?.role === "author";

  const saveProfile = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setSaving(true); setFeedback("");
    try {
      const response = await fetch(API_ENDPOINTS.UPDATE_PROFILE, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ profile: draft }) });
      if (!response.ok) throw new Error();
      setProfile((current) => current ? { ...current, profile: { ...current.profile, ...draft } } : current);
      setEditing(false);
    } catch { setFeedback("Não foi possível salvar suas alterações."); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="grid min-h-screen place-items-center bg-[#080b1c] text-slate-300"><Loader2 className="animate-spin" size={28} /></div>;
  if (!profile) return <div className="grid min-h-screen place-items-center bg-[#080b1c] text-slate-200">{feedback || "Perfil não encontrado."}</div>;

  const safeBanner = profile.profile?.backgroundImage?.startsWith("data:") ? profile.profile.backgroundImage : "";
  const safeAvatar = profile.profile?.avatar?.startsWith("data:") ? profile.profile.avatar : "";
  const theme = profile.profile?.equipped?.theme || "theme:cosmic";
  const frame = profile.profile?.equipped?.frame || "frame:aurora";
  const themeBackground = theme === "theme:nebula" ? "linear-gradient(120deg, #4c1d95 0%, #831843 48%, #172554 100%)" : defaultBackground;
  const bannerStyle = safeBanner ? { backgroundImage: `linear-gradient(90deg, rgba(8,11,28,.88), rgba(8,11,28,.24)), url(${safeBanner})`, backgroundSize: "cover", backgroundPosition: "center" } : { background: themeBackground };
  const frameClass = frame === "frame:gold" ? "bg-gradient-to-br from-amber-200 via-yellow-500 to-orange-700" : "bg-gradient-to-br from-violet-500 via-cyan-400 to-emerald-400";
  const displayName = profile.username || "Viajante";
  const initials = displayName.slice(0, 2).toUpperCase();

  return <main className="min-h-screen bg-[#080b1c] pb-16 text-slate-100" style={{ background: `radial-gradient(circle at 82% 15%, ${theme === "theme:nebula" ? "rgba(236,72,153,.18)" : "rgba(34,211,238,.12)"}, transparent 25%), #080b1c` }}>
    <section className="relative h-64 overflow-hidden sm:h-80" style={bannerStyle}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(34,211,238,.24),transparent_24%)]" />
      <div className="absolute bottom-5 left-4 right-4 mx-auto flex max-w-6xl items-end justify-between gap-4 sm:bottom-8 sm:px-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/50 px-3 py-1.5 text-xs font-bold uppercase tracking-[.18em] text-cyan-200 backdrop-blur"><Sparkles size={14}/>{isAuthor ? "Perfil de autor" : "Perfil de leitor"}</span>
        {isOwner && <button onClick={() => setEditing(true)} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white/20"><Edit3 size={16}/>Editar vitrine</button>}
      </div>
    </section>

    <div className="relative mx-auto max-w-6xl px-4 sm:px-8">
      <section className="-mt-14 grid gap-6 rounded-3xl border border-white/10 bg-slate-950/85 p-5 shadow-2xl shadow-black/30 backdrop-blur sm:-mt-16 sm:p-8 lg:grid-cols-[auto_1fr_auto] lg:items-center">
        <div className={`grid h-28 w-28 place-items-center rounded-[1.7rem] p-1 shadow-xl ${frameClass}`}><div className="grid h-full w-full place-items-center overflow-hidden rounded-[1.45rem] border-4 border-slate-950 bg-slate-900 text-3xl font-black">{safeAvatar ? <img src={safeAvatar} alt="Avatar" className="h-full w-full object-cover" /> : initials}</div></div>
        <div><h1 className="text-3xl font-black tracking-tight sm:text-4xl">{displayName}</h1><p className="mt-2 max-w-2xl leading-7 text-slate-400">{profile.profile?.bio || (isAuthor ? "Este autor ainda está preparando sua apresentação." : "Este leitor ainda está montando sua vitrine.")}</p><div className="mt-4 flex flex-wrap gap-2">{badges.length ? badges.map((badge) => <span key={badge} className="inline-flex items-center gap-1 rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-1 text-xs font-semibold text-amber-100"><Award size={13}/>{badge}</span>) : <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">Conquistas aparecerão aqui</span>}</div></div>
        <div className="grid grid-cols-3 gap-3 text-center lg:min-w-64">{isAuthor ? <><Metric icon={<BookOpen/>} value={profile.stats?.storiesCreated || stories.length} label="Histórias"/><Metric icon={<Eye/>} value={profile.stats?.totalReads || 0} label="Leituras"/><Metric icon={<Award/>} value={badges.length} label="Badges"/></> : <><Metric icon={<Library/>} value={profile.stats?.storiesRead || 0} label="Lidas"/><Metric icon={<Heart/>} value={0} label="Favoritas"/><Metric icon={<Award/>} value={badges.length} label="Badges"/></>}</div>
      </section>

      <section className="mt-8 grid gap-8 lg:grid-cols-[1fr_18rem]">
        <div><div className="mb-5 flex items-end justify-between"><div><p className="text-sm font-semibold text-cyan-300">VITRINE</p><h2 className="mt-1 text-2xl font-bold">{isAuthor ? "Obras publicadas" : "Biblioteca em construção"}</h2></div>{isOwner && isAuthor && <Link to="/nova" className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-bold transition hover:bg-violet-400"><Feather size={16}/>Nova história</Link>}</div>
        {isAuthor && stories.length ? <div className="grid gap-4 sm:grid-cols-2">{stories.map((story) => <Link key={story._id} to={`/story/${story._id}`} className="group overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 transition hover:border-cyan-300/40"><div className="h-32 bg-gradient-to-br from-violet-950 to-cyan-950">{story.image && <img src={story.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105"/>}</div><div className="p-5"><h3 className="font-bold">{story.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">{story.description}</p><span className="mt-4 inline-block text-xs font-semibold text-cyan-300">{story.chapters?.length || 0} capítulos</span></div></Link>)}</div> : <EmptyShowcase author={isAuthor} owner={isOwner}/>}</div>
        <aside className="rounded-2xl border border-white/10 bg-white/[.035] p-5"><div className="flex items-center gap-2 text-sm font-bold text-violet-200"><Palette size={17}/>Camadas da vitrine</div><p className="mt-3 text-sm leading-6 text-slate-400">Avatar e banner são pessoais; tema, moldura e vitrines são cosméticos equipados. As camadas se combinam sem se substituir.</p><div className="mt-4 space-y-1 text-xs text-slate-500"><p>• Tema: {theme.replace("theme:", "")}</p><p>• Moldura: {frame.replace("frame:", "")}</p><p>• Banner: {safeBanner ? "pessoal" : "tema equipado"}</p></div>{isOwner ? <div className="mt-5 space-y-2"><button onClick={() => setEditing(true)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold transition hover:bg-violet-500"><Edit3 size={16}/>Editar vitrine</button><Link to="/customization" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-bold transition hover:border-cyan-300/50"><Palette size={16}/>Abrir inventário</Link></div> : <div className="mt-5 rounded-xl border border-dashed border-white/15 p-4 text-xs leading-5 text-slate-500">A personalização pertence a quem criou esta vitrine.</div>}</aside>
      </section>
    </div>

    {editing && <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/80 p-4 backdrop-blur-sm"><div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#111633] p-6 shadow-2xl"><div className="flex items-center justify-between"><div><p className="text-sm font-bold text-cyan-300">PERSONALIZAR</p><h2 className="mt-1 text-2xl font-bold">Sua vitrine</h2></div><button onClick={() => setEditing(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X/></button></div><div className="mt-6 space-y-4"><Field label="Bio"><textarea value={draft.bio} onChange={(e) => setDraft({...draft,bio:e.target.value})} rows={3} className="input"/></Field><Field label="Avatar pessoal"><input type="file" accept="image/png,image/jpeg,image/webp" className="input" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setDraft({...draft, avatar: await toDataUrl(file)}); }}/><p className="mt-1 text-xs text-slate-500">A moldura equipada permanece por cima do seu avatar.</p></Field><Field label="Banner pessoal"><input type="file" accept="image/png,image/jpeg,image/webp" className="input" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setDraft({...draft, backgroundImage: await toDataUrl(file)}); }}/><p className="mt-1 text-xs text-slate-500">O tema equipado continua nas laterais e nos blocos internos.</p></Field>{feedback && <p className="text-sm text-rose-300">{feedback}</p>}<button onClick={saveProfile} disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-3 font-bold hover:bg-violet-400 disabled:opacity-60"><Save size={17}/>{saving ? "Salvando..." : "Salvar vitrine"}</button></div></div></div>}
  </main>;
}

function Metric({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) { return <div className="rounded-xl bg-white/5 p-3"><span className="mx-auto block w-fit text-cyan-300">{icon}</span><strong className="mt-1 block text-lg">{value}</strong><span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</span></div>; }
function EmptyShowcase({ author, owner }: { author: boolean; owner: boolean }) { return <div className="rounded-2xl border border-dashed border-white/15 bg-white/[.025] px-6 py-12 text-center"><BookOpen className="mx-auto text-slate-600" size={30}/><h3 className="mt-4 font-bold">{author ? "Nenhuma história publicada ainda" : "Sua estante está vazia por enquanto"}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">{author ? "Quando uma obra for publicada, ela aparecerá nesta vitrine." : "As próximas leituras e coleções aparecerão aqui."}</p>{owner && author && <Link to="/nova" className="mt-5 inline-flex rounded-xl bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/15">Começar a escrever</Link>}</div>; }
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block text-sm font-semibold text-slate-300">{label}<div className="mt-2">{children}</div></label>; }
