import React, { useState } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { API_ENDPOINTS } from "../services/api";

// Seguir a história por e-mail, sem criar conta: um campo, um toque.
// variant "paper" para o fim do capítulo (fundo claro), "dark" para a
// página da história.
export default function EmailSubscribe({
  storyId,
  storyTitle,
  variant = "paper",
}: {
  storyId: string;
  storyTitle: string;
  variant?: "paper" | "dark";
}) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const dark = variant === "dark";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (state === "sending" || state === "done") return;
    setState("sending");
    setMessage("");
    try {
      const response = await fetch(API_ENDPOINTS.SUBSCRIBE_EMAIL(storyId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Não foi possível registrar agora.");
      setState("done");
      setMessage(data.message || "Pronto — avisamos quando sair capítulo novo.");
      try { localStorage.setItem(`uh-aviso-email-${storyId}`, "true"); } catch { /* ok */ }
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Não foi possível registrar agora.");
    }
  };

  if (state === "done") {
    return (
      <p className={`inline-flex items-center gap-2 border px-4 py-3 text-sm font-bold ${dark ? "border-[#e8422e]/60 text-[#ff8a76]" : "border-[#e8422e]/50 text-[#b02e1e]"}`} role="status">
        <BellRing size={16} />{message}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="w-full max-w-md">
      <label htmlFor={`aviso-email-${storyId}`} className={`text-sm leading-6 ${dark ? "text-slate-300" : "text-[#3a3c33]"}`}>
        Receber aviso de capítulo novo de <strong>{storyTitle}</strong> por e-mail, sem criar conta:
      </label>
      <div className="mt-2 flex">
        <input
          id={`aviso-email-${storyId}`}
          type="email"
          required
          autoComplete="email"
          placeholder="seu@email.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={`min-h-[44px] min-w-0 flex-1 border bg-transparent px-3 text-sm outline-none focus:border-[#e8422e] ${dark ? "border-white/25 text-slate-100 placeholder:text-slate-500" : "border-[#12140f]/30 text-[#12140f] placeholder:text-[#6f6d64]"}`}
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 bg-[#e8422e] px-4 text-sm font-bold text-white transition hover:bg-[#c93420] disabled:opacity-60"
        >
          {state === "sending" ? <Loader2 size={15} className="animate-spin" /> : <BellRing size={15} />}
          Avisar-me
        </button>
      </div>
      <p className={`mt-2 text-xs ${dark ? "text-slate-500" : "text-[#6f6d64]"}`}>
        Só o aviso de capítulo novo desta história. Cancele pelo link do próprio e-mail.
      </p>
      {state === "error" && <p className="mt-2 text-xs font-bold text-[#b02e1e]" role="alert">{message}</p>}
    </form>
  );
}
