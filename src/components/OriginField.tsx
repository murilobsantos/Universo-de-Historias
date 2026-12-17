import { Bot, Feather, Lock } from "lucide-react";
import type { StoryOrigin } from "./OriginBadge";

// Campo de origem da obra (criação e edição).
// Regra do servidor (server/validation/storyOrigin.js): declarar IA é
// livre; remover o selo depois é só para admin. Por isso, quando a obra
// já está salva como IA (locked), a opção humana aparece travada aqui —
// a tela não promete o que a API vai recusar.
export default function OriginField({
  value,
  onChange,
  locked = false,
}: {
  value: StoryOrigin;
  onChange: (origin: StoryOrigin) => void;
  locked?: boolean;
}) {
  const options = [
    {
      value: "human" as const,
      icon: <Feather size={16} />,
      title: "Escrita por mim",
      hint: "Obra de autor humano, sem selo. É o padrão do Universo.",
      disabled: locked,
    },
    {
      value: "ai" as const,
      icon: <Bot size={16} />,
      title: "História de IA",
      hint: "Gerada com inteligência artificial. Ganha o selo “História de IA” no card e na página da obra.",
      disabled: false,
    },
  ];
  return (
    <fieldset>
      <legend className="font-semibold">Origem da obra</legend>
      <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Origem da obra">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={`rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
              value === option.value
                ? option.value === "ai"
                  ? "border-fuchsia-300/60 bg-fuchsia-500/10"
                  : "border-cyan-300/60 bg-cyan-300/10"
                : "border-white/10 hover:border-white/30"
            }`}
          >
            <span className="inline-flex items-center gap-2 font-bold">
              {option.icon}
              {option.title}
              {option.disabled && <Lock size={14} className="text-slate-500" />}
            </span>
            <span className="mt-1 block text-sm text-slate-400">{option.hint}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-500">
        {locked
          ? "Esta obra já está rotulada como História de IA. O selo só pode ser removido pela administração — se a marcação foi um engano, peça revisão."
          : "Marcar como IA é definitivo para o autor: depois de salvo, só a administração pode remover o selo. Na dúvida, salve como rascunho antes de decidir."}
      </p>
    </fieldset>
  );
}
