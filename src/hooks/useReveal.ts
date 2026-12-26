import { useCallback, useEffect, useState } from "react";

/**
 * Reveal de scroll sem biblioteca: elementos com .uh-reveal ou
 * .uh-cascata dentro do contêiner aparecem (opacidade + subida) ao
 * entrar na tela. Atraso em cascata opcional via
 * style={{ "--uh-reveal-atraso": "120ms" }}.
 *
 * Acessibilidade/progressivo: o estado escondido só existe depois que
 * este hook confirma suporte e ausência de prefers-reduced-motion
 * (atributo data-animar="true"). Sem JS, sem IntersectionObserver ou
 * com movimento reduzido, o conteúdo fica visível direto.
 *
 * O contêiner pode montar depois (página que espera dados) e os
 * alvos podem chegar depois dele (listas assíncronas): o ref é
 * callback e um MutationObserver passa a observar alvos novos.
 */
export default function useReveal<T extends HTMLElement>() {
  const [raiz, setRaiz] = useState<T | null>(null);
  const ref = useCallback((elemento: T | null) => setRaiz(elemento), []);

  useEffect(() => {
    if (!raiz) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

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
      // Threshold baixo: seção mais alta que a tela também revela,
      // assim que o topo dela entra.
      { threshold: 0.05, rootMargin: "0px 0px -8% 0px" },
    );

    const observarNovos = () => {
      raiz
        .querySelectorAll<HTMLElement>(".uh-reveal, .uh-cascata")
        .forEach((alvo) => {
          if (alvo.dataset.uhObservado || alvo.classList.contains("uh-visivel")) return;
          alvo.dataset.uhObservado = "true";
          observador.observe(alvo);
        });
    };
    observarNovos();

    const mutacoes = new MutationObserver(observarNovos);
    mutacoes.observe(raiz, { childList: true, subtree: true });

    return () => {
      mutacoes.disconnect();
      observador.disconnect();
      delete raiz.dataset.animar;
    };
  }, [raiz]);

  return ref;
}
