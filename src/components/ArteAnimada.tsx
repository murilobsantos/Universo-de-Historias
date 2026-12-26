import React, { useEffect, useRef, useState } from "react";
import type { EfeitoAnimado } from "../cosmeticosAnimados";

// Camada de movimento leve sobre uma arte estática (banner, selo ou
// moldura). Só CSS transform/opacity; pausa fora da tela via
// IntersectionObserver e desliga com prefers-reduced-motion (index.css).
// Posições determinísticas pra não "pular" a cada render.
const PARTICULAS = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 61 + 7) % 100}%`,
  top: `${(i * 37 + 11) % 90}%`,
  delay: `${-((i * 1.37) % 9).toFixed(2)}s`,
  duration: `${(6 + ((i * 53) % 50) / 10).toFixed(2)}s`,
  size: 3 + ((i * 29) % 4),
  deriva: `${((i * 41) % 41) - 20}px`,
}));

export default function ArteAnimada({ efeito }: { efeito: EfeitoAnimado }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [visivel, setVisivel] = useState(true);

  useEffect(() => {
    const elemento = ref.current;
    if (!elemento || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver(
      (entradas) => setVisivel(entradas.some((entrada) => entrada.isIntersecting)),
      { threshold: 0.05 },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  if (efeito === "moldura") {
    return (
      <span ref={ref} aria-hidden="true" className={`uh-animado uh-anim-moldura ${visivel ? "" : "uh-anim-pausado"}`}>
        <span className="uh-moldura-anel" />
      </span>
    );
  }

  const comParticulas = efeito !== "nevoa" && efeito !== "relampago" && efeito !== "brilho";
  return (
    <span ref={ref} aria-hidden="true" className={`uh-animado uh-anim-${efeito} ${visivel ? "" : "uh-anim-pausado"}`}>
      {comParticulas && PARTICULAS.map((p, i) => (
        <span
          key={i}
          className="uh-particula"
          style={{
            left: p.left,
            top: efeito === "estrelas" ? p.top : undefined,
            width: efeito === "chuva" ? 1 : p.size,
            height: efeito === "chuva" ? 14 : efeito === "petalas" ? p.size + 2 : p.size,
            animationDelay: p.delay,
            animationDuration: efeito === "chuva" ? "1.15s" : p.duration,
            ["--uh-deriva" as string]: p.deriva,
          } as React.CSSProperties}
        />
      ))}
    </span>
  );
}
