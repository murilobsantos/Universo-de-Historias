import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Número que conta até o valor ao entrar na tela (vitrine, painel do
 * autor). Uma vez só, ~900ms com desaceleração; com
 * prefers-reduced-motion ou sem IntersectionObserver, mostra o valor
 * direto. Valor que chega depois (dados assíncronos) conta ao chegar
 * se já estiver visível; depois de contar, mudanças são diretas.
 */
export default function Contador({ valor, className }: { valor: number; className?: string }) {
  const [exibido, setExibido] = useState(0);
  const elementoRef = useRef<HTMLSpanElement>(null);
  const contouRef = useRef(false);
  const quadroRef = useRef(0);

  const contar = useCallback((alvo: number) => {
    contouRef.current = true;
    if (alvo <= 0) { setExibido(alvo); return; }
    const inicio = performance.now();
    const duracao = 900;
    const passo = (agora: number) => {
      const progresso = Math.min(1, (agora - inicio) / duracao);
      const suave = 1 - Math.pow(1 - progresso, 3);
      setExibido(Math.round(alvo * suave));
      if (progresso < 1) quadroRef.current = requestAnimationFrame(passo);
    };
    quadroRef.current = requestAnimationFrame(passo);
  }, []);

  useEffect(() => {
    const elemento = elementoRef.current;
    if (!elemento) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      contouRef.current = true;
      return;
    }
    const observador = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((entrada) => entrada.isIntersecting)) return;
        observador.disconnect();
        contar(valorRef.current);
      },
      { threshold: 0.4 },
    );
    observador.observe(elemento);
    return () => {
      observador.disconnect();
      cancelAnimationFrame(quadroRef.current);
    };
  }, [contar]);

  const valorRef = useRef(valor);
  valorRef.current = valor;

  useEffect(() => {
    if (contouRef.current) { setExibido(valor); return; }
    // Dado chegou com o número já na tela (ex.: vitrine): conta agora.
    const elemento = elementoRef.current;
    if (valor > 0 && elemento) {
      const caixa = elemento.getBoundingClientRect();
      if (caixa.top < window.innerHeight && caixa.bottom > 0) contar(valor);
    }
  }, [valor, contar]);

  return (
    <span ref={elementoRef} className={className}>
      {(contouRef.current ? exibido : Math.min(exibido, valor)).toLocaleString("pt-BR")}
    </span>
  );
}
