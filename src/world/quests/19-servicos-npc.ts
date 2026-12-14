// Quest 19 — Serviços de NPC: Mestre de Habilidade, Carbuncle, Curandeiro, Governo e Líder Aprendiz
// (docs/quests/19-servicos-npc.md). NPCs, textos e regras como estão no legado (oráculo) e no Go.
//
// - MESTREHAB (MOB.Merchant 31): _MSG_Quest.cpp:1746-1893; Go handler/mestrehab.go (StatSapphire 30, flags-legado #469).
// - CARBUNCLE_WIND (MOB.Merchant 120): _MSG_Quest.cpp:2365-2396. Os três Ajudante* do NPCGener têm o byte 17 = 120
//   (o template Carbuncle_Wind não é gerado), então no legado são eles o "Carbuncle". Go: o byte 120 cai no
//   newbieHelperBuff (newbiequest.go:53-81), que só atende Mortal abaixo do FREEEXP 35.
// - CURANDEIRO (MOB.Merchant 200): _MSG_Quest.cpp:2717-2748; Go sem rota até o w2pp-OpenWYD#471.
// - GODGOVERNMENT (MOB.Merchant 68): _MSG_Quest.cpp:2566-2597; Go sem rota até o w2pp-OpenWYD#471.
// - LIDER_APRENDIZ (Merchant 100 grade 5): _MSG_Quest.cpp:2625-2662; Go liderapprentice.go (#397).
// - Posições: NPCGener.txt [3419] Mestre_Haby (2148,2068), [3812] Ajudante (2130,2035), [6081] Curandeiro
//   (2126,2114), GodGovernment (1054,1717) em Noatum, [3141] Lider_Aprendiz (1705,1724).
import type { NpcSpec } from '../../bot/npc.ts';

export const NPC = {
  mestreHab: { name: 'Mestre_Haby', merchant: 31, pos: { x: 2148, y: 2068 }, stand: { x: 2147, y: 2070 } },
  carbuncle: { name: 'Ajudante', merchant: 120, pos: { x: 2130, y: 2035 }, stand: { x: 2130, y: 2037 } },
  curandeiro: { name: 'Curandeiro', merchant: 200, pos: { x: 2126, y: 2114 }, stand: { x: 2120, y: 2125 } },
  governo: { name: 'GodGovernment', merchant: 68, pos: { x: 1054, y: 1717 }, stand: { x: 1053, y: 1719 } },
  liderAprendiz: { name: 'Lider_Aprendiz', merchant: 100, pos: { x: 1705, y: 1724 }, stand: { x: 1707, y: 1726 } },
} satisfies Record<string, NpcSpec>;

export const ITEM = {
  safira: 697,
  /** Pacote de safiras: vale 10. */
  pacoteSafiras: 4131,
  retornoHabilidade: 3336,
  mantoDoAprendiz: 4006,
  /** Arma do teste MH-03 (Equip[6]). */
  arma: 3766,
} as const;

/** gameconfig.txt `statsapphire 30` (Server.cpp:623); o Go fixa 30 (mestrehab.go:17). */
export const STAT_SAPPHIRE = 30;
/** Pontos devolvidos por atributo em cada visita. */
export const RESET_POINTS = 100;

/** BaseSIDCHM (Str, Int, Dex, Con) por classe; o TK é o padrão dos casos. */
export const BASE_STATS: Record<number, [number, number, number, number]> = {
  0: [8, 4, 7, 6], 1: [5, 8, 5, 5], 2: [6, 6, 9, 5], 3: [8, 9, 13, 6],
};

export type Stats = [number, number, number, number];

/** ScoreBonus de Mortal (BASE_GetBonusScorePoint; Go level.ScoreBonus) até o nível 253. */
export function scoreBonus(cls: number, level: number, s: Stats): number {
  const b = BASE_STATS[cls];
  const used = s.reduce((n, v, i) => n + v - b[i], 0);
  return Math.max(0, level * 5 - used);
}

/** Uma visita paga ao Mestre: cada atributo perde min(acima da base, 100) (_MSG_Quest.cpp:1817-1872). */
export function mestreHabReset(cls: number, s: Stats): Stats {
  const b = BASE_STATS[cls];
  return s.map((v, i) => v - Math.min(Math.max(v - b[i], 0), RESET_POINTS)) as Stats;
}

/** Valor das safiras no inventário como o legado conta (697 = 1, 4131 = 10). */
export const sapphireValue = (items: { index: number }[]) =>
  items.reduce((n, it) => n + (it.index === ITEM.safira ? 1 : it.index === ITEM.pacoteSafiras ? 10 : 0), 0);

// ---------------------------------------------------------------- Carbuncle

/**
 * O que o CARBUNCLE_WIND aplica: SetAffect(conn, skill, 400, 100) para as skills 41/43/44/45 (o Ajudante
 * tem SkillBar ≠ 255). Time = (AffectTime/4 + 1) × 400 / 100 (Server.cpp:9230), AffectTime da
 * SkillData.csv (coluna 12) ÷ 4 no load (Basedef.cpp:6708). O affect perde 1 de Time a cada 8 s
 * (ProcessAffect a cada 16 meios-segundos, ProcessSecMinTimer.cpp:1651-1655).
 */
