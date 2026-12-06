// Quest 18 — Vida da montaria (docs/quests/18-vida-montaria.md).
//
// Legado (oráculo): STRUCT_ITEM da montaria (Basedef.cpp:1599-1612): stEffect[0].sValue = HP (16 bits nos
// dois bytes do efeito 0), stEffect[1].cEffect = nível, stEffect[1].cValue = vitalidade, stEffect[2].cEffect =
// ração, stEffect[2].cValue = contador de abates da cria. Ovos 2300-2329, crias 2330-2359, adultas 2360-2389.
// - Choco: _MSG_UseItem.cpp:842-917 (PO/PL no ovo; INCUDELAY 84 no efeito 2).
// - Abates da cria: MobKilled.cpp:263-315 (limiar nível+25/35/45/55/65/75, demais +100; guarda nível < mob e < 100).
// - Ração Vol 15: _MSG_UseItem.cpp:1477-1561. Âmago Vol 16: :1563-1685. Catalisador/Restaurador: :5014-5180.
// - Bônus: Basedef.cpp:1614-1633 (dano/magia/evasão/resist. só idx >= 2362 com HP > 0), :4678-4696 (velocidade 6).
// - Absorção: Server.cpp:10030-10039 e :10114-10115 (ataque de mob), _MSG_Attack.cpp:1629 (de jogador, metade).
// - Mestre de Montaria: _MSG_Quest.cpp:170-235. Perzen: _MSG_Quest.cpp:2398-2425.

export const ITEM = {
  po: 412,
  ovoPorco: 2300,
  ovoJavali: 2301,
  ovoLobo: 2302,
  criaPorco: 2330,
  criaJavali: 2331,
  criaLobo: 2332,
  criaDragaoMenor: 2333,
  porco: 2360,
  lobo: 2362,
  dragaoMenor: 2363,
  svadilfari: 2387,
  sleipnir: 2388,
  amagoPorco: 2390,
  amagoLobo: 2392,
  amagoAndaluzN: 2400,
  amagoSvadilfari: 2417,
  racaoJavali: 2421,
  racaoLobo: 2422,
  racaoUnicornio: 2429,
  racaoSleipnir: 2432,
  catalisadorAcuban: 3345,
  restauradorAcuban: 3352,
  esferaN: 4128,
  esferaM: 4129,
  esferaA: 4130,
  thoroughbred: 3987,
  gullfaxi: 3989,
} as const;

/** Preço (ItemList.csv) cobrado pelo Mestre de Montaria: g_pItemList[mount].Price. */
export const PRICE: Record<number, number> = { [ITEM.criaPorco]: 30000, [ITEM.lobo]: 100000 };

export const MOUNT_SLOT = 14;
export const EF_INCUDELAY = 84;
export const EF_AMOUNT = 61;
/** Som da ração (SendClientSignalParm _MSG_SoundEffect 270) e o opcode do PR w2pp-OpenWYD#472. */
export const SOUND_RACAO = 270;
export const OP_SOUND_EFFECT = 0x03a3;

export const NPC = {
  mestreMontaria: { name: 'M._de_Montaria', merchant: 58, pos: { x: 2456, y: 2010 }, stand: { x: 2456, y: 2012 } },
  perzenNormal: { name: 'Perzen_Normal', merchant: 100, pos: { x: 2467, y: 2010 }, stand: { x: 2467, y: 2012 } },
  perzenArcano: { name: 'Perzen_Arcano', merchant: 100, pos: { x: 2480, y: 1705 }, stand: { x: 2480, y: 1707 } },
  perzenMistico: { name: 'Perzen_Mistico', merchant: 100, pos: { x: 2133, y: 2080 }, stand: { x: 2133, y: 2082 } },
  perzen: { name: 'Perzen', merchant: 100, pos: { x: 1054, y: 1721 }, stand: { x: 1054, y: 1723 } },
} as const;

/** Cidade do spawn do login (character.last_city). */
export const CITY = { armia: 0, azran: 1, erion: 2 } as const;

export interface MountState {
  hp: number;
  level: number;
  vit: number;
  racao: number;
  kills: number;
}

/** Efeitos de uma montaria (cria/adulta) no formato do item. */
export function mountEff(m: Partial<MountState>): [number, number][] {
  const hp = (m.hp ?? 20000) & 0xffff;
  return [[hp & 0xff, hp >> 8], [m.level ?? 0, m.vit ?? 20], [m.racao ?? 50, m.kills ?? 0]];
}

