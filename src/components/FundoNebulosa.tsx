import { useEffect, useRef } from "react";

/**
 * Fundo animado do hero da welcome: nebulosa + estrelas em WebGL2,
 * shader escrito para o Universo de Histórias (nenhum código de terceiros).
 *
 * Cuidados:
 * - O gradiente CSS (.uh-hero-fundo) fica sempre atrás; se WebGL2 não
 *   existir, falhar ao compilar ou perder o contexto, ele continua visível.
 * - Pausa fora da tela (IntersectionObserver) e com a aba oculta.
 * - prefers-reduced-motion: desenha um único quadro estático, sem loop.
 * - Resolução reduzida (DPR limitado e fator 0,66, teto de pixels) para
 *   não pesar em celular; canvas sem eventos de ponteiro, não trava scroll.
 */

export const VERTICE_NEBULOSA = `#version 300 es
layout(location = 0) in vec2 aPosicao;
out vec2 vPos;
void main() {
  vPos = aPosicao;
  gl_Position = vec4(aPosicao, 0.0, 1.0);
}
`;

export const FRAGMENTO_NEBULOSA = `#version 300 es
precision highp float;

uniform float uTempo;
uniform vec2 uResolucao;
in vec2 vPos;
out vec4 corSaida;

// Paleta do Universo (DESIGN.md): fundo, violeta primário, ciano de acento.
const vec3 FUNDO = vec3(0.031, 0.043, 0.110);   // #080b1c
const vec3 VIOLETA = vec3(0.545, 0.361, 0.965); // #8b5cf6
const vec3 CIANO = vec3(0.133, 0.827, 0.933);   // #22d3ee
const vec3 INDIGO = vec3(0.120, 0.090, 0.320);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float ruido(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float valor = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    valor += amplitude * ruido(p);
    p = p * 2.03 + vec2(17.3, 9.1);
    amplitude *= 0.5;
  }
  return valor;
}

// Camada de estrelas: uma por célula, brilho pulsante dessincronizado.
float estrelas(vec2 uv, float escala, float tempo) {
  vec2 grade = uv * escala;
  vec2 celula = floor(grade);
  vec2 pos = fract(grade) - 0.5;
  float sorteio = hash(celula);
  if (sorteio < 0.82) return 0.0;
  vec2 centro = vec2(hash(celula + 7.7), hash(celula + 3.1)) - 0.5;
  float distancia = length(pos - centro * 0.7);
  float brilho = smoothstep(0.08, 0.0, distancia);
  float pulso = 0.65 + 0.35 * sin(tempo * (0.6 + sorteio) + sorteio * 40.0);
  return brilho * pulso * smoothstep(0.82, 1.0, sorteio);
}

void main() {
  vec2 uv = vPos * 0.5 + 0.5;
  float aspecto = uResolucao.x / max(uResolucao.y, 1.0);
  vec2 p = vec2(uv.x * aspecto, uv.y) * 2.4 + vec2(2.7, 1.1);
  float t = uTempo * 0.016;

  // Nebulosa com deformação de domínio: nuvens lentas violeta -> ciano.
  vec2 desvio = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t * 0.7));
  float nuvem = fbm(p + desvio * 1.6 + vec2(t * 0.6, 0.0));
  float densidade = smoothstep(0.24, 0.88, nuvem);

  vec3 cor = FUNDO;
  cor = mix(cor, INDIGO, densidade * 0.9);
  cor = mix(cor, VIOLETA, pow(densidade, 2.0) * 0.72);
  cor = mix(cor, CIANO, pow(max(nuvem - 0.48, 0.0), 2.0) * 1.4);

  // Dois planos de estrelas, o distante mais fraco e lento.
  cor += vec3(0.85, 0.92, 1.0) * estrelas(vec2(uv.x * aspecto, uv.y), 42.0, uTempo) * 0.55;
  cor += vec3(0.75, 0.95, 1.0) * estrelas(vec2(uv.x * aspecto, uv.y) + 13.7, 24.0, uTempo * 0.7) * 0.8;

  // Vinheta e escurecimento inferior para o texto manter contraste.
  float vinheta = smoothstep(1.25, 0.35, length(uv - vec2(0.5, 0.55)));
  cor *= mix(0.55, 1.0, vinheta);
  cor *= mix(0.72, 1.0, smoothstep(0.0, 0.45, uv.y));

  corSaida = vec4(cor, 1.0);
}
`;

