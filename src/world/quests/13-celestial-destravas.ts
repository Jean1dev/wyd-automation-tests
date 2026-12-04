// Quest 13 — Destravas do Celestial: Lv40, Lv90, Arcana, Reset e os adds do Sub (docs/quests/13-celestial-destravas.md).
// Itens, receitas e faixas como estão no servidor (Jean1dev/w2pp-OpenWYD, main b392705).
//
// - Lv40 no Alquimista Odin: _MSG_CombineItemOdin.cpp:530-555 (receita 4, g_pOdinRate[4] = 40); Go
//   combineOdin (handler/combine_odin.go:92 pré-checagem Level 39 / CelLv40 0 / Celestial, :223 a rolagem)
//   e combine.MatchOdin (combine/odin.go:76). Nenhum dos dois confere a distância até o Odin.
// - Pedra da Fúria 3020 (sem EF_VOLATILE no ItemList): _MSG_UseItem.cpp:3470-3690 trata pelo sIndex
//   (Arcana/Reset para Celestial ≥ 199, Lv90 para Celestial ≥ 89). No Go a 3020 cai no vol == 0
//   (item.go:525, caminho de equipar).
// - Comandos: /destravar40, /destravar90, /arcana (handler/chat.go:359-370, destravarCelestialFor :474).
// - Adds do Sub-Celestial: SetCircletSubGod (Server.cpp:9794-9850), chamado do CheckGetLevel no level up.
//   No Go o comentário em combine_variants.go:291 diz que ele está adiado.
// - Curva de exp do Celestial: g_pNextLevel_2, no Go level/nextlevel.go nextLevel2 (w2pp-OpenWYD#442, b37eef5a).
// - Exp de kill do Celestial: GetExpApply conta o atacante como nível 399 (GetFunc.cpp:1049); mob abaixo de ~203 dá 0.
import { type Area, HUNT_GEAR, type Point } from './06-terra-mistica.ts';

export { HUNT_GEAR };

/**
 * Lugar de caça do Celestial: um bando de mobs de nível alto o bastante para dar exp (o GetExpApply conta o
 * Celestial como nível 399, então só mob acima de ~203 dá algo) e fraco o bastante para o CEL_SEED + HUNT_GEAR.
 */
export interface HuntSpot {
  name: string;
  /** Nomes dos mobs (template em Release/TMsrv/run/npc). */
  mobs: readonly string[];
  /** StartX/StartY dos grupos no NPCGener.txt. */
  spawns: Point[];
  area: Area;
  /** Onde descansar fora da área. */
  rest: Point;
  /** Viagem do Grifo de Armia antes da rota (sem ela, a rota sai de Armia a pé). */
  griff?: number;
  route: Point[];
}

/**
 * ChaosOrc__ a leste de Armia: NPCGener.txt bloco [80] ("no95"), 10 mobs em (2220,2144) raio 4, MinuteGenerate −1
 * (o Go povoa no boot e repõe pela fila de respawn). Template npc/ChaosOrc__: nível 290, HP 14520, dano 363, AC 121,
 * exp 281560. Para o Celestial, GetExpApply(281560, 399 contra 290) = 41 %, ~80 de exp por kill no nível 39 ou 119
 * (MobKilled.cpp:1272-1425, com o Kefra vivo ÷2 e −15 %).
 */
export const CHAOS_ORC: HuntSpot = {
  name: 'ChaosOrc__ a leste de Armia',
  mobs: ['ChaosOrc__'],
  spawns: [{ x: 2220, y: 2144 }],
  area: { x1: 2204, y1: 2128, x2: 2236, y2: 2160 },
  rest: { x: 2190, y: 2144 },
  route: [{ x: 2168, y: 2120 }, { x: 2190, y: 2144 }],
};

