// Coleção animada leve (2026-12-26): variantes "vivas" das artes premium.
// A arte é a mesma da versão estática; o movimento é CSS por cima
// (componente ArteAnimada) — custo zero de banda, desligado com
// prefers-reduced-motion. Preços = versão estática + 45–60 moedas.
export type EfeitoAnimado =
  | "nevoa" | "relampago" | "brasas" | "petalas" | "lanternas"
  | "neve" | "estrelas" | "chuva" | "brilho" | "moldura";

export type CosmeticoAnimado = {
  id: string;
  type: string;
  name: string;
  description: string;
  cost: number;
  gradient: string;
  artwork?: string;
  ideograma?: string;
  efeito: EfeitoAnimado;
};

export const COSMETICOS_ANIMADOS: CosmeticoAnimado[] = [
  { id: "banner:espadachim-lua-vivo", type: "Banner animado", name: "Espadachim sob a lua — vivo", description: "Névoa derivando sobre o telhado do pavilhão, diante da lua cheia.", cost: 170, gradient: "from-[#1d2b33] via-[#141a17] to-[#0d0f0b]", artwork: "/assets/banners/espadachim-lua.webp", efeito: "nevoa" },
  { id: "banner:dragao-tempestade-vivo", type: "Banner animado", name: "Dragão da tempestade — vivo", description: "Relâmpagos piscando ao redor do dragão e da pérola vermelha.", cost: 220, gradient: "from-[#1a2226] via-[#12140f] to-[#0d0f0b]", artwork: "/assets/banners/dragao-tempestade.webp", efeito: "relampago" },
  { id: "banner:fenix-bordos-vivo", type: "Banner animado", name: "Fênix dos bordos — viva", description: "Brasas subindo da floresta de bordos em chamas.", cost: 205, gradient: "from-[#3a1d16] via-[#241a12] to-[#12140f]", artwork: "/assets/banners/fenix-bordos.webp", efeito: "brasas" },
  { id: "banner:templo-cerejeiras-vivo", type: "Banner animado", name: "Templo das cerejeiras — vivo", description: "Pétalas de cerejeira caindo sobre o templo sereno.", cost: 155, gradient: "from-[#3a2c28] via-[#1e2019] to-[#12140f]", artwork: "/assets/banners/templo-cerejeiras.webp", efeito: "petalas" },
  { id: "banner:rio-lanternas-vivo", type: "Banner animado", name: "Rio das lanternas — vivo", description: "Lanternas flutuando e cintilando sobre o rio noturno.", cost: 145, gradient: "from-[#14201f] via-[#10140f] to-[#0d0f0b]", artwork: "/assets/banners/rio-das-lanternas.webp", efeito: "lanternas" },
  { id: "banner:lobo-lua-vivo", type: "Banner animado", name: "Lobo sob a lua — vivo", description: "Neve caindo sobre o lobo diante da lua cheia.", cost: 190, gradient: "from-[#1d2733] via-[#141a17] to-[#0d0f0b]", artwork: "/assets/banners/lobo-lua.webp", efeito: "neve" },
  { id: "banner:observatorio-via-lactea-vivo", type: "Banner animado", name: "Observatório da Via Láctea — vivo", description: "Estrelas cintilando sobre o telescópio apontado ao céu.", cost: 175, gradient: "from-[#1a2033] via-[#12141f] to-[#0d0f0b]", artwork: "/assets/banners/observatorio-via-lactea.webp", efeito: "estrelas" },
  { id: "banner:chuva-rua-antiga-vivo", type: "Banner animado", name: "Chuva na rua antiga — viva", description: "Chuva fina caindo entre as lanternas da rua de pedra.", cost: 160, gradient: "from-[#1c262e] via-[#141a17] to-[#0d0f0b]", artwork: "/assets/banners/chuva-rua-antiga.webp", efeito: "chuva" },
  { id: "seal:enso-vivo", type: "Selo animado", name: "Selo enso — vivo", description: "O círculo enso com brilho respirando ao lado do seu nome.", cost: 110, gradient: "from-[#2c2a20] via-[#1e2019] to-[#12140f]", artwork: "/assets/seals/selo-enso.webp", efeito: "brilho" },
  { id: "seal:vermelhao-vivo", type: "Selo animado", name: "Selo vermelhão — vivo", description: "O carimbo 史 em vermelhão com brilho pulsante discreto.", cost: 85, gradient: "from-[#3a1d16] via-[#241a12] to-[#171913]", ideograma: "史", efeito: "brilho" },
  { id: "frame:pinheiro-lua-vivo", type: "Moldura animada", name: "Pinheiro e lua — viva", description: "Fio de luz circulando os galhos de pinheiro ao redor do avatar.", cost: 130, gradient: "from-[#1d2b24] via-[#171913] to-[#0d0f0b]", artwork: "/assets/frames/moldura-pinheiro-lua.webp", efeito: "moldura" },
  { id: "frame:carvao-vivo", type: "Moldura animada", name: "Moldura de carvão — viva", description: "Anel de carvão com um fio de luz dando a volta no avatar.", cost: 95, gradient: "from-[#232a20] via-[#14160f] to-[#0d0f0b]", ideograma: "炭", efeito: "moldura" },
];

export const ANIMADOS_POR_ID: Record<string, CosmeticoAnimado> =
  Object.fromEntries(COSMETICOS_ANIMADOS.map((item) => [item.id, item]));
