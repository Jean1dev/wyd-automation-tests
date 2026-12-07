// Quest 25 — Pergaminho da Água M (docs/quests/25-pergaminho-agua-m.md).
//
// - Legado: _MSG_UseItem.cpp:1726-1813 (Vol 21..30). Origem: o quadrado 4×4 da entrada (TargetX/4 == 491 e
//   TargetY/4 == 443) ou dentro de qualquer sala da Água M; o Vol 29 não vale da entrada. Depois: só o líder
//   (_NN_Party_Leader_Only), sala vazia (GetUserInArea → _NN_Someone_is_on_quest), WaterClear1 = 30 (salas 0..7)
//   ou 15 (8/9), DoTeleport para WaterScrollPosition[1][Vol-21] (Server.cpp:342-379), _MSG_StartTime = WaterClear1*2
//   e duas GenerateMob(WATER_M_INITIAL + sala) (WATER_M_INITIAL 10, Basedef.h:361). A sala 9 (Evocação) sorteia
//   rand()%10: <4 gerador 18, <5 19, <6 20, senão 21. O timer (ProcessSecMinTimer.cpp:1574-1596) desconta 1 a cada
//   4 SecCounter e, no fim, manda quem está na sala para (1965,1769). Matar o último mob da sala (MobKilled.cpp:
//   1565-1604) corta o WaterClear1 para 15 (StartTime 30) e dá o pergaminho 778+sala ao líder.
//   _MSG_ReqTeleport.cpp:25-29: na entrada, o portal só responde _NN_Only_By_Water_Scroll.
// - Go (main f0f79bf7): handler/water.go (useWaterScroll :88-175, tickWater :177-214, waterMobKilled :232-262).

/** Pergaminho_da_Água(M)LV1..LV8 = 777..784 (Vol 21..28) e Evocação_Neses(M) = 785 (Vol 30), ItemList.csv. */
export const ITEM = {
  lv1: 777,
  lv2: 778,
  lv3: 779,
  lv8: 784,
  evocacao: 785,
} as const;

/** Item do pergaminho da sala `sala` (0..7). */
export const scrollOf = (sala: number) => ITEM.lv1 + sala;

/** WaterScrollPosition[1] (M), Server.cpp:355-366. As entradas 8 e 9 são a mesma sala central. */
export const ROOM: readonly { x: number; y: number }[] = [
  { x: 1250, y: 3682 }, { x: 1214, y: 3682 }, { x: 1178, y: 3682 }, { x: 1178, y: 3646 },
  { x: 1178, y: 3610 }, { x: 1214, y: 3610 }, { x: 1250, y: 3610 }, { x: 1250, y: 3646 },
  { x: 1214, y: 3646 }, { x: 1214, y: 3646 },
];

/** Meia largura da sala: ±8 nas salas 0..7, ±12 na central (8/9). */
export const roomHalf = (sala: number) => (sala >= 8 ? 12 : 8);

export function inRoom(sala: number, x: number, y: number): boolean {
  const p = ROOM[sala], r = roomHalf(sala);
  return x >= p.x - r && x <= p.x + r && y >= p.y - r && y <= p.y + r;
}

/** A entrada: o quadrado 4×4 com X/4 == 491 e Y/4 == 443 (1964..1967, 1772..1775). */
export function inEntrance(x: number, y: number): boolean {
  return Math.floor(x / 4) === 491 && Math.floor(y / 4) === 443;
}

/** Onde o bot fica para usar o pergaminho (o /agua do Go deixa em (1966,1770), fora do quadrado). */
export const ENTRANCE = { x: 1965, y: 1773 } as const;
/** Para onde o fim do timer manda quem está na sala. */
export const RETURN = { x: 1965, y: 1769 } as const;

/** _MSG_StartTime ao entrar (WaterClear1 * 2) e depois de limpar a sala. */
export const START_TIME = { room: 60, boss: 30 } as const;
export const START_TIME_CLEARED = { room: 30, boss: 10 } as const;

