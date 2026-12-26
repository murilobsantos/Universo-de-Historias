import { useEffect, useState } from "react";
import { Check, Copy, Heart, X } from "lucide-react";

// Apoio direto ao autor via Pix: o leitor copia a chave que o autor
// configurou no pavilhão e apoia pelo próprio banco. A plataforma não
// recebe, não repassa e não cobra taxa — só mostra a chave.
export default function SupportAuthor({
  authorName,
  pixKey,
  variant = "dark",
}: {
  authorName: string;
  pixKey?: string;
  variant?: "dark" | "paper";
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!pixKey) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pixKey);
    } catch {
      // Sem permissão de clipboard: seleciona o texto para copiar na mão.
      const field = document.getElementById("uh-pix-chave") as HTMLInputElement | null;
      field?.select();
      document.execCommand?.("copy");
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={
          variant === "paper"
            ? "inline-flex items-center gap-2 border border-[#12140f]/35 px-4 py-2.5 text-sm font-bold text-[#12140f] transition hover:border-[#e8422e] hover:text-[#b02e1e]"
            : "inline-flex items-center gap-2 border border-white/25 px-4 py-3 text-sm font-bold transition hover:border-[#e8422e]"
        }
      >
        <Heart size={16} className="text-[#e8422e]" />
        Apoiar o autor
      </button>
      {open && (
        <div
          className="uh-modal-veu fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-universo-sobreposicao/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Apoiar ${authorName} via Pix`}
          onClick={() => setOpen(false)}
        >
          <div
            className="uh-modal-folha uh-faixa-papel uh-pergaminho relative my-6 w-full max-w-md overflow-hidden p-7 sm:p-9"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="uh-ideograma -right-4 -top-10 text-[9rem]" aria-hidden="true">支</span>
            <div className="relative">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="uh-eyebrow flex items-center gap-3 text-[#575b45]">
                    <span className="inline-block h-px w-8 bg-[#e8422e]" aria-hidden="true" />
                    Apoio direto
                  </p>
                  <h2 className="mt-3 text-3xl font-black sm:text-4xl">
                    Apoiar <span className="uh-mito">{authorName}</span>
                  </h2>
                </div>
                <button onClick={() => setOpen(false)} aria-label="Fechar" className="p-1.5 text-[#575b45] transition hover:text-[#b02e1e]">
                  <X />
                </button>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#3a3c33]">
                Copie a chave Pix do autor e apoie pelo seu banco, no valor que
                quiser. <strong>O apoio vai 100% para o autor. O Universo não fica com nada</strong> —
                não processamos o pagamento nem cobramos taxa.
              </p>
              <label className="mt-6 block">
                <span className="uh-eyebrow text-[#575b45]">Chave Pix do autor</span>
                <input
                  id="uh-pix-chave"
                  className="uh-campo mt-1.5 font-mono text-sm"
                  value={pixKey}
                  readOnly
                  onFocus={(event) => event.currentTarget.select()}
                />
              </label>
              <button
                onClick={() => void copy()}
                className={`mt-5 inline-flex w-full items-center justify-center gap-2 px-6 py-3.5 font-bold text-[#f4efe1] transition ${copied ? "uh-copiado bg-[#e8422e]" : "bg-[#12140f] hover:bg-[#e8422e]"}`}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? "Chave copiada" : "Copiar chave Pix"}
              </button>
              <p className="mt-4 text-xs leading-5 text-[#6f6d64]">
                Confira o nome de quem recebe no seu banco antes de confirmar.
                O apoio é voluntário e não desbloqueia capítulos: a leitura
                continua gratuita para todo mundo.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