export const CARBUNCLE_AFFECTS = [
  { skill: 41, name: 'Teleporte', type: 2, value: 1, time: 64 },
  { skill: 43, name: 'Escudo_Mágico', type: 11, value: 15, time: 604 },
  { skill: 44, name: 'Arma_Mágica', type: 9, value: 90, time: 604 },
  { skill: 45, name: 'Toque_de_Athena', type: 15, value: 7, time: 604 },
] as const;
export const CARBUNCLE_LEVEL = 100;
/** Segundos por unidade de Time do affect no legado. */
export const AFFECT_TICK_S = 8;
/** Teto de Time dos affects no Go (AffectDuration.MaxTicks, w2pp-OpenWYD#229): CB-04 é informativo por ele. */
export const AFFECT_MAX_TICKS = 75;

export const CLASS_MASTER = { ARCH: 1, MORTAL: 2, CELESTIAL: 3 } as const;

/** Legado: só Mortal/Arch com CurrentScore.Level < 100 recebe o buff; o resto ouve _NN_Level_Limit2. */
export const carbuncleLegacyOk = (classMaster: number, level: number) =>
  (classMaster === CLASS_MASTER.MORTAL || classMaster === CLASS_MASTER.ARCH) && level < 100;

// ---------------------------------------------------------------- Governo

/** GODGOVERNMENT: com CurKill ≥ 100, PK +20 (teto 150) e CurKill −100, uma conversão por clique. */
export function governmentLegacy(curKill: number, pk: number): { curKill: number; pk: number; converted: boolean } {
  if (curKill < 100) return { curKill, pk, converted: false };
  return { curKill: curKill - 100, pk: Math.min(pk + 20, 150), converted: true };
}

// ---------------------------------------------------------------- Curandeiro

/** Limites de Armia (g_pGuildZone[0].CityLimit, Basedef.cpp:56). */
export const ARMIA_CITY = { x1: 2052, y1: 2052, x2: 2171, y2: 2163 } as const;
export const inArmiaCity = (x: number, y: number) => x >= ARMIA_CITY.x1 && x <= ARMIA_CITY.x2 && y >= ARMIA_CITY.y1 && y <= ARMIA_CITY.y2;

/** CURANDEIRO: fora de Armia _NN_OnlyVillage; a checagem bugada `(X<2116 && X<2136) || (Y<2123 && X<2100)` dá "Aproxime-se". */
export function curandeiroLegacy(x: number, y: number): 'village' | 'aproxime' | 'cura' {
  if (!inArmiaCity(x, y)) return 'village';
  if ((x < 2116 && x < 2136) || (y < 2123 && x < 2100)) return 'aproxime';
  return 'cura';
}

/** Onde o bot fica em cada caso do Curandeiro. */
export const CURANDEIRO_SPOT = {
  cura: { x: 2120, y: 2125 },
  aproxime: { x: 2115, y: 2125 },
  /** Campo de treino, ao norte do limite de Armia (Y < 2052). */
  fora: { x: 2100, y: 2046 },
} as const;

/** De Armia ao campo de treino pela borda norte (world/trainingField.ts ROUTE) e até o Ajudante. */
export const ROUTE_NORTH = [{ x: 2100, y: 2080 }, { x: 2100, y: 2058 }, { x: 2100, y: 2046 }, { x: 2128, y: 2040 }];

// ---------------------------------------------------------------- Líder Aprendiz

export const ARCH_LEVEL = { min: 99, max: 149 } as const;

// ---------------------------------------------------------------- textos (Language.txt, só a parte ASCII)

export const SAY = {
  levelLimit2: /permite o uso disto/, // _NN_Level_Limit2 (340)
  carbuncle: /Sente-se mais forte agora/, // _SN_CARBUNCLEMSG (534)
  goNewbieOnly: /Apenas mortais iniciantes/, // Go newbieHelperBuff (sem par no legado)
  onlyVillage: /Apenas na cidade/, // _NN_OnlyVillage (172)
  aproxime: /Aproxime-se/,
  curaOk: /HP e MP cheios com Sucesso/,
  moreKill: /Faltam pontos de PvP/, // _NN_MOREKILLPOINT (499)
  needArch: /Somente personagem Arch/, // _SN_NEEDCLASS (524)
  doneAlready: /completou esta Quest/, // _NN_Youve_Done_It_Already (71)
  playQuest: /concluiu a Quest Formatura Aprendiz/, // _DN_Play_Quest (383)
  wantStatInit: (n: number) => new RegExp(`redistribu.dos se trouxer ${n} safiras`), // _DN_Want_Stat_Init (203)
  needSapphire: (n: number) => new RegExp(`precisa de ${n} safiras`), // _DN_Need_D_Sapphire2 (189)
  statInit: /Pontos de atributos foram redistribu/, // _NN_Stat_Initialized (202)
  cantWithArmor: /pode equipar arma e armadura/, // _NN_Cant_with_armor (205)
} as const;

/** PR do servidor que traz as rotas do Governo e do Curandeiro. */
export const PR_ROTAS = 'w2pp-OpenWYD#471';