/** Release/TMsrv/run/Language.txt (o legado manda por SendClientMessage, MSG_MessagePanel 0x0101). */
export const TEXT = {
  cantUseHere: 'Não está disponível nesta área.', // _NN_Cant_Use_That_Here (96)
  onlyByWaterScroll: 'Requer o uso do Pergaminho da Água para entrar na Zona Elemental.', // _NN_Only_By_Water_Scroll (228)
  partyLeaderOnly: 'Uso restrito ao líder do grupo.', // _NN_Party_Leader_Only (229)
  // _NN_Someone_is_on_quest (295): o sprintf passa o nome e a contagem, mas o texto não tem %s/%d.
  someoneOnQuest: 'Outros jogadores já estão realizando esta quest.',
} as const;

/** Mobs dos geradores 10..21 (NPCGener.txt): o líder de cada um. */
export const ROOM_MOB = ['Elfo_Negro_', 'Troll_Ghoul_', 'Anf_Ninja_', 'Imp_', 'Grim_Lock__', 'Bruxa_Elfica_', 'Gargula_', 'Aqua_Golem_'] as const;

/** Nome comparável (sem "_", espaços nem caixa). */
export const normName = (s: string) => s.replace(/[_\s]/g, '').toLowerCase();

export type BossGen = 18 | 19 | 20 | 21;
/** Chance de cada gerador do chefe no legado: rand()%10 < 4 → 18, < 5 → 19, < 6 → 20, senão 21. */
export const BOSS_PROB: Record<BossGen, number> = { 18: 0.4, 19: 0.1, 20: 0.1, 21: 0.4 };

/**
 * Qual gerador nasceu, pelos mobs que apareceram na sala central:
 * 18 = Cav._Mortal_ + 2..5 Tauron___ (3..6 mobs), 19 = Cav._Mortal_ + 7 Tauron___ (8 mobs),
 * 20 = Gargula_Sabio_ + Gargula_, 21 = Hidra_Dourada_.
 */
export function classifyBoss(names: string[]): BossGen | undefined {
  const n = names.map(normName);
  const count = (k: string) => n.filter((x) => x === k).length;
  if (count('hidradourada') > 0) return 21;
  if (count('gargulasabio') > 0) return 20;
  if (count('cav.mortal') > 0) {
    const total = count('cav.mortal') + count('tauron');
    if (total >= 7) return 19;
    return 18;
  }
  return undefined;
}

function logChoose(n: number, k: number): number {
  let s = 0;
  for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i);
  return s;
}

/** P(X = k) com X ~ Binomial(n, p). */
export function binomPmf(n: number, k: number, p: number): number {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

/** P-valor bilateral (dobro da cauda menor, até 1) de ver `k` em `n` com chance `p`. */
export function binomTwoSided(n: number, k: number, p: number): number {
  let lo = 0, hi = 0;
  for (let i = 0; i <= n; i++) {
    const v = binomPmf(n, i, p);
    if (i <= k) lo += v;
    if (i >= k) hi += v;
  }
  return Math.min(1, 2 * Math.min(lo, hi));
}

/**
 * A distribuição observada é compatível com 40/10/10/40? Cada gerador com p-valor bilateral ≥ `alpha`
 * (padrão 1%) e nenhuma amostra sem classificação.
 */
export function bossDistributionOk(counts: Record<BossGen, number>, unknown = 0, alpha = 0.01): { ok: boolean; p: Record<BossGen, number> } {
  const n = (Object.values(counts) as number[]).reduce((a, b) => a + b, 0) + unknown;
  const p = {} as Record<BossGen, number>;
  let ok = unknown === 0 && n > 0;
  for (const g of [18, 19, 20, 21] as BossGen[]) {
    p[g] = binomTwoSided(n, counts[g], BOSS_PROB[g]);
    if (p[g] < alpha) ok = false;
  }
  return { ok, p };
}

/** Distância de Chebyshev (em tiles). */
export const tiles = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