export const ITEM = {
  pergaminhoSelado: 4127,
  seloMagico: 5135,
  fehu: 5113,
  mannaz: 5129,
  thurisaz: 5112,
  ansuz: 5110,
  pedraFuria: 3020,
  /** Pedras Secretas: Água 5334, Terra 5335, Sol 5336, Vento 5337. */
  pedraSecreta: [5334, 5335, 5336, 5337],
  cytheraPrateada: 3500,
  cytheraMistica: 3502,
  cytheraArcana: 3507,
  poeiraFada: 4142,
} as const;

/** Receita 4 do Odin (Destrave Lv40), na ordem das posições 0..6. */
export const LV40_RECIPE = [
  ITEM.pergaminhoSelado, ITEM.pergaminhoSelado, ITEM.seloMagico, ITEM.fehu, ITEM.mannaz, ITEM.thurisaz, ITEM.ansuz,
] as const;

export const EQUIP_SLOT = { cythera: 1 } as const;

/** EF_AC / EF_HP (ItemEffect.h:5-6): os adds do Sub-Celestial no diadema (stEffect[1]/[2]). */
export const EF_AC = 3;
export const EF_HP = 4;

/** Adds do Sub-Celestial por nível armazenado (Server.cpp:9796-9850). */
export const SUB_ADDS: Record<number, { ac: number; hp: number }> = {
  120: { ac: 30, hp: 40 },
  150: { ac: 35, hp: 50 },
  180: { ac: 45, hp: 60 },
  199: { ac: 50, hp: 70 },
};

/**
 * Curva de exp do Celestial: g_pNextLevel_2 (Basedef.cpp:696), transcrita no Go em level/nextlevel.go (nextLevel2,
 * w2pp-OpenWYD#442). Índice = nível ARMAZENADO; quem está no nível L sobe quando a exp chega a CEL_CURVE[L + 1].
 * Só os índices 0..200 contam (MAX_CLEVEL 199); o resto existe porque o array do legado tem 401 posições.
 */
