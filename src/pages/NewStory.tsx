import { BookOpen, Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

type Chapter = { id: number; title: string; content: string };
const AVAILABLE_GENRES = ["Ficção Científica", "Fantasia", "Romance", "Mistério", "Aventura", "Terror", "Drama", "Suspense"] as const;

export default function NewStory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([{ id: 1, title: "Capítulo 1", content: "" }]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const change = (index: number, key: keyof Chapter, value: string) => setChapters((current) => current.map((chapter, i) => i === index ? { ...chapter, [key]: value } : chapter));
  const toggleGenre = (genre: string) => setGenres((current) => current.includes(genre) ? current.filter((item) => item !== genre) : [...current, genre]);
  const addChapter = () => setChapters((current) => [...current, { id: current.length + 1, title: `Capítulo ${current.length + 1}`, content: "" }]);
  const removeChapter = (index: number) => setChapters((current) => current.filter((_, i) => i !== index).map((item, i) => ({ ...item, id: i + 1 })));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) return;
    if (!chapters.every((chapter) => chapter.title.trim() && chapter.content.trim())) return setMessage("Todo capítulo precisa de título e conteúdo.");
    setSaving(true); setMessage("");
    try {
      const response = await fetch(API_ENDPOINTS.STORIES, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, description, chapters, genres, tags: [], status: "published" })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      navigate(`/story/${result._id}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível publicar.");
    } finally { setSaving(false); }
  };

  if (user?.role !== "author") return <main className="grid min-h-screen place-items-center bg-[#080b1c] p-6 text-center text-slate-100"><div><BookOpen className="mx-auto text-cyan-300"/><h1 className="mt-4 text-2xl font-bold">A escrita é uma ferramenta de autor</h1><p className="mt-2 text-slate-400">{user ? "Sua conta é de leitor. Crie uma conta de autor para publicar no Universo." : "Entre com uma conta de autor para publicar no Universo."}</p><div className="mt-6 flex flex-wrap justify-center gap-3">{!user && <Link to="/login" className="rounded-xl bg-white/10 px-5 py-3 text-sm font-bold hover:bg-white/15">Entrar</Link>}<Link to="/login?mode=register&role=author" className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-bold hover:bg-violet-400">Criar conta de autor</Link></div></div></main>;

  return <main className="min-h-screen bg-[#080b1c] px-4 py-12 text-slate-100 sm:px-8"><form onSubmit={submit} className="mx-auto max-w-4xl"><p className="text-sm font-bold text-cyan-300">NOVA HISTÓRIA</p><h1 className="mt-2 text-4xl font-black">Construa um novo mundo.</h1><p className="mt-3 text-slate-400">Comece com o essencial. Você poderá expandir sua obra depois.</p><div className="mt-9 space-y-6 rounded-3xl border border-white/10 bg-slate-900/60 p-6 sm:p-8">
    <label className="block font-semibold">Título<input required value={title} onChange={(e) => setTitle(e.target.value)} className="input mt-2" placeholder="O nome da sua história"/></label>
    <label className="block font-semibold">Sinopse<textarea required value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="input mt-2" placeholder="O que espera o leitor?"/></label>
    <fieldset><legend className="font-semibold">Gêneros <span className="font-normal text-slate-500">(opcional)</span></legend><div className="mt-3 flex flex-wrap gap-2">{AVAILABLE_GENRES.map((genre) => <button key={genre} type="button" aria-pressed={genres.includes(genre)} onClick={() => toggleGenre(genre)} className={`rounded-full border px-3 py-2 text-sm transition ${genres.includes(genre) ? "border-cyan-300 bg-cyan-300/10 text-cyan-200" : "border-white/10 text-slate-400 hover:border-white/30"}`}>{genre}</button>)}</div></fieldset>
    <div><div className="flex items-center justify-between"><h2 className="font-bold">Capítulos</h2><button type="button" onClick={addChapter} className="inline-flex items-center gap-1 text-sm font-bold text-cyan-300"><Plus size={16}/>Adicionar</button></div><div className="mt-4 space-y-4">{chapters.map((chapter, index) => <div key={chapter.id} className="rounded-2xl border border-white/10 bg-black/20 p-4"><div className="flex gap-3"><input required value={chapter.title} onChange={(e) => change(index, "title", e.target.value)} className="input"/><button type="button" disabled={chapters.length === 1} onClick={() => removeChapter(index)} className="rounded-xl p-3 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-30"><Trash2 size={17}/></button></div><textarea required value={chapter.content} onChange={(e) => change(index, "content", e.target.value)} rows={8} className="input mt-3" placeholder="Escreva o capítulo..."/></div>)}</div></div>
    {message && <p className="text-sm text-rose-300">{message}</p>}<button disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3.5 font-bold hover:bg-violet-400 disabled:opacity-60"><Save size={17}/>{saving ? "Publicando..." : "Publicar história"}</button>
  </div></form></main>;
}
