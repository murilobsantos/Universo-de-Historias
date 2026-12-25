// Medição própria e anônima do funil de leitura.
//
// Privacidade: o visitorId é um número aleatório gerado neste navegador e
// guardado em localStorage — não vem de IP, fingerprint, conta ou e-mail,
// e não identifica a pessoa. Serve só para contar, de forma agregada,
// visitantes únicos, retorno em outro dia e quantos chegam a abrir
// história/capítulo/cadastro. Limpar os dados do navegador apaga o
// identificador e a pessoa volta a contar como visitante novo.
// A origem (UTM da chegada + site de referência) é guardada junto para
// saber qual divulgação trouxe leitores. Ver /privacidade.

const VISITOR_KEY = "uh_visitor_id";
const UTM_KEY = "uh_utm_origem";

type Utm = { utmSource: string; utmMedium: string; utmCampaign: string };
const EMPTY_UTM: Utm = { utmSource: "", utmMedium: "", utmCampaign: "" };

function newVisitorId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID().replace(/-/g, "");
    }
  } catch {
    // cai para o gerador abaixo
  }
  let id = "";
  for (let i = 0; i < 32; i += 1) {
    id += Math.floor(Math.random() * 16).toString(16);
  }
  return id;
}

export function getVisitorId(): string {
  try {
    const stored = localStorage.getItem(VISITOR_KEY);
    if (stored && /^[A-Za-z0-9_-]{8,64}$/.test(stored)) return stored;
    const created = newVisitorId();
    localStorage.setItem(VISITOR_KEY, created);
    return created;
  } catch {
    // Sem localStorage (modo privado restrito etc.): mede sem identificador
    // persistente em vez de quebrar a navegação.
    return "";
  }
}

// Captura UTM na chegada: se a URL atual traz utm_source, ela vira a origem
// guardada (última campanha que trouxe a pessoa); sem UTM na URL, reaproveita
// a origem guardada para os eventos seguintes continuarem atribuídos.
export function captureUtm(): Utm {
  try {
    const params = new URLSearchParams(window.location.search);
    const source = (params.get("utm_source") || "").trim();
    if (source) {
      const utm: Utm = {
        utmSource: source,
        utmMedium: (params.get("utm_medium") || "").trim(),
        utmCampaign: (params.get("utm_campaign") || "").trim(),
      };
      localStorage.setItem(UTM_KEY, JSON.stringify(utm));
      return utm;
    }
    const stored = localStorage.getItem(UTM_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        utmSource: typeof parsed?.utmSource === "string" ? parsed.utmSource : "",
        utmMedium: typeof parsed?.utmMedium === "string" ? parsed.utmMedium : "",
        utmCampaign: typeof parsed?.utmCampaign === "string" ? parsed.utmCampaign : "",
      };
    }
  } catch {
    // silencioso por design
  }
  return EMPTY_UTM;
}

function send(payload: Record<string, string>): void {
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    } else {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Analytics nunca pode quebrar a experiência.
  }
}

// Pageview de rota. História aberta e capítulo iniciado são derivados do
// caminho no servidor (/story/:id, /story/:id/chapter/:chapterId).
// Telas de administração ficam fora: quem opera o site não é audiência.
export function trackPageview(path: string): void {
  if (path.startsWith("/admin")) return;
  send({
    path,
    event: "pageview",
    visitorId: getVisitorId(),
    referrer: document.referrer || "",
    ...captureUtm(),
  });
}

// Cadastro concluído neste navegador (sem dizer qual conta foi criada).
export function trackSignupCompleted(): void {
  send({
    path: window.location.pathname || "/login",
    event: "signup_completed",
    visitorId: getVisitorId(),
    referrer: document.referrer || "",
    ...captureUtm(),
  });
}
