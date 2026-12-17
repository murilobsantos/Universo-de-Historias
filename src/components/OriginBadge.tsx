import { Bot } from "lucide-react";

export type StoryOrigin = "human" | "ai";

// Selo de origem: só aparece em obra de IA. Obra humana (ou antiga, sem
// o campo) não ganha selo — o padrão da casa é autoria humana, e o selo
// existe para separar, não para enfeitar todo card.
export default function OriginBadge({ origin, className = "" }: { origin?: string | null; className?: string }) {
  if (origin !== "ai") return null;
  return (
    <span
      title="Esta obra foi gerada com inteligência artificial e está rotulada para você saber a origem antes de ler."
      className={`inline-flex -rotate-1 items-center gap-1.5 rounded-[0.3rem] bg-[#b23a2e] px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-[#fbf6ea] shadow-[inset_0_0_0_1px_rgb(251_246_234/0.25)] ${className}`}
    >
      <Bot size={13} />
      História de IA
    </span>
  );
}
