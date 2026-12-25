// Classificação etária indicativa da obra, declarada pelo autor.
// Obra antiga sem o campo é "Livre" na exibição (mesma normalização
// do servidor em Story.getPreview / GET /stories/:id).
export type AgeRating = "Livre" | "12" | "14" | "16" | "18";

export const AGE_RATINGS: { value: AgeRating; label: string; hint: string }[] = [
  { value: "Livre", label: "Livre", hint: "Para todas as idades." },
  { value: "12", label: "12 anos", hint: "Violência leve, tensão ou temas moderados." },
  { value: "14", label: "14 anos", hint: "Violência, linguagem forte ou temas sensíveis." },
  { value: "16", label: "16 anos", hint: "Violência intensa, conteúdo sexual não explícito ou drogas." },
  { value: "18", label: "18 anos", hint: "Conteúdo adulto explícito. Só para maiores de idade." },
];

export function normalizeAgeRating(value?: string | null): AgeRating {
  return value === "12" || value === "14" || value === "16" || value === "18" ? value : "Livre";
}

// Cores da classificação indicativa brasileira, em tom contido para
// não brigar com o papel/tinta/vermelhão da casa.
const BADGE_CLASS: Record<AgeRating, string> = {
  Livre: "bg-[#2e7d4f] text-[#f4efe1]",
  "12": "bg-[#c9a227] text-[#12140f]",
  "14": "bg-[#c96a1e] text-[#f4efe1]",
  "16": "bg-[#b03a2e] text-[#f4efe1]",
  "18": "bg-[#12140f] text-[#f4efe1]",
};

export function AgeRatingBadge({ ageRating, className = "" }: { ageRating?: string | null; className?: string }) {
  const rating = normalizeAgeRating(ageRating);
  const label = rating === "Livre" ? "Classificação livre" : `Não recomendado para menores de ${rating} anos`;
  return (
    <span
      title={`${label} (classificação declarada pelo autor)`}
      aria-label={label}
      className={`inline-grid h-7 min-w-7 place-items-center rounded-[0.3rem] px-1 text-[11px] font-black shadow-[inset_0_0_0_1px_rgb(251_246_234/0.25)] ${BADGE_CLASS[rating]} ${className}`}
    >
      {rating === "Livre" ? "L" : rating}
    </span>
  );
}

// Campo de classificação (criação e edição), no mesmo padrão visual
// do OriginField.
export function AgeRatingField({
  value,
  onChange,
}: {
  value: AgeRating;
  onChange: (rating: AgeRating) => void;
}) {
  return (
    <fieldset>
      <legend className="font-semibold">Classificação etária</legend>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Classificação etária">
        {AGE_RATINGS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            title={option.hint}
            onClick={() => onChange(option.value)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition ${
              value === option.value
                ? "border-[#e8422e] bg-[#e8422e]/10 font-bold text-slate-100"
                : "border-white/10 text-slate-400 hover:border-white/30"
            }`}
          >
            <AgeRatingBadge ageRating={option.value} />
            {option.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-500">
        {AGE_RATINGS.find((option) => option.value === value)?.hint}{" "}
        A classificação é responsabilidade do autor: na dúvida, escolha a mais alta. Classificação
        errada pode ser denunciada e corrigida pela moderação.
      </p>
    </fieldset>
  );
}
