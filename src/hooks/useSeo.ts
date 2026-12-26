import { useEffect } from "react";

// SEO no cliente (a SPA não tem SSR): canonical, description, OG e
// JSON-LD por página. Bots de compartilhamento recebem a prévia do
// servidor (api/og-*); buscadores executam JS e leem isto aqui.
// Limpa tudo ao sair da página para não vazar metadado entre rotas.
type SeoOptions = {
  title?: string;
  description?: string;
  canonicalPath?: string;
  type?: string;
  image?: string;
  jsonLd?: Record<string, unknown> | null;
};

const SITE = "https://universohistorias.vercel.app";

function setMeta(selector: string, attr: string, value: string, created: Element[]) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    const [key, val] = selector.replace(/[\[\]"]/g, "").split("=");
    el.setAttribute(key, val);
    document.head.appendChild(el);
    created.push(el);
  }
  el.setAttribute(attr, value);
}

export function useSeo({ title, description, canonicalPath, type, image, jsonLd }: SeoOptions) {
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : "";
  useEffect(() => {
    if (!title && !canonicalPath) return;
    const created: Element[] = [];
    const previousTitle = document.title;
    if (title) document.title = title;
    const url = canonicalPath ? `${SITE}${canonicalPath}` : window.location.href;
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
      created.push(canonical);
    }
    const previousCanonical = canonical.href;
    canonical.href = url;
    if (description) {
      setMeta('meta[name="description"]', "content", description.slice(0, 200), created);
      setMeta('meta[property="og:description"]', "content", description.slice(0, 200), created);
    }
    if (title) setMeta('meta[property="og:title"]', "content", title, created);
    setMeta('meta[property="og:url"]', "content", url, created);
    if (type) setMeta('meta[property="og:type"]', "content", type, created);
    if (image) {
      const absolute = image.startsWith("http") ? image : `${SITE}${image}`;
      setMeta('meta[property="og:image"]', "content", absolute, created);
    }
    let script: HTMLScriptElement | null = null;
    if (jsonLdText) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.dataset.uhSeo = "true";
      script.textContent = jsonLdText;
      document.head.appendChild(script);
    }
    return () => {
      document.title = previousTitle;
      if (canonical && !created.includes(canonical)) canonical.href = previousCanonical;
      created.forEach((el) => el.remove());
      script?.remove();
    };
  }, [title, description, canonicalPath, type, image, jsonLdText]);
}
