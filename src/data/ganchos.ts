/*
 * Ganchos de desejo das histórias de exemplo (plano de crescimento
 * 2026-12-25, seção 3.1): o card e o hero vendem o desejo, não a
 * sinopse. Chaveado pelo id da história; história de autor real não
 * está aqui e cai no fallback (descrição + tags da própria obra).
 * Para trocar a história da semana, mude HISTORIA_DA_SEMANA_ID.
 */
export const HISTORIA_DA_SEMANA_ID = "6b2bf842c4819af184b90d81";

type Gancho = { gancho: string; tropes: string[] };

const GANCHOS: Record<string, Gancho> = {
  // O Discípulo que a Montanha Expulsou
  "6b2bf842c4819af184b90d81": {
    gancho: "Expulso da montanha sem explicação. Anos depois, é ele quem eles chamam quando o vale está caindo.",
    tropes: ["expulso da seita", "retorno", "cultivo"],
  },
  // Do Zero: O Punho que Não Desiste
  "6b2bf843c4819af184b90d88": {
    gancho: "Ele não tinha talento nenhum. Tinha um punho, um quintal e a teimosia de treinar quando todo mundo já tinha desistido dele.",
    tropes: ["sem talento", "treino", "superação"],
  },
  // A Última Espada do Vale
  "6b2bf844c4819af184b90d8f": {
    gancho: "Sobrou uma espada no vale. E uma promessa que ele não fez, mas herdou.",
    tropes: ["último do clã", "legado", "espadachim"],
  },
  // Campeão da Quebrada
  "6b2bf845c4819af184b90d96": {
    gancho: "Ninguém da quebrada vira campeão. Foi o que disseram pra ele a vida inteira.",
    tropes: ["quebrada", "luta", "reconhecimento"],
  },
};

export function ganchoDaHistoria(id: string | number | undefined): Gancho | undefined {
  return id === undefined ? undefined : GANCHOS[String(id)];
}
