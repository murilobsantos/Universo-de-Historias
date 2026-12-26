import { BookOpen, FilePen, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CoverField from "../components/CoverField";
import OriginField from "../components/OriginField";
import { AgeRatingField, type AgeRating } from "../components/AgeRating";
import type { StoryOrigin } from "../components/OriginBadge";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { clearLocalDraft, formatSavedTime, loadLocalDraft, useDraftAutosave } from "../hooks/useDraftAutosave";

type Chapter = { id: number; title: string; content: string; authorQuestion?: string; publishAt?: string | null };
type StoryStatus = "draft" | "published";
type DraftPreview = { _id: string; title: string; description?: string; image?: string; updatedAt?: string; createdAt?: string };
type LocalDraft = { title: string; description: string; image: string; genres: string[]; origin: StoryOrigin; chapters: Chapter[] };
const EMPTY_LOCAL_DRAFT: LocalDraft = { title: "", description: "", image: "", genres: [], origin: "human", chapters: [{ id: 1, title: "Capítulo 1", content: "" }] };
const AVAILABLE_GENRES = ["Ficção Científica", "Fantasia", "Romance", "Mistério", "Aventura", "Terror", "Drama", "Suspense"] as const;

const toLocalInput = (iso?: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
export default function NewStory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [origin, setOrigin] = useState<StoryOrigin>("human");
  const [ageRating, setAgeRating] = useState<AgeRating>("Livre");
  const [chapters, setChapters] = useState<Chapter[]>([{ id: 1, title: "Capítulo 1", content: "" }]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState<StoryStatus | null>(null);
  const [drafts, setDrafts] = useState<DraftPreview[] | null>(null);
  // Qual botão disparou o submit (rascunho ou publicar). Ref porque o
  // onClick roda imediatamente antes do onSubmit do formulário.
  const intentRef = useRef<StoryStatus>("published");
  // Autosave local (rede de segurança deste aparelho, por autor): restaura
  // o texto em andamento ao reabrir e grava a cada pausa de ~1s. Só liga
  // depois da restauração, para o formulário vazio não apagar o guardado.
  const localKey = user ? `uh-editor-draft:nova:${user.id}` : "uh-editor-draft:nova";
  const [hydrated, setHydrated] = useState(false);
  const [restoredAt, setRestoredAt] = useState<string | null>(null);
  const [baseline, setBaseline] = useState<LocalDraft>(EMPTY_LOCAL_DRAFT);
  useEffect(() => {
    if (user?.role !== "author" || hydrated) return;
    const stored = loadLocalDraft<LocalDraft>(localKey);
    const data = stored?.data;
    const hasContent = Boolean(data && (data.title?.trim() || data.description?.trim() || data.image?.trim() || data.genres?.length || data.chapters?.some((chapter) => chapter.content?.trim())));
    if (stored && data && hasContent && Array.isArray(data.chapters) && data.chapters.length) {
      setTitle(data.title || "");
      setDescription(data.description || "");
      setImage(data.image || "");
      setGenres(Array.isArray(data.genres) ? data.genres : []);
      setOrigin(data.origin === "ai" ? "ai" : "human");
      setChapters(data.chapters);
      setBaseline(data);
      setRestoredAt(stored.savedAt);
    }
    setHydrated(true);
  }, [user?.id, user?.role, hydrated, localKey]);
  const autosavedAt = useDraftAutosave<LocalDraft>(
    localKey,
    { title, description, image, genres, origin, chapters },
    hydrated && user?.role === "author",
    baseline
  );
  const discardLocalDraft = () => {
    clearLocalDraft(localKey);
    setTitle(""); setDescription(""); setImage(""); setGenres([]); setOrigin("human");
    setChapters([{ id: 1, title: "Capítulo 1", content: "" }]);
    setBaseline(EMPTY_LOCAL_DRAFT);
    setRestoredAt(null);
  };

  // Rascunhos do autor: o perfil só lista publicadas, então esta tela é
  // onde o autor reencontra o que salvou sem publicar.
  useEffect(() => {
    if (user?.role !== "author") return;
    let cancelled = false;
    fetch(`${API_ENDPOINTS.USERS}/${user.id}/stories?status=draft&limit=20`, { headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` } })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => { if (!cancelled) setDrafts(data.stories || []); })
      .catch(() => { if (!cancelled) setDrafts([]); });
    return () => { cancelled = true; };
  }, [user?.id, user?.role]);

  const change = (index: number, key: keyof Chapter, value: string) => setChapters((current) => current.map((chapter, i) => i === index ? { ...chapter, [key]: value } : chapter));
  const toggleGenre = (genre: string) => setGenres((current) => current.includes(genre) ? current.filter((item) => item !== genre) : [...current, genre]);
  const addChapter = () => setChapters((current) => [...current, { id: current.length + 1, title: `Capítulo ${current.length + 1}`, content: "" }]);
  const removeChapter = (index: number) => setChapters((current) => current.filter((_, i) => i !== index).map((item, i) => ({ ...item, id: i + 1 })));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const status = intentRef.current;
    const token = localStorage.getItem("token");
    if (!token) return setMessage("Entre com uma conta de autor para salvar sua história.");
    if (status === "published" && !description.trim()) return setMessage("Escreva uma sinopse antes de publicar (o rascunho pode ficar sem).");
    if (status === "published" && !chapters.every((chapter) => chapter.title.trim() && chapter.content.trim())) return setMessage("Todo capítulo precisa de título e conteúdo para publicar. Como rascunho, pode salvar incompleto.");
    setSaving(status); setMessage("");
    try {
      const response = await fetch(API_ENDPOINTS.STORIES, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        // image vazia é omitida: o backend aplica a capa padrão do modelo.
        body: JSON.stringify({ title, description, chapters, genres, tags: [], status, origin, ageRating, ...(image.trim() ? { image: image.trim() } : {}) })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Não foi possível salvar.");
      clearLocalDraft(localKey);
      // Publicada vai para a página pública; rascunho volta para o editor,
      // onde o autor continua escrevendo e publica quando estiver pronto.
      navigate(status === "published" ? `/story/${result._id}` : `/editar/${result._id}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally { setSaving(null); }
  };

  if (user?.role !== "author") return <main className="grid min-h-screen place-items-center bg-universo-fundo p-6 text-center text-slate-100"><div><BookOpen className="mx-auto text-teal-300"/><h1 className="mt-4 text-2xl font-bold">A escrita é uma ferramenta de autor</h1><p className="mt-2 text-slate-400">{user ? "Sua conta é de leitor. Crie uma conta de autor para publicar no Universo." : "Entre com uma conta de autor para publicar no Universo."}</p><div className="mt-6 flex flex-wrap justify-center gap-3">{!user && <Link to="/login" className="rounded-xl bg-white/10 px-5 py-3 text-sm font-bold hover:bg-white/15">Entrar</Link>}<Link to="/login?mode=register&role=author" className="rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold hover:bg-amber-500">Criar conta de autor</Link></div></div></main>;

  return <main className="min-h-screen bg-universo-fundo px-4 py-12 text-slate-100 sm:px-8"><div className="mx-auto max-w-4xl"><form onSubmit={submit}><p className="uh-eyebrow flex items-center gap-4 text-slate-300"><span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />Nova história — o primeiro traço</p><h1 className="mt-4 text-4xl font-black leading-[0.95] sm:text-6xl">Construa um novo <span className="uh-mito">mundo.</span></h1><p className="mt-3 text-slate-400">Comece com o essencial. Você poderá expandir sua obra depois — ou salvar como rascunho e publicar quando estiver pronta.</p>
    {restoredAt && <p className="mt-4 border-l-2 border-[#e8422e] px-4 py-2 text-sm leading-6 text-slate-300">Rascunho restaurado deste aparelho, salvo às {formatSavedTime(restoredAt)}. Continue de onde parou ou <button type="button" onClick={discardLocalDraft} className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">descartar e começar do zero</button>.</p>}
    {autosavedAt && <p aria-live="polite" className="mt-3 text-xs text-slate-500">Rascunho salvo às {formatSavedTime(autosavedAt)} neste aparelho.</p>}<div className="mt-9 space-y-6 border-t border-white/15 pt-8">
    <label className="block font-semibold">Título<input required value={title} onChange={(e) => setTitle(e.target.value)} className="input mt-2" placeholder="O nome da sua história"/></label>
    <label className="block font-semibold">Sinopse<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="input mt-2" placeholder="O que espera o leitor?"/></label>
    <CoverField value={image} onChange={setImage} emptyHint="Se deixar vazio, usamos uma capa padrão por enquanto." />
    <fieldset><legend className="font-semibold">Gêneros <span className="font-normal text-slate-500">(opcional)</span></legend><div className="mt-3 flex flex-wrap gap-2">{AVAILABLE_GENRES.map((genre) => <button key={genre} type="button" aria-pressed={genres.includes(genre)} onClick={() => toggleGenre(genre)} className={`min-h-[44px] rounded-full border px-4 py-2 text-sm transition ${genres.includes(genre) ? "border-teal-300 bg-teal-300/10 text-teal-200" : "border-white/10 text-slate-400 hover:border-white/30"}`}>{genre}</button>)}</div></fieldset>
    <OriginField value={origin} onChange={setOrigin} />
    <AgeRatingField value={ageRating} onChange={setAgeRating} />
    <div><div className="flex items-center justify-between"><h2 className="font-bold">Capítulos</h2><button type="button" onClick={addChapter} className="inline-flex min-h-[44px] items-center gap-1 px-2 text-sm font-bold text-teal-300"><Plus size={16}/>Adicionar</button></div><div className="mt-4 space-y-4">{chapters.map((chapter, index) => <div key={chapter.id} className="rounded-2xl border border-white/10 bg-black/20 p-3 sm:p-4"><div className="flex gap-3"><input required value={chapter.title} onChange={(e) => change(index, "title", e.target.value)} className="input min-w-0 flex-1" aria-label={`Título do capítulo ${index + 1}`}/><button type="button" disabled={chapters.length === 1} onClick={() => removeChapter(index)} aria-label={`Excluir capítulo ${index + 1}`} title={chapters.length === 1 ? "A história precisa de ao menos um capítulo" : "Excluir capítulo"} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-30"><Trash2 size={17}/></button></div><textarea value={chapter.content} onChange={(e) => change(index, "content", e.target.value)} rows={8} className="input mt-3" placeholder="Escreva o capítulo..."/><label className="mt-3 block text-sm font-bold">Agendar publicação <span className="font-normal text-slate-400">(opcional — capítulo futuro fica oculto até a data; deixe vazio para publicar junto com a obra)</span><input type="datetime-local" className="input mt-2 font-normal" value={toLocalInput(chapter.publishAt)} onChange={(e) => change(index, "publishAt", e.target.value ? new Date(e.target.value).toISOString() : "")}/></label><label className="mt-3 block text-sm font-bold">Pergunta do autor <span className="font-normal text-slate-400">(opcional — aparece sobre os comentários do capítulo)</span><input className="input mt-2 font-normal" maxLength={300} value={chapter.authorQuestion || ""} placeholder="Ex.: você perdoaria o mestre depois disso?" onChange={(e) => change(index, "authorQuestion", e.target.value)}/></label></div>)}</div></div>
    {message && <p className="text-sm text-rose-300">{message}</p>}
    <div className="flex flex-col gap-3 sm:flex-row">
      <button type="submit" disabled={saving !== null} onClick={() => { intentRef.current = "draft"; }} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-teal-300/40 px-5 py-3.5 font-bold text-teal-200 hover:bg-teal-300/10 disabled:opacity-60"><FilePen size={17}/>{saving === "draft" ? "Salvando rascunho..." : "Salvar rascunho"}</button>
      <button type="submit" disabled={saving !== null} onClick={() => { intentRef.current = "published"; }} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3.5 font-bold hover:bg-amber-500 disabled:opacity-60"><Save size={17}/>{saving === "published" ? "Publicando..." : "Publicar história"}</button>
    </div>
    <p className="text-sm text-slate-500">Rascunho não aparece na vitrine pública: fica guardado aqui embaixo, em “Meus rascunhos”, para você continuar depois.</p>
  </div></form>

  <section id="meus-rascunhos" className="mt-10">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-black">Meus rascunhos</h2>
      <Link to={`/profile/author/${user.id}`} className="text-sm font-bold text-teal-300 hover:text-teal-200">Ver minhas histórias publicadas</Link>
    </div>
    {drafts === null ? <p className="mt-4 text-sm text-slate-400">Carregando rascunhos...</p>
      : drafts.length === 0 ? <p className="mt-4 rounded-2xl border border-dashed border-white/15 p-5 text-sm text-slate-400">Nenhum rascunho salvo ainda. Escreva acima e toque em “Salvar rascunho” para guardar sem publicar.</p>
      : <div className="mt-4 space-y-3">{drafts.map((draft) => <Link key={draft._id} to={`/editar/${draft._id}`} className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-900/60 p-4 transition hover:border-teal-300/50">
          <div className="grid h-16 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-amber-700 to-teal-700 text-xs font-black">{draft.image ? <img className="h-full w-full object-cover" src={draft.image} alt="" /> : "UH"}</div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-bold group-hover:text-teal-200">{draft.title}</h3>
            {draft.description && <p className="mt-1 line-clamp-2 text-sm text-slate-400">{draft.description}</p>}
            <span className="mt-2 inline-block rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-xs font-bold text-amber-200">Rascunho</span>
          </div>
          <span className="hidden shrink-0 items-center gap-1.5 text-sm font-bold text-teal-300 sm:inline-flex"><Pencil size={15}/>Continuar editando</span>
        </Link>)}</div>}
  </section></div></main>;
}
