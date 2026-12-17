import { useEffect, useRef } from "react";

/**
 * Reveal de scroll sem biblioteca: elementos com .uh-reveal dentro do
 * contêiner aparecem (opacidade + subida) ao entrar na tela.
 *
 * Acessibilidade/progressivo: o estado escondido só existe depois que
 * este hook confirma suporte e ausência de prefers-reduced-motion
 * (atributo data-animar="true"). Sem JS, sem IntersectionObserver ou
 * com movimento reduzido, o conteúdo fica visível direto.
 * Atraso em cascata opcional via style={{ "--uh-reveal-atraso": "120ms" }}.
 */
export default function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const raiz = ref.current;
    if (!raiz) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const alvos = Array.from(raiz.querySelectorAll<HTMLElement>(".uh-reveal"));
    if (!alvos.length) return;

    raiz.dataset.animar = "true";
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add("uh-visivel");
            observador.unobserve(entrada.target);
          }
        }
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" },
    );
    alvos.forEach((alvo) => observador.observe(alvo));
    return () => {
      observador.disconnect();
      delete raiz.dataset.animar;
    };
  }, []);

  return ref;
}
