// Quest 23 — Morte, Hold e PK (docs/quests/23-morte-hold-pk.md).
// Regras do legado (Source/Code/TMSrv) comparadas com o Go (tmserver/internal/handler, main f0f79bf7).
//
// - Perda de EXP na morte (MobKilled.cpp:3036-3078 "Lose EXP"): faixa = g_pNextLevel[L+1] − g_pNextLevel[L], dividida
//   por 20…100 conforme o nível (teto 150000), ×3 com PK 11..25, senão ×5. Morte para jogador: ÷6 (:3101-3105).
//   Fora de cidade/arena (:3229-3262): teto 30000; com nível ≥ 35 (ou fora de Mortal) a perda vai para extra.Hold e o
//   MOB.Exp não cai; abaixo do FREEEXP (35) o Mortal recebe _NN_Below_lv20_No_Exp_Loss.
//   Go: death_exp.go / pvpkilled.go descontam do Exp na hora (DEADPOINT sem Hold, divergência intencional do #469).
// - CP do matador fora de cidade (:3305-3330, "PK Drop - CP"): 3·pk/−25 entre −9 e 0, 0 se a vítima está Guilty,
//   ×3 depois do teto se a vítima OU o matador veste a capa 548/549. Reinos opostos (Clan 7 × 8, o "SameClan" do
//   legado, :3281-3300): 3·pk/−20 entre −9 e 0. Vítima com PK < 75 ganha +1 (_DD_PKPointPlus, :3465-3471).
//   O golpe de campo deixa ATACANTE e ALVO Guilty 8 (_MSG_Attack.cpp:1383-1390, tile do atacante): por isso os casos
//   de CP põem o matador dentro de Armia (x ≤ 2171) e a vítima um tile fora — o golpe não marca ninguém e a morte
//   (posição da vítima) cai no ramo de campo.
// - Arena/cidade (:3131-3228): _NN_In_Arena_No_Exp_Loss, sem perda de EXP; CurKill/TotKill do matador +1.
// - Equip[13] 753/1726 (:3485-3503): cada morte gasta 1 de EF_SANC; com 0 o item some.
// - Restart (_MSG_Restart.cpp): HP 2 e DoRecall (Server.cpp:8495-8526): CitySpawn da cidade do Merchant + rand%15;
//   Mortal com nível < 35 vai para (2112±2, 2042±2) em Armia.
// - Regeneração de PK: RegenMob a cada 450 chamadas (~1 h) dá +1 até 75 (Server.cpp:4870-4881).
// - EXP de kill: GetExpApply (GetFunc.cpp:1028-1068) e a distribuição solo (MobKilled.cpp:1272-1384).

/** g_pNextLevel (Basedef.cpp:625; Go level/nextlevel.go) só nos índices usados. */
export const NEXT_LEVEL: Record<number, number> = {
  34: 175_915, 35: 192_215, 36: 209_687, 37: 228_371,
  59: 1_068_035, 60: 1_131_635, 61: 1_198_670, 62: 1_269_230,
};

/** Divisor da faixa por nível armazenado (MobKilled.cpp:3046-3077). */
export function bandDivisor(level: number): number {
  const t: [number, number][] = [[250, 100], [200, 85], [150, 70], [100, 55], [90, 50], [80, 45], [70, 40], [60, 35], [50, 30], [40, 25], [30, 22]];
  return t.find(([l]) => level >= l)?.[1] ?? 20;
}

/** deltaexp antes do ramo (com o ×3/×5 do PK). */
export function deltaExp(level: number, pk: number): number {
  const alpha = NEXT_LEVEL[level + 1] - NEXT_LEVEL[level];
  if (!Number.isFinite(alpha)) throw new Error(`NEXT_LEVEL sem o nível ${level}`);
  const d = Math.min(150_000, Math.trunc(alpha / bandDivisor(level)));
  return pk > 10 && pk <= 25 ? d * 3 : d * 5;
}

/** Perda (Hold no legado) da morte fora de cidade: mob sem divisor, jogador ÷6; teto 30000; Mortal < 35 não perde. */
export function deathLoss(level: number, pk: number, byPlayer: boolean, mortal = true): number {
  if (mortal && level < 35) return 0;
  let d = deltaExp(level, pk);
  if (byPlayer) d = Math.trunc(d / 6);
  return Math.max(0, Math.min(30_000, d));
}

const clampLost = (v: number) => Math.max(-9, Math.min(0, v)) || 0;

/** CP do matador no campo (MobKilled.cpp:3316-3330). */
export function lostPkField(victimPk: number, o: { guilty?: boolean; cape?: boolean } = {}): number {
  if (o.guilty) return 0;
  const l = clampLost(Math.trunc((3 * victimPk) / -25));
  return o.cape ? l * 3 : l;
}

/** CP do matador entre reinos opostos (Clan 7 × 8) fora de guerra (MobKilled.cpp:3285-3300). */
export const lostPkKingdom = (victimPk: number, guilty = false) => (guilty ? 0 : clampLost(Math.trunc((3 * victimPk) / -20)));

/** Capas que triplicam a perda de CP (MobKilled.cpp:3322). */
export const PK_CAPES = [548, 549] as const;

/** Itens de HP que gastam carga na morte (MobKilled.cpp:3485). */
export const DEATH_CHARM = 753;

/** GetExpApply para Mortal/Arch (GetFunc.cpp:1028-1068): o multiplicador em % e a EXP aplicada. */
export function expMulti(attacker: number, target: number): number {
  const a = attacker + 1, t = target + 1;
  let m = Math.trunc((t * 100) / a);
  if (m < 80 && a >= 50) m = m * 2 - 100;
  else if (m > 200) m = 200;
  return Math.max(0, m);
}