export const CEL_CURVE: readonly number[] = [
  0, 20_000_000, 40_000_000, 60_000_000, 80_000_000, 100_000_000, 120_000_000, 140_000_000, 160_000_000,
  180_000_000, 200_000_000, 220_000_000, 240_000_000, 260_000_000, 280_000_000, 300_000_000, 320_000_000, 340_000_000,
  360_000_000, 380_000_000, 400_000_000, 420_000_000, 440_000_000, 460_000_000, 480_000_000, 500_000_000, 520_000_000,
  540_000_000, 560_000_000, 580_000_000, 600_000_000, 620_000_000, 640_000_000, 660_000_000, 680_000_000, 700_000_000,
  720_000_000, 740_000_000, 760_000_000, 780_000_000, 800_000_000, 820_000_000, 840_000_000, 860_000_000, 880_000_000,
  900_000_000, 920_000_000, 940_000_000, 960_000_000, 980_000_000, 1_000_000_000, 1_020_000_000, 1_040_000_000, 1_060_000_000,
  1_080_000_000, 1_100_000_000, 1_120_000_000, 1_140_000_000, 1_160_000_000, 1_180_000_000, 1_200_000_000, 1_220_000_000, 1_240_000_000,
  1_260_000_000, 1_280_000_000, 1_300_000_000, 1_320_000_000, 1_340_000_000, 1_360_000_000, 1_380_000_000, 1_400_000_000, 1_420_000_000,
  1_440_000_000, 1_460_000_000, 1_480_000_000, 1_500_000_000, 1_520_000_000, 1_540_000_000, 1_560_000_000, 1_580_000_000, 1_600_000_000,
  1_620_000_000, 1_640_000_000, 1_660_000_000, 1_680_000_000, 1_700_000_000, 1_720_000_000, 1_740_000_000, 1_760_000_000, 1_780_000_000,
  1_800_000_000, 1_820_000_000, 1_840_000_000, 1_860_000_000, 1_880_000_000, 1_900_000_000, 1_920_000_000, 1_940_000_000, 1_960_000_000,
  1_980_000_000, 2_000_000_000, 2_020_000_000, 2_040_000_000, 2_060_000_000, 2_080_000_000, 2_100_000_000, 2_120_000_000, 2_140_000_000,
  2_160_000_000, 2_180_000_000, 2_200_000_000, 2_220_000_000, 2_240_000_000, 2_260_000_000, 2_280_000_000, 2_300_000_000, 2_320_000_000,
  2_340_000_000, 2_360_000_000, 2_380_000_000, 2_400_000_000, 2_420_000_000, 2_440_000_000, 2_460_000_000, 2_480_000_000, 2_500_000_000,
  2_520_000_000, 2_540_000_000, 2_560_000_000, 2_580_000_000, 2_600_000_000, 2_620_000_000, 2_640_000_000, 2_660_000_000, 2_680_000_000,
  2_700_000_000, 2_720_000_000, 2_740_000_000, 2_760_000_000, 2_780_000_000, 2_800_000_000, 2_820_000_000, 2_840_000_000, 2_860_000_000,
  2_880_000_000, 2_900_000_000, 2_920_000_000, 2_940_000_000, 2_960_000_000, 2_980_000_000, 3_000_000_000, 3_020_000_000, 3_040_000_000,
  3_060_000_000, 3_080_000_000, 3_100_000_000, 3_120_000_000, 3_140_000_000, 3_160_000_000, 3_180_000_000, 3_200_000_000, 3_220_000_000,
  3_240_000_000, 3_260_000_000, 3_280_000_000, 3_300_000_000, 3_320_000_000, 3_340_000_000, 3_360_000_000, 3_380_000_000, 3_400_000_000,
  3_420_000_000, 3_440_000_000, 3_460_000_000, 3_480_000_000, 3_500_000_000, 3_520_000_000, 3_540_000_000, 3_560_000_000, 3_580_000_000,
  3_600_000_000, 3_620_000_000, 3_640_000_000, 3_660_000_000, 3_680_000_000, 3_700_000_000, 3_720_000_000, 3_740_000_000, 3_760_000_000,
  3_780_000_000, 3_800_000_000, 3_820_000_000, 3_840_000_000, 3_860_000_000, 3_880_000_000, 3_900_000_000, 3_920_000_000, 3_940_000_000,
  3_960_000_000, 4_000_000_000, 4_020_000_000, 4_040_000_000, 4_060_000_000, 4_080_000_000, 4_100_000_000, 4_120_000_000, 4_140_000_000,
  4_160_000_000, 4_180_000_000, 4_200_000_000, 4_220_000_000, 4_240_000_000, 4_260_000_000, 4_280_000_000, 4_300_000_000, 4_320_000_000,
  4_340_000_000, 4_360_000_000, 4_380_000_000, 4_400_000_000, 4_420_000_000, 4_440_000_000, 4_460_000_000, 4_480_000_000, 4_500_000_000,
  4_520_000_000, 4_540_000_000, 4_560_000_000, 4_580_000_000, 4_600_000_000, 4_620_000_000, 4_640_000_000, 4_660_000_000, 4_680_000_000,
  4_700_000_000, 4_720_000_000, 4_740_000_000, 4_760_000_000, 4_780_000_000, 4_800_000_000, 4_820_000_000, 4_840_000_000, 4_860_000_000,
  4_880_000_000, 4_900_000_000, 4_920_000_000, 4_940_000_000, 4_960_000_000, 4_980_000_000, 5_000_000_000, 5_020_000_000, 5_040_000_000,
  5_060_000_000, 5_080_000_000, 5_100_000_000, 5_120_000_000, 5_140_000_000, 5_160_000_000, 5_180_000_000, 5_200_000_000, 5_220_000_000,
  5_240_000_000, 5_260_000_000, 5_280_000_000, 5_300_000_000, 5_320_000_000, 5_340_000_000, 5_360_000_000, 5_380_000_000, 5_400_000_000,
  5_420_000_000, 5_440_000_000, 5_460_000_000, 5_480_000_000, 5_500_000_000, 5_520_000_000, 5_540_000_000, 5_560_000_000, 5_580_000_000,
  5_600_000_000, 5_620_000_000, 5_640_000_000, 5_660_000_000, 5_680_000_000, 5_700_000_000, 5_720_000_000, 5_740_000_000, 5_760_000_000,
  5_780_000_000, 5_800_000_000, 5_820_000_000, 5_840_000_000, 5_860_000_000, 5_880_000_000, 5_900_000_000, 5_920_000_000, 5_940_000_000,
  5_960_000_000, 5_980_000_000, 6_000_000_000, 6_020_000_000, 6_040_000_000, 6_060_000_000, 6_080_000_000, 6_100_000_000, 6_120_000_000,
  6_140_000_000, 6_160_000_000, 6_180_000_000, 6_200_000_000, 6_220_000_000, 6_240_000_000, 6_260_000_000, 6_280_000_000, 6_300_000_000,
  6_320_000_000, 6_340_000_000, 6_360_000_000, 6_380_000_000, 6_400_000_000, 6_420_000_000, 6_440_000_000, 6_460_000_000, 6_480_000_000,
  6_500_000_000, 6_520_000_000, 6_540_000_000, 6_560_000_000, 6_580_000_000, 6_600_000_000, 6_620_000_000, 6_640_000_000, 6_660_000_000,
  6_680_000_000, 6_700_000_000, 6_720_000_000, 6_740_000_000, 6_760_000_000, 6_780_000_000, 6_800_000_000, 6_820_000_000, 6_840_000_000,
  6_860_000_000, 6_880_000_000, 6_900_000_000, 6_920_000_000, 6_940_000_000, 6_960_000_000, 6_980_000_000, 7_000_000_000, 7_020_000_000,
  7_040_000_000, 7_060_000_000, 7_080_000_000, 7_100_000_000, 7_120_000_000, 7_140_000_000, 7_160_000_000, 7_180_000_000, 7_200_000_000,
  7_220_000_000, 7_240_000_000, 7_260_000_000, 7_280_000_000, 7_300_000_000, 7_320_000_000, 7_340_000_000, 7_360_000_000, 7_380_000_000,
  7_400_000_000, 7_420_000_000, 7_440_000_000, 7_460_000_000, 7_480_000_000, 7_500_000_000, 7_520_000_000, 7_540_000_000, 7_560_000_000,
  7_580_000_000, 7_600_000_000, 7_620_000_000, 7_640_000_000, 7_660_000_000, 7_680_000_000, 7_700_000_000, 7_720_000_000, 7_740_000_000,
  7_760_000_000, 7_780_000_000, 7_800_000_000, 7_820_000_000, 7_840_000_000, 7_860_000_000, 7_880_000_000, 7_900_000_000, 7_920_000_000,
  7_940_000_000, 7_960_000_000, 7_980_000_000, 8_000_000_000, 8_200_000_000,
];

/** Nível ARMAZENADO máximo do Celestial (MAX_CLEVEL). */
export const MAX_CLEVEL = 199;

/** Exp mínima do nível ARMAZENADO `level` na curva do Celestial. */
export function celExp(level: number): number {
  return CEL_CURVE[level];
}

/** Nível ARMAZENADO que a exp dá na curva do Celestial (como o CheckGetLevel recalcula), até o MAX_CLEVEL. */
export function celLevel(exp: number): number {
  let l = 0;
  while (l < MAX_CLEVEL && exp >= CEL_CURVE[l + 1]) l++;
  return l;
}

/** Exp que a Pedra da Fúria tira no Reset (_MSG_UseItem.cpp:3586). */
export const RESET_EXP = 20_000_000;

/** Fama que a Pedra da Fúria cobra (Lv90, Arcana, Reset). */
export const FURY_FAME = 500;

/** Atributos e HP de um Celestial que caça dragões (o Go não recalcula HP pelo nível). */
export const CEL_SEED = { str: 900, dex: 250, con: 600, int: 10, max_hp: 25000, hp: 25000, max_mp: 3000, mp: 3000 } as const;
