import { useState } from "react";
import { Link } from "react-router-dom";
import { Flag, Loader2 } from "lucide-react";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

export const REPORT_REASONS = [
  { value: "plagio", label: "Plágio / obra de outra pessoa" },
  { value: "conteudo-inadequado", label: "Conteúdo inadequado ou ilegal" },
  { value: "assedio", label: "Assédio ou discurso de ódio" },
  { value: "spam", label: "Spam ou propaganda" },
  { value: "classificacao-incorreta", label: "Classificação etária incorreta" },
  { value: "outro", label: "Outro motivo" },
] as const;

// Botão "Denunciar" de história ou comentário. Abre um painel curto
// (motivo + detalhe opcional) e envia para POST /api/reports.
// Denúncia exige conta: sem login, o painel aponta para /login.
export default function ReportButton({
  targetType,
  storyId,
  commentId,
  compact = false,
}: {
  targetType: "story" | "comment";
  storyId: string;
  commentId?: string;
  compact?: boolean;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0].value);
  const [detail, setDetail] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setFeedback("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.REPORTS, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          targetType,
          storyId,
          ...(targetType === "comment" ? { commentId } : {}),
          reason,
          detail: detail.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Não foi possível registrar a denúncia.");
      setDone(true);
      setFeedback(data?.message || "Denúncia registrada. A moderação vai revisar.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Não foi possível registrar a denúncia.");
    } finally {
      setSending(false);
    }
  }

  return (
    <span className={compact ? "inline-block" : "inline-block align-top"}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className={
          compact
            ? "inline-flex items-center gap-1 text-xs font-bold text-slate-400 transition hover:text-[#e8422e]"
            : "inline-flex items-center gap-2 border border-white/25 px-4 py-3 text-sm font-bold transition hover:border-[#e8422e]"
        }
      >
        <Flag size={compact ? 13 : 16} /> Denunciar
      </button>
      {open && (
        <span className="mt-3 block w-full min-w-64 max-w-md rounded-2xl border border-white/15 bg-black/30 p-4 text-left">
          {done ? (
            <span className="block text-sm leading-6 text-teal-200">{feedback}</span>
          ) : !user ? (
            <span className="block text-sm leading-6 text-slate-300">
              Para denunciar,{" "}
              <Link to="/login" className="font-bold text-teal-200 underline decoration-[#e8422e] decoration-2 underline-offset-4">
                entre na sua conta
              </Link>
              . Assim a moderação consegue evitar denúncias repetidas e abusivas.
            </span>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <label className="block text-sm font-bold text-slate-200">
                Motivo da denúncia
                <select
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className="input mt-2 w-full"
                >
                  {REPORT_REASONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-bold text-slate-200">
                Detalhe <span className="font-normal text-slate-500">(opcional)</span>
                <textarea
                  value={detail}
                  onChange={(event) => setDetail(event.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder={
                    reason === "plagio"
                      ? "Se for plágio, conte de onde a obra foi copiada (link, autor original…)"
                      : "Conte o que a moderação precisa saber…"
                  }
                  className="input mt-2 w-full"
                />
              </label>
              {feedback && <span className="block text-sm text-rose-300">{feedback}</span>}
              <span className="flex gap-2">
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#e8422e] px-4 py-2 text-sm font-bold text-[#f4efe1] transition hover:brightness-110 disabled:opacity-60"
                >
                  {sending && <Loader2 size={14} className="animate-spin" />}
                  {sending ? "Enviando…" : "Enviar denúncia"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-sm font-bold text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
              </span>
            </form>
          )}
        </span>
      )}
    </span>
  );
}
