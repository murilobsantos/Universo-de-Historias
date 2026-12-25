import { useEffect, useState } from "react";

// Autosave local do editor: o texto em andamento fica no localStorage
// deste aparelho (debounce de ~1s), para fechar a aba / cair a conexão
// não apagar o capítulo. Não substitui "Salvar rascunho" no servidor —
// é rede de segurança, e a tela diz isso ("neste aparelho").

export type StoredDraft<T> = { data: T; savedAt: string };

export function loadLocalDraft<T>(key: string): StoredDraft<T> | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraft<T>;
    if (!parsed || typeof parsed !== "object" || !("data" in parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearLocalDraft(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* armazenamento indisponível: nada a limpar */
  }
}

export function formatSavedTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

// Grava `data` em `key` 1s depois da última mudança, só quando
// `enabled` e o conteúdo difere de `baseline` (o estado restaurado ou
// já salvo no servidor) — assim abrir o editor não regrava nada nem
// finge um salvamento novo. Retorna o horário do último salvamento
// local, para o indicador "Rascunho salvo às HH:MM" na tela.
export function useDraftAutosave<T>(
  key: string,
  data: T,
  enabled: boolean,
  baseline: T
): string | null {
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const serialized = JSON.stringify(data);
  const baselineSerialized = JSON.stringify(baseline);

  useEffect(() => {
    if (!enabled || serialized === baselineSerialized) return;
    const timer = window.setTimeout(() => {
      const stamp = new Date().toISOString();
      try {
        localStorage.setItem(key, JSON.stringify({ data: JSON.parse(serialized), savedAt: stamp }));
        setSavedAt(stamp);
      } catch {
        // Cota cheia / modo privado: o editor continua, só sem rede local.
        setSavedAt(null);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [key, serialized, baselineSerialized, enabled]);

  return savedAt;
}
