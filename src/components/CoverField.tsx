import { BookOpen, ImageOff } from "lucide-react";
import { useEffect, useState } from "react";

type CoverFieldProps = {
  value: string;
  onChange: (value: string) => void;
  /** Texto exibido quando o campo está vazio (o padrão varia por tela). */
  emptyHint?: string;
};

/**
 * Capa por URL com prévia ao vivo.
 * Upload real de arquivo fica para depois (precisa de armazenamento no
 * backend); por enquanto o autor cola o link público de uma imagem e o
 * campo `image` da história guarda essa URL.
 */
export default function CoverField({ value, onChange, emptyHint }: CoverFieldProps) {
  const [broken, setBroken] = useState(false);
  const url = value.trim();

  // Nova URL, nova chance: limpa o erro da tentativa anterior.
  useEffect(() => setBroken(false), [url]);

  return (
    <div>
      <label className="block font-semibold" htmlFor="cover-url">
        Capa <span className="font-normal text-slate-500">(URL da imagem, opcional)</span>
      </label>
      <div className="mt-2 flex flex-wrap gap-4">
        <div className="min-w-0 flex-1 basis-64">
          <input
            id="cover-url"
            type="url"
            inputMode="url"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="input"
            placeholder="https://exemplo.com/minha-capa.jpg"
          />
          <p className="mt-2 text-sm text-slate-500">
            Cole o link público de uma imagem (retrato funciona melhor).{" "}
            {emptyHint ?? "Se deixar vazio, a história fica sem capa."}
          </p>
          {url && broken && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-rose-300">
              <ImageOff size={15} /> Não foi possível carregar essa imagem. Confira se o link é
              público e termina em .jpg, .png ou .webp.
            </p>
          )}
        </div>
        <div
          className="grid aspect-[3/4] w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-violet-700 to-cyan-700 text-center"
          aria-label="Prévia da capa"
        >
          {url && !broken ? (
            <img
              src={url}
              alt="Prévia da capa da história"
              className="h-full w-full object-cover"
              onError={() => setBroken(true)}
            />
          ) : (
            <div className="px-2 text-slate-200">
              <BookOpen className="mx-auto" size={26} />
              <p className="mt-1.5 text-xs font-bold">{broken ? "Imagem quebrada" : "Sem capa"}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
