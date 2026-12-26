declare global {
  interface Window {
    dataLayer: any[];
  }
}

export const initGA = () => {
    if (typeof window === "undefined") return;

    // Carrega o script do GA
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=G-PL0XL85PHG";
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    // O gtag.js espera o objeto `arguments`, nao um array comum:
    // push(args) faz o Google ignorar os eventos silenciosamente.
    function gtag(..._args: unknown[]) {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    }
    gtag("js", new Date());
    gtag("config", "G-PL0XL85PHG");
  };
  