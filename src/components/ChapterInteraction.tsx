import React, { useEffect, useState } from "react";
import { API_ENDPOINTS } from "../services/api";
import { visitorId } from "../readingProgress";

type InteractionState = {
  reactions: number;
  reacted: boolean;
  poll: {
    question: string;
    options: string[];
    votes: number[];
    totalVotes: number;
    myVote: number | null;
  };
};

// Fim de capítulo sem conta: selo de 1 toque + enquete curta. Contagem
// só aparece quando existe (>0) — sala vazia não se expõe. Resultado da
// enquete aparece depois de votar.
export default function ChapterInteraction({
  storyId,
  chapterId,
}: {
  storyId: string;
  chapterId: number;
}) {
  const [state, setState] = useState<InteractionState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_ENDPOINTS.CHAPTER_INTERACTION(storyId, chapterId)}?visitorId=${encodeURIComponent(visitorId())}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => { if (!cancelled && data) setState(data); })
      .catch(() => { /* bloco opcional */ });
    return () => { cancelled = true; };
  }, [storyId, chapterId]);

  const act = async (path: string, body: Record<string, unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId: visitorId(), ...body }),
      });
      if (response.ok) setState(await response.json());
    } catch { /* mantém o estado atual */ } finally {
      setBusy(false);
    }
  };

  if (!state) return null;
  const { poll } = state;
  const voted = poll.myVote !== null;

  return (
    <div className="uh-reveal border-t border-[#12140f]/20 py-8">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={busy}
          aria-pressed={state.reacted}
          onClick={() => void act(API_ENDPOINTS.CHAPTER_REACTION(storyId, chapterId), {})}
          className={`inline-flex min-h-[44px] items-center gap-2.5 border px-4 py-2 text-sm font-bold transition disabled:opacity-60 ${
            state.reacted
              ? "uh-carimbado border-[#e8422e] text-[#b02e1e]"
              : "border-[#12140f]/30 text-[#3a3c33] hover:border-[#e8422e] hover:text-[#12140f]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`grid h-7 w-7 place-items-center text-sm font-black ${state.reacted ? "bg-[#e8422e] text-white" : "border border-current"}`}
          >
            史
          </span>
          {state.reacted ? "Selado" : "Selar este capítulo"}
          {state.reactions > 0 && <span className="uh-numeral">· {state.reactions}</span>}
        </button>
        <p className="text-sm text-[#6f6d64]">Um toque, sem conta — o autor vê que você passou por aqui.</p>
      </div>

      <div className="mt-8">
        <p className="uh-eyebrow flex items-center gap-4 text-[#6f6d64]">
          <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />À margem, em um toque
        </p>
        <p className="mt-3 text-lg font-bold text-[#12140f]">{poll.question}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {poll.options.map((option, index) => {
            const mine = poll.myVote === index;
            const share = voted && poll.totalVotes > 0
              ? Math.round((poll.votes[index] / poll.totalVotes) * 100)
              : null;
            return (
              <button
                key={option}
                type="button"
                disabled={busy}
                aria-pressed={mine}
                onClick={() => void act(API_ENDPOINTS.CHAPTER_POLL(storyId, chapterId), { option: index })}
                className={`relative min-h-[44px] overflow-hidden border px-4 py-2.5 text-left text-sm font-bold transition disabled:opacity-60 ${
                  mine
                    ? "border-[#e8422e] text-[#b02e1e]"
                    : "border-[#12140f]/30 text-[#3a3c33] hover:border-[#e8422e] hover:text-[#12140f]"
                }`}
              >
                {share !== null && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-[#e8422e]/10"
                    style={{ width: `${share}%` }}
                  />
                )}
                <span className="relative flex items-center justify-between gap-2">
                  {option}
                  {share !== null && <span className="uh-numeral">{share}%</span>}
                </span>
              </button>
            );
          })}
        </div>
        {voted && poll.totalVotes > 0 && (
          <p className="mt-3 text-xs text-[#6f6d64]">
            {poll.totalVotes === 1 ? "1 voto até aqui — o seu abre a margem." : `${poll.totalVotes} votos até aqui.`}
          </p>
        )}
      </div>
    </div>
  );
}
