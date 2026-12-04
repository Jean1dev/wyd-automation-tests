// Quest 16 — Combinações do NPC Ehre (docs/quests/16-ehre.md).
// Receitas como estão no servidor (Jean1dev/w2pp-OpenWYD, main 0a54fd1a).
//
// - Legado: _MSG_CombineItemEhre.cpp (handler), GetFunc.cpp:187-246 (GetMatchCombineEhre). Opcode
//   _MSG_CombineItemEhre = 211 | FLAG_CLIENT2GAME = 0x2D3 (Basedef.h:2339).
// - Go: combineItemEhre (handler/combine_variants.go:240-350), combine.MatchEhre (combine/match.go:54-84).
// - Taxas g_pEhreRate = {0,100,100,40,10,10,100,100,100,100} (Basedef.cpp:84; Go content/rates.go:164-190).
//   Rolagem r = rand()%115, r ≥ 100 → r −= 15; sucesso com r ≤ taxa: as receitas 1, 2, 6, 7 e 8 (taxa
//   100) nunca falham.
// - Os itens são consumidos antes da rolagem. Um 747 (Coroa de Atilla) em qualquer posição bloqueia tudo.
// - Nem o legado nem o Go conferem a distância até o Ehre.

export const ITEM = {
  safira: 697,
  poeiraOri: 412,
  poeiraLac: 413,
  pedraMisteriosa: 4148,
  /** Runas Ansuz 5110 … 5133. */
  ansuz: 5110,
  uruz: 5111,
  refinacaoAbencoada: 3338,
  coroaAtilla: 747,
  /** Item qualquer para o +9 do Pacote Oriharucon (Lança_Curva). */
  lancaCurva: 847,
  /** Montarias 2360 (Porco) … 2389 (Pantera Negra). */
  porco: 2360,
  /** Trajes de montaria 4190 (Tigre Branco) … 4199 (Galinha Fofinha). */
  trajeTigre: 4190,
  trajeGalinha: 4199,
  restaurador: 4899,
  /** Pedras da alma: 2441 Diamante, 2442 Esmeralda, 2443 Coral, 2444 Garnet. */
  diamante: 2441,
  esmeralda: 2442,
  coral: 2443,
  garnet: 2444,
} as const;

/** EF_SANC (43) e EF_AMOUNT (61). */
export const EF_SANC = 43;
export const EF_AMOUNT = 61;

/** Custo das receitas 6 e 7 (_MSG_CombineItemEhre.cpp:62,125-129). */
export const MOUNT_COST = 1_000_000;

/** Valor gravado no stEffect[2] da montaria pela receita 6: 11 + (traje − 4190) (`.cpp:305-310`). */
export const mountCostume = (traje: number) => 11 + (traje - ITEM.trajeTigre);

/**
 * As 10 ordens que a troca de alma reconhece (_MSG_CombineItemEhre.cpp:321-349 e ehreSoul no Go).
 * Qualquer outra consome as pedras e, no legado, deixa a alma como estava.
 */
export const SOUL_ORDERS: { stones: [number, number, number]; soul: number }[] = [
  { stones: [2441, 2441, 2441], soul: 8 },
  { stones: [2442, 2442, 2442], soul: 11 },
  { stones: [2443, 2443, 2443], soul: 14 },
  { stones: [2444, 2444, 2444], soul: 7 },
  { stones: [2441, 2442, 2443], soul: 10 },
  { stones: [2441, 2443, 2444], soul: 17 },
  { stones: [2442, 2443, 2444], soul: 2 },
  { stones: [2442, 2441, 2443], soul: 3 },
  { stones: [2443, 2442, 2444], soul: 5 },
  { stones: [2444, 2441, 2443], soul: 4 },
];

export function soulOf(stones: readonly number[]): number | undefined {
  return SOUL_ORDERS.find((o) => o.stones.every((s, i) => s === stones[i]))?.soul;
}
