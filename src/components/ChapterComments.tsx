import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, MessageCircle, Star, Trash2 } from "lucide-react";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import ReportButton from "./ReportButton";

// Comentário como vem de GET /stories/:id (comments.user populado) e da
// resposta de POST /stories/:id/comments. chapterId associa o comentário ao
// capítulo (id numérico de chapters[].id); comentários antigos sem chapterId
// são da obra como um todo e não entram na lista de um capítulo.
export type ChapterComment = {
  _id: string;
  text: string;
  chapterId?: number | null;
  paragraphIndex?: number;
  rating?: number;
  date?: string;
  user?: {
    _id: string;
    username?: string;
    profile?: { avatar?: string };
  } | string;
};

type Props = {
  storyId: string;
  chapterId: number;
  // Pergunta opcional do autor para este capítulo, exibida sobre a
  // conversa como gancho de comentário.
  authorQuestion?: string;
  // Todos os comentários da história, já carregados pelo leitor junto com a
  // obra (evita um segundo GET /stories/:id, que contaria outra visualização).
  initialComments: ChapterComment[];
};

const MAX_LENGTH = 2000;

function authorOf(comment: ChapterComment) {
  if (!comment.user || typeof comment.user === "string") {
    return { id: typeof comment.user === "string" ? comment.user : "", name: "Leitor", avatar: "" };
  }
  return {
    id: comment.user._id,
    name: comment.user.username || "Leitor",
    avatar: comment.user.profile?.avatar || "",
  };
}

function formatDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Avaliação: ${value} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={13}
          className={star <= value ? "fill-amber-300 text-amber-300" : "text-slate-600"}
        />
      ))}
    </span>
  );
}

export default function ChapterComments({ storyId, chapterId, initialComments, authorQuestion }: Props) {
  const { user, loading: authLoading } = useAuth();
  const [comments, setComments] = useState<ChapterComment[]>(() =>
    initialComments
      .filter((comment) => comment.chapterId === chapterId && (comment.paragraphIndex ?? -1) === -1)
      .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()),
  );
  const [text, setText] = useState("");
  const [rating, setRating] = useState(0); // 0 = sem avaliação
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const isAdmin = (user as { role?: string } | null)?.role === "admin";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_ENDPOINTS.STORY_BY_ID(storyId)}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          text: trimmed,
          chapterId,
          paragraphIndex: -1,
          ...(rating > 0 ? { rating } : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || "Não foi possível enviar o comentário. Tente de novo.");
      }
      setComments((current) => [data as ChapterComment, ...current]);
      setText("");
      setRating(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar o comentário. Tente de novo.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: string) {
    if (deletingId) return;
    setDeletingId(commentId);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_ENDPOINTS.STORY_BY_ID(storyId)}/comments/${commentId}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || "Não foi possível apagar o comentário. Tente de novo.");
      }
      setComments((current) => current.filter((comment) => comment._id !== commentId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível apagar o comentário. Tente de novo.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section aria-label="Comentários do capítulo" className="border-t border-white/10 py-10">
      <h2 className="inline-flex items-center gap-2 text-xl font-black text-slate-100">
        <MessageCircle size={20} className="text-teal-300" />
        Comentários do capítulo
        <span className="text-sm font-bold text-slate-500">({comments.length})</span>
      </h2>

      {authorQuestion?.trim() && (
        <figure className="mt-6 border-l-2 border-[#e8422e] px-4 py-1">
          <figcaption className="uh-eyebrow text-slate-400">Pergunta do autor</figcaption>
          <blockquote className="mt-2 font-serif text-xl italic leading-8 text-slate-100">
            {authorQuestion.trim()}
          </blockquote>
        </figure>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-bold text-red-200">
          {error}
        </p>
      )}

      {authLoading ? (
        <p className="mt-6 inline-flex items-center gap-2 text-sm text-slate-400">
          <Loader2 size={16} className="animate-spin" /> Carregando sua sessão…
        </p>
      ) : user ? (
        <form onSubmit={handleSubmit} className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <label htmlFor="chapter-comment-text" className="text-sm font-bold text-slate-200">
            O que você achou deste capítulo?
          </label>
          <textarea
            id="chapter-comment-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={MAX_LENGTH}
            rows={3}
            placeholder="Escreva seu comentário para o autor…"
            className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-universo-fundo px-3 py-2 text-sm leading-6 text-slate-100 placeholder:text-slate-500 focus:border-teal-300/50 focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1" role="group" aria-label="Avaliação em estrelas (opcional)">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} ${star === 1 ? "estrela" : "estrelas"}`}
                  aria-pressed={rating === star}
                  title={rating === star ? "Clique de novo para não avaliar" : `Avaliar com ${star} ${star === 1 ? "estrela" : "estrelas"}`}
                  onClick={() => setRating(rating === star ? 0 : star)}
                  className="rounded p-0.5 transition hover:scale-110"
                >
                  <Star size={20} className={star <= rating ? "fill-amber-300 text-amber-300" : "text-slate-500"} />
                </button>
              ))}
              <span className="ml-1 text-xs text-slate-500">{rating > 0 ? `${rating}/5` : "sem avaliação"}</span>
            </div>
            <div className="inline-flex items-center gap-3">
              <span className="text-xs text-slate-500">{text.length}/{MAX_LENGTH}</span>
              <button
                type="submit"
                disabled={submitting || !text.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {submitting ? "Enviando…" : "Comentar"}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <p className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 text-sm text-slate-300">
          <Link to="/login" className="font-bold text-teal-200 hover:text-teal-100">Entre na sua conta</Link>{" "}
          para comentar e avaliar este capítulo.
        </p>
      )}

      {comments.length === 0 ? (
        <p className="mt-8 text-center text-sm text-slate-500">
          Ainda não há comentários neste capítulo. Seja a primeira pessoa a comentar.
        </p>
      ) : (
        <ul className="mt-8 space-y-4">
          {comments.map((comment) => {
            const author = authorOf(comment);
            const canDelete = Boolean(user) && (author.id === user?.id || isAdmin);
            return (
              <li key={comment._id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-start gap-3">
                  {author.avatar ? (
                    <img src={author.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-600/20 text-sm font-black text-amber-200">
                      {author.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-bold text-slate-100">{author.name}</span>
                      {comment.rating ? <Stars value={comment.rating} /> : null}
                      <span className="text-xs text-slate-500">{formatDate(comment.date)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">{comment.text}</p>
                    {user && author.id !== user.id && (
                      <span className="mt-2 block">
                        <ReportButton compact targetType="comment" storyId={storyId} commentId={comment._id} />
                      </span>
                    )}
                    {canDelete && confirmDeleteId !== comment._id && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(comment._id)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-slate-400 transition hover:text-red-300"
                      >
                        <Trash2 size={13} /> Apagar
                      </button>
                    )}
                    {canDelete && confirmDeleteId === comment._id && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-slate-300">Apagar este comentário?</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(comment._id)}
                          disabled={deletingId === comment._id}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-500/90 px-2.5 py-1 font-bold text-white transition hover:bg-red-400 disabled:opacity-50"
                        >
                          {deletingId === comment._id && <Loader2 size={12} className="animate-spin" />}
                          Apagar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={deletingId === comment._id}
                          className="rounded-lg border border-white/15 px-2.5 py-1 font-bold text-slate-300 transition hover:text-white disabled:opacity-50"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
