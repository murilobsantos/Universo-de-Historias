import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Flag, Loader2 } from "lucide-react";
import { API_ENDPOINTS } from "../services/api";
import { REPORT_REASONS } from "../components/ReportButton";
import { useAuth } from "../contexts/AuthContext";

type Report = {
  _id: string;
  targetType: "story" | "comment";
  storyId: string | null;
  storyTitle: string;
  commentId?: string | null;
  reason: string;
  detail?: string;
  status: "open" | "resolved" | "dismissed";
  resolution?: string | null;
  createdAt: string;
  reporter?: { username?: string };
  targetAuthor?: { _id: string; username?: string; isActive?: boolean };
  snapshot?: { storyTitle?: string; commentText?: string };
  targetHidden: boolean | null;
  targetExists: boolean;
};

const REASON_LABEL: Record<string, string> = Object.fromEntries(
  REPORT_REASONS.map((option) => [option.value, option.label]),
);
const STATUS_LABEL: Record<Report["status"], string> = {
  open: "Aberta",
  resolved: "Resolvida",
  dismissed: "Descartada",
};

// Fila de moderação: só admin ou a conta editorial (o servidor decide
// em GET /api/reports; aqui a tela só mostra o que a API permitir).
export default function AdminReports() {
  const { user, loading: authLoading } = useAuth();
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [reports, setReports] = useState<Report[] | null>(null);
  const [openCount, setOpenCount] = useState(0);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_ENDPOINTS.REPORTS}?status=${filter === "open" ? "open" : "all"}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Não foi possível carregar as denúncias.");
      setReports(data.reports || []);
      setOpenCount(data.openCount || 0);
    } catch (err) {
      setReports([]);
      setError(err instanceof Error ? err.message : "Não foi possível carregar as denúncias.");
    }
  }, [filter]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  async function act(report: Report, action: "hide" | "unhide" | "resolve" | "dismiss") {
    if (actingId) return;
    setActingId(report._id);
    setFeedback("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_ENDPOINTS.REPORTS}/${report._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Não foi possível aplicar a ação.");
      setFeedback(
        action === "hide"
          ? "Conteúdo ocultado e denúncia resolvida."
          : action === "unhide"
            ? "Conteúdo reexibido e denúncia resolvida."
            : action === "dismiss"
              ? "Denúncia descartada."
              : "Denúncia resolvida sem ocultar o conteúdo.",
      );
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Não foi possível aplicar a ação.");
    } finally {
      setActingId(null);
    }
  }

  async function toggleBlock(report: Report) {
    const author = report.targetAuthor;
    if (!author?._id || actingId) return;
    const blocked = author.isActive !== false;
    if (blocked && !window.confirm(`Bloquear a conta de ${author.username}? Ela não conseguirá entrar nem usar a sessão atual.`)) return;
    setActingId(report._id);
    setFeedback("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_ENDPOINTS.REPORTS}/users/${author._id}/block`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ blocked }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Não foi possível alterar o bloqueio.");
      setFeedback(data.message || "Bloqueio atualizado.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Não foi possível alterar o bloqueio.");
    } finally {
      setActingId(null);
    }
  }

  if (authLoading) {
    return <div className="grid min-h-screen place-items-center bg-universo-fundo text-slate-300"><Loader2 className="animate-spin" /></div>;
  }
  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center bg-universo-fundo p-6 text-center text-slate-100">
        <div>
          <Flag className="mx-auto text-[#e8422e]" />
          <h1 className="mt-4 text-2xl font-black">Fila de moderação</h1>
          <p className="mt-2 text-slate-400">Entre com a conta de administração ou editorial para revisar denúncias.</p>
          <Link to="/login" className="mt-6 inline-block rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold hover:bg-amber-500">Entrar</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-universo-fundo px-[7%] py-14 text-slate-100 sm:py-20">
      <div className="relative mx-auto max-w-4xl">
        <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
          <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
          Moderação — denúncias da comunidade
        </p>
        <h1 className="mt-5 text-5xl font-black leading-[0.95] sm:text-6xl">
          Fila de <span className="uh-mito">denúncias.</span>
        </h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-400">
          {openCount === 0
            ? "Nenhuma denúncia aberta esperando revisão."
            : `${openCount} ${openCount === 1 ? "denúncia aberta" : "denúncias abertas"} esperando revisão.`}{" "}
          Ocultar tira o conteúdo das listagens e da leitura pública sem apagar nada; dá para reexibir depois.
        </p>

        <div className="mt-8 flex gap-2" role="group" aria-label="Filtrar denúncias">
          {([["open", "Abertas"], ["all", "Todas"]] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                filter === value ? "border-[#e8422e] bg-[#e8422e]/10 text-slate-100" : "border-white/15 text-slate-400 hover:border-white/35"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {feedback && <p className="mt-5 border-l-2 border-[#e8422e] px-4 py-2 text-sm text-slate-200">{feedback}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-bold text-red-200">{error}</p>}

        {reports === null ? (
          <p className="mt-10 inline-flex items-center gap-2 text-slate-400"><Loader2 size={16} className="animate-spin" /> Carregando a fila…</p>
        ) : reports.length === 0 && !error ? (
          <p className="mt-10 border border-dashed border-white/15 px-6 py-12 text-center text-slate-400">
            Nada por aqui. Quando alguém denunciar uma história ou comentário, aparece nesta fila.
          </p>
        ) : (
          <ul className="mt-8 space-y-4">
            {reports.map((report) => (
              <li key={report._id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span className={`rounded-full border px-2 py-0.5 font-bold ${report.status === "open" ? "border-[#e8422e]/60 text-[#ff8a76]" : "border-white/20 text-slate-400"}`}>
                    {STATUS_LABEL[report.status]}
                  </span>
                  <span>{report.targetType === "story" ? "História" : "Comentário"}</span>
                  <span>{new Date(report.createdAt).toLocaleString("pt-BR")}</span>
                  {report.targetHidden && <span className="font-bold text-amber-200">conteúdo oculto</span>}
                  {!report.targetExists && <span className="font-bold text-slate-400">conteúdo não existe mais</span>}
                </div>
                <h2 className="mt-3 text-lg font-black">
                  {report.storyId ? (
                    <Link to={`/story/${report.storyId}`} className="underline decoration-[#e8422e] decoration-2 underline-offset-4 hover:text-white">
                      {report.storyTitle || report.snapshot?.storyTitle || "História sem título"}
                    </Link>
                  ) : (
                    report.snapshot?.storyTitle || "História removida"
                  )}
                </h2>
                {report.targetType === "comment" && report.snapshot?.commentText && (
                  <blockquote className="mt-2 border-l-2 border-white/20 px-3 py-1 text-sm leading-6 text-slate-300">
                    “{report.snapshot.commentText}”
                  </blockquote>
                )}
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  <strong className="text-slate-100">{REASON_LABEL[report.reason] || report.reason}</strong>
                  {report.detail ? ` — ${report.detail}` : ""}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Denunciado por {report.reporter?.username || "conta removida"} · autor do conteúdo:{" "}
                  {report.targetAuthor?.username || "conta removida"}
                  {report.targetAuthor?.isActive === false ? " (conta bloqueada)" : ""}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {report.targetExists && !report.targetHidden && (
                    <button type="button" disabled={actingId === report._id} onClick={() => act(report, "hide")} className="inline-flex items-center gap-1.5 rounded-xl bg-[#e8422e] px-3.5 py-2 text-sm font-bold text-[#f4efe1] transition hover:brightness-110 disabled:opacity-60">
                      <EyeOff size={15} /> Ocultar conteúdo
                    </button>
                  )}
                  {report.targetExists && report.targetHidden && (
                    <button type="button" disabled={actingId === report._id} onClick={() => act(report, "unhide")} className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300/50 px-3.5 py-2 text-sm font-bold text-teal-200 transition hover:bg-teal-300/10 disabled:opacity-60">
                      <Eye size={15} /> Reexibir conteúdo
                    </button>
                  )}
                  {report.status === "open" && (
                    <>
                      <button type="button" disabled={actingId === report._id} onClick={() => act(report, "resolve")} className="rounded-xl border border-white/20 px-3.5 py-2 text-sm font-bold text-slate-200 transition hover:border-white/45 disabled:opacity-60">
                        Resolver sem ocultar
                      </button>
                      <button type="button" disabled={actingId === report._id} onClick={() => act(report, "dismiss")} className="rounded-xl border border-white/20 px-3.5 py-2 text-sm font-bold text-slate-400 transition hover:border-white/45 hover:text-slate-200 disabled:opacity-60">
                        Descartar
                      </button>
                    </>
                  )}
                  {report.targetAuthor?._id && (
                    <button type="button" disabled={actingId === report._id} onClick={() => toggleBlock(report)} className="rounded-xl border border-white/20 px-3.5 py-2 text-sm font-bold text-slate-400 transition hover:border-[#e8422e] hover:text-slate-100 disabled:opacity-60">
                      {report.targetAuthor.isActive === false ? "Desbloquear autor" : "Bloquear autor"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
