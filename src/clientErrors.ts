// Observabilidade mínima própria: reporta erro de render/janela e
// falha de API (5xx/rede) para POST /api/client-errors. Sem dados
// pessoais (só tipo, mensagem truncada, path sem query e status);
// teto por sessão e deduplicação para não virar spam de diagnóstico.
const MAX_PER_SESSION = 10;
let sent = 0;
const seen = new Set<string>();

export function reportClientError(
  kind: "render" | "window" | "promise" | "api",
  error: unknown,
  extra: { status?: number; stack?: string } = {},
) {
  try {
    if (sent >= MAX_PER_SESSION) return;
    const message = error instanceof Error ? error.message : String(error || "");
    const key = `${kind}:${message.slice(0, 120)}:${extra.status || ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    sent += 1;
    const payload = JSON.stringify({
      kind,
      message: message.slice(0, 500),
      stack: (extra.stack || (error instanceof Error ? error.stack : "") || "").slice(0, 2000),
      path: window.location.pathname,
      status: extra.status,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/client-errors", new Blob([payload], { type: "application/json" }));
    } else {
      void fetch("/api/client-errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => undefined);
    }
  } catch {
    // Diagnóstico nunca quebra a página.
  }
}

export function installClientErrorReporting() {
  window.addEventListener("error", (event) => {
    reportClientError("window", event.error || event.message);
  });
  window.addEventListener("unhandledrejection", (event) => {
    reportClientError("promise", event.reason);
  });
  // Falha de API: 5xx ou rede, só nas rotas próprias e fora do próprio
  // repórter/track (evita loop). O comportamento do fetch não muda.
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (...args: Parameters<typeof fetch>) => {
    const url = typeof args[0] === "string" ? args[0] : (args[0] as Request)?.url || "";
    const isOwnApi = url.includes("/api/")
      && !url.includes("/api/client-errors")
      && !url.includes("/api/track");
    try {
      const response = await originalFetch(...args);
      if (isOwnApi && response.status >= 500) {
        reportClientError("api", `API respondeu ${response.status}`, { status: response.status });
      }
      return response;
    } catch (error) {
      if (isOwnApi) reportClientError("api", error);
      throw error;
    }
  };
}
