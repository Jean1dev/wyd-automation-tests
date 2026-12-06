// Quest 21 — Refinação com Poeira de Oriharucon / Lactolerium e os bloqueios (docs/quests/21-refinacao-ori-lac.md).
//
// - Legado: o caminho PO/PL de Exec_MSG_UseItem (Source/Code/TMSrv/_MSG_UseItem.cpp:153-976). Destino no
//   inventário só para os selados (:169-334); fora do equipamento, rosto e Equip[12..14] dão
//   _NN_Only_To_Equips (:338); EF_VOLATILE/EF_NOSANC (:358/:365); Celestial EF_MOBTYPE 3 (:385); pedras
//   de boss (:515); brincos +9.. no Equip[8] (:716); caminho comum (:802-974). Taxas: g_pSancRate
//   (Basedef.cpp:68) com SancRate.txt por cima, g_pCelestialRate (Basedef.cpp:103), BASE_GetSuccessRate
//   (Basedef.cpp:2243), BASE_SetItemSanc (Basedef.cpp:2282).
// - Go (main f0f79bf7): handler/refine.go refineItem (:125-200) só porta o caminho comum.

export const ITEM = {
  /** Poeira_de_Oriharucon (EF_VOLATILE 4). */
  ori: 412,
  /** Poeira_de_Lactolerium (EF_VOLATILE 5). */
  lac: 413,
  /** Espada_Curta: arma comum (nPos 192, EF_ITEMLEVEL 1, EF_CLASS 255). */
  espadaCurta: 862,
  /** Poção_de_Cura (EF_VOLATILE 1). */
  pocao: 400,
  /** Pedra_da_Imortalidade (nPos 1024 → Equip[10], EF_NOSANC 1). */
  pedraImortalidade: 1742,
  /** Pedra_do_Lorde_Orc (nPos 2048 → Equip[11], EF_NOSANC 1). */
  pedraLordeOrc: 1752,
  /** Machado_Vanaheim: arma Celestial (EF_MOBTYPE 3, nPos 192). */
  celestial: 1005,
  /** Armadura_Melpômene_Selado: selado (itemtype 5 do ramo do inventário). */
  selado: 1234,
  /** Brinco_de_Athena (nPos 256 → Equip[8]). */
  brinco: 591,
  /** Pedra_de_Spinner (EF_VOLATILE 9, Type 0 = sIndex - 575). */
  spinner: 575,
  /** Armadura_Dourada(N): nUnique 6 (UniqueType 1), Grade 1. */
  armaduraDourada: 1179,
} as const;

export const EQUIP = { rosto: 0, arma: 6, escudo: 7, brinco: 8, pedra10: 10, pedra11: 11 } as const;

/** EF_SANC (ItemEffect.h:100) e a faixa alternativa 116..125 lida por BASE_GetItemSanc. */
export const EF_SANC = 43;
export const EF_AMOUNT = 61;

/** Language.txt do legado (Release/TMsrv/run/Language.txt), enviado por SendClientMessage com HEADER.ID 0. */
export const TEXT = {
  onlyToEquips: 'Possível somente com armas e armaduras equipadas.', // _NN_Only_To_Equips (74)
  cantRefineMore: 'Este item não pode ser mais refinado.', // _NN_Cant_Refine_More (75)
  failToRefine: 'Refinação falhou.', // _NN_Fail_To_Refine (76)
  refineSuccess: 'Obteve sucesso na refinação.', // _NN_Refine_Success (176)
  onlyLevel1Armor: 'Disponível somente para Aço, Sombrio, Águia, Metal.', // _NN_Only_Level1_Armor (224)
} as const;

type Eff = [number, number][];

/**
 * cValue do EF_SANC (BASE_SetItemSanc, Basedef.cpp:2282-2310): até +9 é `nível + 10 × sucesso acumulado`;
 * de +10 a +15 é `230 + 4 × (nível - 10) + jóia`.
 */
export function sancValue(level: number, aux = 0): number {
  if (level >= 10) return 230 + (level - 10) * 4 + aux;
  return level + 10 * aux;
}

/** O slot que guarda o refino: primeiro a faixa 116..125, depois o EF_SANC (BASE_GetItemSanc). */
function sancSlot(eff: Eff): number {
  const alt = eff.findIndex(([e]) => e >= 116 && e <= 125);
  return alt >= 0 ? alt : eff.findIndex(([e]) => e === EF_SANC);
}

/** Nível verdadeiro 0..15 (o Go devolve isso; o legado usa os sentinelas REF_*). */
export function sancLevel(eff: Eff): number {
  const i = sancSlot(eff);
  if (i < 0) return 0;
  const v = eff[i][1];
  if (v >= 230 && v <= 253) return 10 + Math.floor((v - 230) / 4);
  return v % 10;
}

/** Sucesso acumulado (BASE_GetItemSancSuccess): cValue / 10, só abaixo de +10. */
export function sancPity(eff: Eff): number {
  const i = sancSlot(eff);
  if (i < 0) return 0;
  const v = eff[i][1];
  return v >= 230 ? 0 : Math.floor(v / 10);
}

/** Jóia de um item +10..+15 (BASE_GetItemGem), -1 abaixo de +10. */
export function sancGem(eff: Eff): number {
  const i = sancSlot(eff);
  if (i < 0) return -1;
  const v = eff[i][1];
  return v < 230 ? -1 : (v - 230) % 4;
}

/** Tamanho da pilha (EF_AMOUNT), 1 sem o efeito, 0 para slot vazio. */
export function amountOf(it: { index: number; eff: Eff } | undefined): number {
  if (!it || !it.index) return 0;
  const a = it.eff.find(([e]) => e === EF_AMOUNT);
  return a && a[1] > 0 ? a[1] : 1;
}

/**
 * Chance de `_rd <= rate` no sorteio dos ramos Celestial/selado (`rand() % 115`, e acima de 100 tira 15):
 * 0..85 pesam 1, 86..99 pesam 2 e 100 pesa 1, em 115.
 */
export function foldedChance(rate: number): number {
  let w = 0;
  for (let r = 0; r <= Math.min(rate, 100); r++) w += r >= 86 && r <= 99 ? 2 : 1;
  return w / 115;
}

/** Chance do caminho comum: `rand() % 100 <= rate` (e rate 0 sempre falha). */
export function plainChance(rate: number): number {
  return rate <= 0 ? 0 : Math.min(rate + 1, 100) / 100;
}

/** Contagem `k` em `n` tentativas está a até `z` desvios da média de uma binomial(n, p)? */
export function withinBinomial(k: number, n: number, p: number, z = 3): boolean {
  const mean = n * p;
  const sd = Math.sqrt(n * p * (1 - p));
  return k >= Math.floor(mean - z * sd) && k <= Math.ceil(mean + z * sd);
}

/** g_pCelestialRate (Basedef.cpp:103): chance por degrau dos itens Celestiais e selados. */
export const CELESTIAL_RATE = [100, 100, 100, 100, 100, 100, 100, 100, 70, 50, 40, 40, 40, 10, 5] as const;

/** Taxa do +10 → +11 com Ori/Lac (BASE_GetSuccessRate, Basedef.cpp:2252). */
export const REF10_RATE = 15;
/** Chance de o sucesso acumulado subir numa falha: `rand() % 4 <= 2` (_MSG_UseItem.cpp:943). */
export const PITY_CHANCE = 0.75;