function compilar(gl: WebGL2RenderingContext, tipo: number, fonte: string) {
  const shader = gl.createShader(tipo);
  if (!shader) return null;
  gl.shaderSource(shader, fonte);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function FundoNebulosa() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    }) as WebGL2RenderingContext | null;
    if (!gl) return; // fallback: gradiente CSS permanece

    const vertice = compilar(gl, gl.VERTEX_SHADER, VERTICE_NEBULOSA);
    const fragmento = compilar(gl, gl.FRAGMENT_SHADER, FRAGMENTO_NEBULOSA);
    const programa = gl.createProgram();
    if (!vertice || !fragmento || !programa) return;
    gl.attachShader(programa, vertice);
    gl.attachShader(programa, fragmento);
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return;
    gl.useProgram(programa);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const uTempo = gl.getUniformLocation(programa, "uTempo");
    const uResolucao = gl.getUniformLocation(programa, "uResolucao");

    let quadro = 0;
    let rodando = false;
    let visivel = true;
    let tempoAcumulado = 12; // começa num quadro já bonito, sem "acender"
    let ultimoInstante = 0;
    let contextoPerdido = false;

    const desenhar = () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uTempo, tempoAcumulado);
      gl.uniform2f(uResolucao, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.dataset.pronto = "true";
    };

    const passo = (instante: number) => {
      if (!rodando) return;
      if (ultimoInstante) {
        // Teto de delta: voltar de aba oculta não dá salto na animação.
        tempoAcumulado += Math.min((instante - ultimoInstante) / 1000, 0.05);
      }
      ultimoInstante = instante;
      desenhar();
      quadro = requestAnimationFrame(passo);
    };

    const atualizarLoop = () => {
      const deveRodar = visivel && !document.hidden && !movimentoReduzido && !contextoPerdido;
      if (deveRodar && !rodando) {
        rodando = true;
        ultimoInstante = 0;
        quadro = requestAnimationFrame(passo);
      } else if (!deveRodar && rodando) {
        rodando = false;
        cancelAnimationFrame(quadro);
      }
    };

    const redimensionar = () => {
      const escala = Math.min(window.devicePixelRatio || 1, 1.5) * 0.66;
      const largura = Math.min(Math.round(canvas.clientWidth * escala), 1600);
      const altura = Math.min(Math.round(canvas.clientHeight * escala), 1000);
      if (largura > 0 && altura > 0 && (canvas.width !== largura || canvas.height !== altura)) {
        canvas.width = largura;
        canvas.height = altura;
        if (!rodando) desenhar(); // quadro estático acompanha o tamanho
      }
    };

    const observadorTamanho = new ResizeObserver(redimensionar);
    observadorTamanho.observe(canvas);
    redimensionar();
    desenhar();

    const observadorVisibilidade = new IntersectionObserver(
      (entradas) => {
        visivel = entradas.some((entrada) => entrada.isIntersecting);
        atualizarLoop();
      },
      { threshold: 0.02 },
    );
    observadorVisibilidade.observe(canvas);

    const aoMudarAba = () => atualizarLoop();
    document.addEventListener("visibilitychange", aoMudarAba);

    const aoPerderContexto = (evento: Event) => {
      evento.preventDefault();
      contextoPerdido = true;
      canvas.dataset.pronto = "false"; // volta o gradiente CSS
      atualizarLoop();
    };
    canvas.addEventListener("webglcontextlost", aoPerderContexto);

    atualizarLoop();

    return () => {
      rodando = false;
      cancelAnimationFrame(quadro);
      observadorTamanho.disconnect();
      observadorVisibilidade.disconnect();
      document.removeEventListener("visibilitychange", aoMudarAba);
      canvas.removeEventListener("webglcontextlost", aoPerderContexto);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="uh-hero-canvas pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
