import { useEffect, useState } from "react";
import { ArrowLeft, Eye, Plus, Save, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CoverField from "../components/CoverField";
import OriginField from "../components/OriginField";
import { AgeRatingField, normalizeAgeRating, type AgeRating } from "../components/AgeRating";
import type { StoryOrigin } from "../components/OriginBadge";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { clearLocalDraft, formatSavedTime, loadLocalDraft, useDraftAutosave } from "../hooks/useDraftAutosave";

type StoryStatus = "draft" | "published" | "archived";
type Draft = {
  title: string;
  description: string;
  image: string;
  genres: string[];
  tags: string[];
  chapters: { id: number; title: string; content: string; authorQuestion?: string; publishAt?: string | null }[];
  status: StoryStatus;
  origin: StoryOrigin;
  ageRating: AgeRating;
  hidden?: boolean;
};

const genres = ["Fantasia", "Aventura", "Ficção Científica", "Suspense", "Mistério", "Romance", "Terror", "Drama"];
const STATUS_LABEL: Record<StoryStatus, string> = { draft: "封 Selada (rascunho)", published: "開 Aberta (publicada)", archived: "Arquivada" };

const toLocalInput = (iso?: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
export default function EditStory() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [savedStatus, setSavedStatus] = useState<StoryStatus>("draft");
  // Origem como está salva: se já é IA, o selo está travado (catraca).
  const [savedOrigin, setSavedOrigin] = useState<StoryOrigin>("human");
  const [message, setMessage] = useState("");
  const [messageKind, setMessageKind] = useState<"error" | "success">("error");
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Autosave local: alterações ainda não salvas no servidor ficam neste
  // aparelho (por autor + obra) e são restauradas ao reabrir o editor.
  const [serverDraft, setServerDraft] = useState<Draft | null>(null);
  const [restoreChecked, setRestoreChecked] = useState(false);
  const [restoredAt, setRestoredAt] = useState<string | null>(null);
  const localKey = user && id ? `uh-editor-draft:editar:${user.id}:${id}` : null;

  useEffect(() => {
    if (!id) return;
    const token = localStorage.getItem("token");
    fetch(API_ENDPOINTS.STORY_BY_ID(id), { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => {
        const status: StoryStatus = data.status === "published" || data.status === "archived" ? data.status : "draft";
        setDraft({
          title: data.title || "",
          description: data.description || "",
          image: data.image || "",
          genres: data.genres || [],
          tags: data.tags || [],
          chapters: data.chapters || [],
          status,
          origin: data.origin === "ai" ? "ai" : "human",
          ageRating: normalizeAgeRating(data.ageRating),
          hidden: Boolean(data.hidden),
        });
        setServerDraft({
          title: data.title || "",
          description: data.description || "",
          image: data.image || "",
          genres: data.genres || [],
          tags: data.tags || [],
          chapters: data.chapters || [],
          status,
          origin: data.origin === "ai" ? "ai" : "human",
          ageRating: normalizeAgeRating(data.ageRating),
          hidden: Boolean(data.hidden),
        });
        setSavedStatus(status);
        setSavedOrigin(data.origin === "ai" ? "ai" : "human");
      })
      .catch(() => setLoadError("Não foi possível abrir esta obra para edição. Confira se você entrou como o autor dela e se a história ainda existe."));
  }, [id]);

  // Ao abrir: se há alterações locais diferentes da versão do servidor,
  // elas voltam para a tela (com aviso e opção de descartar).
  useEffect(() => {
    if (!serverDraft || restoreChecked || authLoading) return;
    if (localKey) {
      const stored = loadLocalDraft<Draft>(localKey);
      const data = stored?.data;
      if (stored && data && typeof data.title === "string" && Array.isArray(data.chapters)
        && JSON.stringify(data) !== JSON.stringify(serverDraft)) {
        setDraft(data);
        setRestoredAt(stored.savedAt);
      }
    }
    setRestoreChecked(true);
  }, [serverDraft, restoreChecked, authLoading, localKey]);

  const autosavedAt = useDraftAutosave<Draft>(
    localKey || "uh-editor-draft:desligado",
    draft || serverDraft || { title: "", description: "", image: "", genres: [], tags: [], chapters: [], status: "draft" as StoryStatus, origin: "human" as StoryOrigin, ageRating: "Livre" as AgeRating },
    Boolean(localKey && draft && restoreChecked),
    serverDraft || { title: "", description: "", image: "", genres: [], tags: [], chapters: [], status: "draft" as StoryStatus, origin: "human" as StoryOrigin, ageRating: "Livre" as AgeRating }
  );

  const discardLocalDraft = () => {
    if (localKey) clearLocalDraft(localKey);
    if (serverDraft) setDraft(serverDraft);
    setRestoredAt(null);
  };

  const showMessage = (text: string, kind: "error" | "success" = "error") => {
    setMessage(text);
    setMessageKind(kind);
  };

  const save = async () => {
    if (!draft || !id) return;
    const token = localStorage.getItem("token");
    if (!token) return showMessage("Entre como autor para editar.");
    if (!draft.title.trim()) return showMessage("O título é obrigatório.");
    if (draft.status === "published" && !draft.description.trim())
      return showMessage("Escreva uma sinopse antes de publicar (o rascunho pode ficar sem).");
    if (draft.status === "published" && draft.chapters.length === 0) return showMessage("A história precisa de ao menos um capítulo para publicar.");
    if (draft.status === "published" && !draft.chapters.every((chapter) => chapter.title.trim() && chapter.content.trim()))
      return showMessage("Todo capítulo precisa de título e conteúdo para publicar. Como rascunho, pode salvar incompleto.");

    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(API_ENDPOINTS.STORY_BY_ID(id), {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...draft, image: draft.image.trim() }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Não foi possível salvar. Verifique se você é o autor da obra.");
      if (localKey) clearLocalDraft(localKey);
      setServerDraft(draft);
      setRestoredAt(null);
      setSavedStatus(draft.status);
      setSavedOrigin(draft.origin);
      if (draft.status === "published") {
        navigate(`/story/${id}`);
      } else {
        // Rascunho não tem página pública: fica no editor e confirma o salvamento.
        showMessage("Rascunho salvo. Ele continua fora da vitrine pública — publique quando estiver pronto.", "success");
      }
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  };

  const deleteStory = async () => {
    if (!id) return;
    const token = localStorage.getItem("token");
    if (!token) return showMessage("Entre como autor para excluir.");
    setDeleting(true);
    setMessage("");
    try {
      const response = await fetch(API_ENDPOINTS.STORY_BY_ID(id), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Não foi possível excluir a história.");
      if (localKey) clearLocalDraft(localKey);
      navigate(user ? `/profile/author/${user.id}` : "/nova");
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "Não foi possível excluir a história.");
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  if (!draft) {
    return (
      <main className="grid min-h-screen place-items-center bg-universo-fundo p-6 text-center text-slate-300">
        <div>
          <p>{loadError || "Abrindo editor..."}</p>
          {loadError && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/nova" className="rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white hover:bg-amber-500">Ir para meus rascunhos</Link>
              <Link to="/" className="rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/15">Voltar ao início</Link>
            </div>
          )}
        </div>
      </main>
    );
  }

  const updateChapter = (index: number, key: "title" | "content" | "authorQuestion" | "publishAt", value: string) =>
    setDraft({ ...draft, chapters: draft.chapters.map((chapter, current) => (current === index ? { ...chapter, [key]: value } : chapter)) });
  const statusChanged = draft.status !== savedStatus;
  const saveLabel = saving
    ? "Salvando..."
    : statusChanged && draft.status === "published"
      ? "Tirar o selo e publicar"
      : statusChanged && draft.status === "draft"
        ? "Selar como rascunho"
        : "Salvar alterações";

  return (
    <main className="min-h-screen bg-universo-fundo px-4 py-10 text-slate-100 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link to="/nova" className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-300 hover:text-teal-200">
          <ArrowLeft size={16} /> Meus rascunhos e nova história
        </Link>
        <p className="mt-6 text-xs font-bold tracking-[.22em] text-teal-300">OFICINA DO ARTESÃO</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <div><p className="uh-eyebrow flex items-center gap-4 text-slate-300"><span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />Oficina do artesão</p><h1 className="mt-3 text-4xl font-black leading-[0.95] sm:text-5xl">Editar <span className="uh-mito">história.</span></h1></div>
          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${savedStatus === "published" ? "border-emerald-300/40 bg-emerald-300/10 text-emerald-200" : "border-amber-300/40 bg-amber-300/10 text-amber-200"}`}>
            {STATUS_LABEL[savedStatus]}
          </span>
          {savedStatus === "published" && (
            <Link to={`/story/${id}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-300 hover:text-teal-200">
              <Eye size={15} /> Ver página pública
            </Link>
          )}
        </div>

        {restoredAt && (
          <p className="mt-6 border-l-2 border-[#e8422e] px-4 py-2 text-sm leading-6 text-slate-300">
            Alterações não salvas foram restauradas deste aparelho (salvas às {formatSavedTime(restoredAt)}).
            Elas só valem no servidor depois de salvar.{" "}
            <button type="button" onClick={discardLocalDraft} className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">
              Descartar e voltar à versão salva
            </button>
          </p>
        )}

        <div className="mt-8 space-y-5 border-t border-white/15 pt-8">
          <Field label="Título">
            <input className="input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </Field>
          <Field label="Sinopse">
            <textarea className="input" rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </Field>
          <CoverField value={draft.image} onChange={(image) => setDraft({ ...draft, image })} />
          <Field label="Gêneros">
            <div className="flex flex-wrap gap-2">
              {genres.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  aria-pressed={draft.genres.includes(genre)}
                  onClick={() => setDraft({ ...draft, genres: draft.genres.includes(genre) ? draft.genres.filter((item) => item !== genre) : [...draft.genres, genre] })}
                  className={`min-h-[44px] rounded-full border px-4 py-2 text-sm ${draft.genres.includes(genre) ? "border-teal-300/50 bg-teal-300/10 text-teal-100" : "border-white/10 text-slate-400"}`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </Field>
          <OriginField value={draft.origin} locked={savedOrigin === "ai"} onChange={(origin) => setDraft({ ...draft, origin })} />
          <AgeRatingField value={draft.ageRating} onChange={(ageRating) => setDraft({ ...draft, ageRating })} />
          {draft.hidden && <p className="border-l-2 border-[#e8422e] px-4 py-2 text-sm leading-6 text-slate-300">Esta obra foi <strong>ocultada pela moderação</strong> e não aparece para leitores. Você pode continuar editando; para pedir revisão, fale com a gente pelo <Link to="/contact" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">contato</Link>.</p>}
          <Field label="Tags (separadas por vírgula)">
            <input
              className="input"
              value={draft.tags.join(", ")}
              onChange={(e) => setDraft({ ...draft, tags: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })}
            />
          </Field>

          <fieldset>
            <legend className="text-sm font-bold">Visibilidade</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Visibilidade da história">
              {([
                { value: "draft", title: "Rascunho", hint: "Fora da vitrine pública. Só você continua editando." },
                { value: "published", title: "Publicada", hint: "Visível para leitores na Home, na busca e no seu perfil." },
              ] as const).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={draft.status === option.value}
                  onClick={() => setDraft({ ...draft, status: option.value })}
                  className={`rounded-2xl border p-4 text-left transition ${draft.status === option.value ? "border-teal-300/60 bg-teal-300/10" : "border-white/10 hover:border-white/30"}`}
                >
                  <span className="font-bold">{option.title}</span>
                  <span className="mt-1 block text-sm text-slate-400">{option.hint}</span>
                </button>
              ))}
            </div>
            {savedStatus === "archived" && draft.status === "archived" && (
              <p className="mt-2 text-sm text-amber-200">Esta história está arquivada. Escolha rascunho ou publicada e salve para trazê-la de volta.</p>
            )}
            {statusChanged && (
              <p className="mt-2 text-sm text-amber-200">
                A troca para “{STATUS_LABEL[draft.status]}” só vale depois de salvar.
              </p>
            )}
          </fieldset>
        </div>

        <section className="mt-6 space-y-4">
          <h2 className="text-2xl font-black">Capítulos</h2>
          {draft.chapters.map((chapter, index) => (
            <article key={chapter.id} className="rounded-2xl border border-white/10 bg-universo-superficie p-4 sm:p-5">
              <div className="flex justify-between gap-4">
                <input className="input min-w-0 flex-1 font-bold" value={chapter.title} aria-label={`Título do capítulo ${index + 1}`} onChange={(e) => updateChapter(index, "title", e.target.value)} />
                <button
                  type="button"
                  disabled={draft.chapters.length === 1}
                  onClick={() => setDraft({ ...draft, chapters: draft.chapters.filter((_, item) => item !== index) })}
                  aria-label={`Excluir capítulo ${index + 1}`}
                  title={draft.chapters.length === 1 ? "A história precisa de ao menos um capítulo" : "Excluir capítulo (vale ao salvar)"}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-rose-300 hover:bg-rose-500/10 disabled:opacity-30"
                >
                  <Trash2 size={18} />
                </button>
              </div>
              <textarea className="input mt-3" rows={8} value={chapter.content} onChange={(e) => updateChapter(index, "content", e.target.value)} />
              <label className="mt-3 block text-sm font-bold">
                Agendar publicação <span className="font-normal text-slate-400">(opcional — capítulo futuro fica oculto até a data e é anunciado ao salvar depois dela; vazio publica já)</span>
                <input type="datetime-local" className="input mt-2 font-normal" value={toLocalInput(chapter.publishAt)} onChange={(e) => updateChapter(index, "publishAt", e.target.value ? new Date(e.target.value).toISOString() : "")} />
              </label>
              <label className="mt-3 block text-sm font-bold">
                Pergunta do autor <span className="font-normal text-slate-400">(opcional — aparece sobre os comentários do capítulo)</span>
                <input className="input mt-2 font-normal" maxLength={300} value={chapter.authorQuestion || ""} placeholder="Ex.: você perdoaria o mestre depois disso?" onChange={(e) => updateChapter(index, "authorQuestion", e.target.value)} />
              </label>
            </article>
          ))}
          <button
            type="button"
            onClick={() => setDraft({ ...draft, chapters: [...draft.chapters, { id: Math.max(0, ...draft.chapters.map((chapter) => chapter.id)) + 1, title: `Capítulo ${draft.chapters.length + 1}`, content: "" }] })}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-bold hover:border-teal-300/50 sm:w-auto"
          >
            <Plus size={16} /> Adicionar capítulo
          </button>
          <p className="text-sm text-slate-500">Excluir ou adicionar capítulos só vale depois de salvar as alterações.</p>
        </section>

        {message && <p className={`mt-5 text-sm ${messageKind === "success" ? "text-emerald-300" : "text-rose-300"}`}>{message}</p>}
        {autosavedAt && JSON.stringify(draft) !== JSON.stringify(serverDraft) && <p aria-live="polite" className="mt-3 text-xs text-slate-500">Rascunho salvo às {formatSavedTime(autosavedAt)} neste aparelho.</p>}
        <button onClick={save} disabled={saving || deleting} className="mt-7 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3.5 text-sm font-bold hover:bg-amber-500 disabled:opacity-60 sm:w-auto">
          <Save size={17} /> {saveLabel}
        </button>

        <section className="mt-12 rounded-3xl border border-rose-400/25 bg-rose-500/5 p-5 sm:p-7">
          <h2 className="text-xl font-black text-rose-200">Excluir história</h2>
          <p className="mt-2 text-sm text-slate-400">
            Apaga “{draft.title || "esta história"}” com todos os capítulos, comentários e favoritos. Não tem como desfazer.
            Se quiser só tirar do ar, troque a visibilidade para rascunho e salve.
          </p>
          {confirmingDelete ? (
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={deleteStory} disabled={deleting} className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold hover:bg-rose-500 disabled:opacity-60">
                <Trash2 size={16} /> {deleting ? "Excluindo..." : "Sim, excluir definitivamente"}
              </button>
              <button onClick={() => setConfirmingDelete(false)} disabled={deleting} className="rounded-xl border border-white/15 px-5 py-3 text-sm font-bold hover:border-white/40 disabled:opacity-60">
                Cancelar
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmingDelete(true)} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-rose-400/50 px-5 py-3 text-sm font-bold text-rose-200 hover:bg-rose-500/10">
              <Trash2 size={16} /> Excluir história
            </button>
          )}
        </section>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-bold">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}