export interface ExpFlags {
  doubleMode: boolean;
  newbieEvent: boolean;
  /** Nome do legado: true = Kefra derrotado; false corta pela metade. */
  kefraLive: boolean;
}

/** EXP solo de um Mortal (nível ≤ 200) por um kill no campo, com o multiplicador `multi` (MobKilled.cpp:1272-1384). */
export function soloExp(mobExp: number, level: number, multi: number, f: ExpFlags): number {
  const isExp = Math.trunc((mobExp * multi + 1) / 100);
  let exp = Math.trunc((450 * isExp) / (30 + level));
  if (exp <= 0 || exp > 10_000_000) return 0;
  exp = Math.min(Math.trunc((6 * exp) / 10), isExp);
  if (f.newbieEvent && level < 100) exp += Math.trunc(exp / 4);
  if (f.doubleMode) exp *= 2;
  if (!f.kefraLive) exp = Math.trunc(exp / 2);
  exp += (f.newbieEvent ? 1 : -1) * Math.trunc((exp * 15) / 100);
  return Math.max(0, exp);
}

/** Os quatro jeitos de o portal ligar dobro/evento (worldevent.go sobrescreve as flags do boot). */
export function flagCombos(kefraLive: boolean): ExpFlags[] {
  return [false, true].flatMap((doubleMode) => [false, true].map((newbieEvent) => ({ doubleMode, newbieEvent, kefraLive })));
}

/** Mobs usados (template npc/<nome> do Release/TMsrv/run: Exp i64 @32, Level i32 @92). */
export const MOB = {
  gremlin: { names: ['Gremlin', 'Gremlin_'], level: 4, exp: 322 },
  troll: { names: ['Troll', 'Troll_'], level: 40, exp: 4895 },
  meioOrc: { names: ['Meio_Orc', 'Meio_Orc_'], level: 32, exp: 3433 },
  chaosOrc: { names: ['ChaosOrc__', 'ChaosOrc'], level: 290, exp: 281_560 },
  orcArqueiro: { names: ['Orc_Arqueiro'], level: 25, exp: 0 },
} as const;

/** Pontos fixos. Armia termina em x 2171 (CityLimit, Basedef.cpp:56). */
export const SPOT = {
  /** Rua de Armia que sai para o leste (y 2100), caminho do campo dos Gremlins. */
  armiaStreet: [{ x: 2140, y: 2100 }, { x: 2168, y: 2100 }],
  /** Matador dentro de Armia e vítima um tile fora. */
  borderIn: { x: 2171, y: 2100 },
  borderOut: { x: 2172, y: 2100 },
  /** Gremlins (gen 27–58, 2184–2216 × 2073–2129). */
  gremlins: { x: 2192, y: 2100 },
  /** ChaosOrc__ (gen perto de 2220,2144). */
  chaosOrc: { x: 2216, y: 2140 },
  /** Erion: Troll (2486,1976) e Meio_Orc (2490,2006); o login com last_city 2 nasce em (2453..2467, 2000..2014). */
  troll: { x: 2482, y: 1980 },
  meioOrc: { x: 2486, y: 2006 },
  /** Orc_Arqueiro ao sul de Azran (2474–2534, 1780), fora dos limites da cidade (y ≤ 1767). */
  azranOrcs: { x: 2494, y: 1776 },
} as const;

/** Spawn de cidade (CitySpawn + rand%15, Basedef.cpp:56-60) e o ponto de novato do DoRecall. */
export const RECALL = {
  azran: { x1: 2494, y1: 1707, x2: 2508, y2: 1721 },
  erion: { x1: 2453, y1: 2000, x2: 2467, y2: 2014 },
  newbie: { x1: 2109, y1: 2039, x2: 2113, y2: 2043 },
} as const;

export const inBox = (b: { x1: number; y1: number; x2: number; y2: number }, x: number, y: number, slack = 0) =>
  x >= b.x1 - slack && x <= b.x2 + slack && y >= b.y1 - slack && y <= b.y2 + slack;

/** Language.txt (Release/TMsrv/run) e as variantes do Go. */
export const TEXT = {
  belowLv20: /Abaixo de n.vel 20 n.o h. perda de EXP/i, // _NN_Below_lv20_No_Exp_Loss (141)
  loseExp: /perdeu (\d+) pontos de experi/i, // _DN_lose_D_exp (142); Go: "Voce perdeu N pontos de experiencia"
  noExpLoss: /Na arena n.o h. perda de EXP/i, // _NN_In_Arena_No_Exp_Loss (143)
  /** _DD_PKPointMinus (208) "Seu ponto caos é %d (Menos_%d)" ou o Go "Pontos Caos atual: %d (-%d)". */
  pkMinus: /(?:Seu ponto caos . |Pontos Caos atual: )(-?\d+) \((?:Menos_|-)(-?\d+)\)/,
  /** _DD_PKPointPlus (207) "Seu ponto caos é %d (Mais_%d)" ou o Go "Pontos Caos atual: %d (+%d)". */
  pkPlus: /(?:Seu ponto caos . |Pontos Caos atual: )(-?\d+) \((?:Mais_|\+)(\d+)\)/,
  /** Resposta do /gm tick regen (w2pp-OpenWYD#470). */
  tickRegen: /tick regen/i,
} as const;

export const PK_NEUTRAL = 75;

/** Matador dos casos de PvP (TK forte, como na quest 15). */
export const ATTACKER = { level: 299, str: 1000, dex: 200, con: 400, int: 50, max_hp: 8000, hp: 8000 } as const;