/** Lê o estado da montaria dos efeitos do item (o HP é i16, como o sValue do legado). */
export function readMount(eff: [number, number][] | undefined): MountState {
  const e = eff ?? [];
  const raw = (e[0]?.[0] ?? 0) | ((e[0]?.[1] ?? 0) << 8);
  return { hp: raw >= 0x8000 ? raw - 0x10000 : raw, level: e[1]?.[0] ?? 0, vit: e[1]?.[1] ?? 0, racao: e[2]?.[0] ?? 0, kills: e[2]?.[1] ?? 0 };
}

/** Espécie que a ração aceita para a montaria (remapeamento do legado, _MSG_UseItem.cpp:1493-1513). */
export function racaoMountKey(mountIndex: number): number {
  let m = (mountIndex - 2330) % 30;
  if ((m >= 6 && m <= 15) || m === 27) m = 6;
  if (m === 19) m = 7;
  if (m === 20) m = 8;
  if (m === 21 || m === 22 || m === 23 || m === 28) m = 9;
  if (m === 24 || m === 25 || m === 26) m = 10;
  if (m === 29) m = 19;
  return m;
}

export function racaoKey(racaoIndex: number): number {
  return (racaoIndex >= 3367 ? racaoIndex - 3367 : racaoIndex - 2420) % 30;
}

/** Espécie que o Âmago aceita (_MSG_UseItem.cpp:1577-1584: Sleipnir 28→21, Svadilfari 27→10). */
export function amagoMountKey(mountIndex: number): number {
  const m = (mountIndex - 2330) % 30;
  return m === 28 ? 21 : m === 27 ? 10 : m;
}

export const amagoKey = (amagoIndex: number) => (amagoIndex - 2390) % 30;

/** Taxa do Âmago na adulta: g_pSancRate[2][nível/10] (Basedef.cpp:68-75, 2268-2278). */
export function amagoGrowthRate(level: number): number {
  const row = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 80, 80];
  return row[Math.floor(level / 10)] ?? 0;
}

/** Nível em que a cria evolui com o Âmago (_MSG_UseItem.cpp:1650-1652). */
export function criaGrowthLevel(criaIndex: number): number {
  return criaIndex === 2330 ? 25 : criaIndex === 2331 ? 50 : 100;
}

/** Limiar do contador de abates da cria (MobKilled.cpp:276-292). */
export function killThreshold(criaIndex: number, level: number): number {
  const add: Record<number, number> = { 2330: 25, 2331: 35, 2332: 45, 2333: 55, 2334: 65, 2335: 75 };
  return level + (add[criaIndex] ?? 100);
}

/** O abate conta para a cria? (MobKilled.cpp:296: nível da cria < nível do mob e < 100). */
export const killCounts = (criaLevel: number, mobLevel: number) => criaLevel < mobLevel && criaLevel < 100;

/** Bônus da adulta viva (Basedef.cpp:1614-1633; tabela achatada {750,110,80,32,6}). */
export function adultBonus(index: number, m: MountState): { damage: number; magicRaw: number; parry: number; resist: number; speed: number } {
  const alive = m.hp > 0;
  const speed = alive && index >= 2360 && index < 2390 ? 6 : 0;
  if (!alive || index < 2362 || index >= 2390) return { damage: 0, magicRaw: 0, parry: 0, resist: 0, speed };
  return { damage: Math.trunc(((m.level + 20) * 750) / 100), magicRaw: Math.trunc(((m.level + 15) * 110) / 100), parry: 80, resist: 32, speed };
}

/**
 * Absorção no ataque de mob (Server.cpp:10030-10039, 10115): o jogador recebe D' = 3D/4 (mín. 1) e a
 * montaria perde D - 3D/4. Dado o D' visto e a perda m da montaria, existe um D coerente?
 */
export function absorbConsistent(seen: number, mountLoss: number): boolean {
  for (let d = Math.max(1, seen); d <= seen * 2 + 4; d++) {
    const p = Math.max(1, Math.trunc((3 * d) / 4));
    if (p === seen && d - Math.trunc((3 * d) / 4) === mountLoss) return true;
  }
  return false;
}

/** Faixa aceitável de sucessos em n tentativas com p (±3 desvios). */
export function binomialOk(successes: number, n: number, p: number): boolean {
  const sd = Math.sqrt(n * p * (1 - p));
  return successes >= n * p - 3 * sd && successes <= n * p + 3 * sd;
}
