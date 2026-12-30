// Progresso de leitura no aparelho (vale para visitante sem conta):
// última história/capítulo lidos, para "Continuar lendo" na Home e
// para indicar capítulos novos desde a última leitura.
export type LocalRead = {
  storyId: string;
  title: string;
  image?: string;
  chapterId: number;
  chapterTitle: string;
  chapterNumber: number;
  chapterCount: number;
  updatedAt: string;
};

const KEY = "uh-progresso-leitura";
const VISITOR_KEY = "uh-visitante";

export function loadLocalReads(): LocalRead[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => item?.storyId) : [];
  } catch {
    return [];
  }
}

export function recordLocalRead(read: Omit<LocalRead, "updatedAt">) {
  try {
    const rest = loadLocalReads().filter((item) => item.storyId !== read.storyId);
    const next = [{ ...read, updatedAt: new Date().toISOString() }, ...rest].slice(0, 6);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch { /* sem persistência: leitura segue normal */ }
}

// Id anônimo estável do navegador, para reação/enquete de 1 toque sem
// conta. Não identifica a pessoa; só evita voto duplicado no aparelho.
export function visitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY) || "";
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) {
      id = (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`)
        .replace(/[^A-Za-z0-9_-]/g, "");
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return "visitante-sem-persistencia";
  }
}
