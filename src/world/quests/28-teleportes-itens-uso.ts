// Quest 28 — Teleportes e itens de uso (docs/quests/28-teleportes-itens-uso.md, issue #31).
//
// - Legado: _MSG_ReqTeleport.cpp (preço do GetTeleportPosition, grátis para o Clan dono da zona 4),
//   _MSG_UseItem.cpp (cada consumível pelo EF_VOLATILE) e _MSG_SplitItem.cpp.
// - Go (main f0f79bf7): handler/movement.go reqTeleport, handler/item.go useItem/splitItem.

export const ITEM = {
  /** Pergaminho_Retorno (Vol 11, DoRecall). */
  retorno: 410,
  /** Pergaminho_do_Portal(P) (Vol 13, DoTeleport(SPX,SPY)). */
  portal: 3430,
  /** Gema_Estelar (Vol 12, grava SPX/SPY). */
  gemaEstelar: 700,
  /** Ultra_Poção_de_Cura (Vol 1, EF_HP 500). */
  ultraPocao: 404,
  /** Poeira_de_Lactolerium (está na lista do _MSG_SplitItem). */
  lactolerium: 413,
  /** Pilula_do_Poder_Mágico (Vol 6). */
  pilula: 470,
  /** Poeira_de_Fada (Vol 7). */
  poeiraFada: 414,
  /** Barra_de_Prata(100Mi) e (1Bi) (Vol 185). */
  barra100Mi: 4010,
  barra1Bi: 4011,
  /** Pergaminho_do_Vale_do_Deserto, Pergaminho_de_Fama_da_Guild e Pergaminho_do_Vale_Congelado (Vol 212). */
  valeDeserto: 3221,
  famaGuild: 3220,
  valeCongelado: 4149,
  /** Selo_das_Almas (Vol 206). */
  seloAlmas: 3443,
  /** Panqueca_(7dias) (Vol 64, Poção Divina). */
  panqueca7: 3358,
  /** Chocolate_do_Amor (Vol 204). */
  chocolate: 1739,
  /** Contrato(Cavaleiro) (Vol 41: Evock 0, só o Clan 7). */
  contratoCavaleiro: 436,
  /** Pedido_de_Caça(Armia) (Vol 195). */
  pedidoCacaArmia: 3432,
  /** Fogos_de_Artifício (Vol 19). */
  fogos: 1728,
  /** Fada_do_Vale(7dias): o portal de Azran para o Vale pede ela no Equip[13]. */
  fadaVale: 3916,
} as const;

/** EF_AMOUNT (ItemEffect.h): quantidade da pilha. */
export const EF_AMOUNT = 61;

export interface Pt {
  x: number;
  y: number;
}

/** Retângulo inclusivo. */
export interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const inBox = (p: Pt, b: Box): boolean => p.x >= b.x1 && p.x <= b.x2 && p.y >= b.y1 && p.y <= b.y2;
export const cheb = (a: Pt, b: Pt): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
/** Destino `base + rand()%n` em cada eixo, com `slack` tiles de folga para o GetEmptyMobGrid. */
export const spread = (base: Pt, n: number, slack = 2): Box => ({ x1: base.x - slack, y1: base.y - slack, x2: base.x + n - 1 + slack, y2: base.y + n - 1 + slack });

/** Teleporte de Armia para Noatum (GetTeleportPosition; world/teleport.go {2116,2100}). */
export const TELEPORT = {
  armiaTile: { x: 2117, y: 2101 },
  /** 1044 + rand()%3, 1724 + rand()%3. */
  noatum: spread({ x: 1044, y: 1724 }, 3),
  cost: 700,
  /** Portal de Azran para o Vale (só com a 3916 no Equip[13]). */
  valeTile: { x: 2548, y: 1740 },
  valeDest: spread({ x: 2281, y: 3688 }, 3),
} as const;

/** Zona de guilda de Noatum (g_pGuildZone[4]): o Clan dela teleporta de graça (_MSG_ReqTeleport.cpp:36). */
export const NOATUM_ZONE = 4;

/** O legado cobra o teleporte? Não quando o Clan do personagem é o da zona 4. */
export function legacyCharges(charClan: number, zoneClan: number): boolean {
  return charClan !== zoneClan;
}

/** Um Clan diferente do da zona 4 (para os casos que pagam). */
export function otherClan(zoneClan: number): number {
  return zoneClan === 7 ? 8 : 7;
}

/** Spawn das cidades (g_pGuildZone[i].CitySpawnX/Y + rand()%15; Basedef.cpp:56-60). */
export const CITY_SPAWN: Record<number, Box> = {
  0: spread({ x: 2086, y: 2093 }, 15),
  1: spread({ x: 2494, y: 1707 }, 15),
  2: spread({ x: 2453, y: 2000 }, 15),
};

/** Limites da cidade (CityLimit, BASE_GetVillage). */
export const CITY_LIMIT: Record<number, Box> = {
  0: { x1: 2052, y1: 2052, x2: 2171, y2: 2163 },
  1: { x1: 2432, y1: 1672, x2: 2675, y2: 1767 },
  2: { x1: 2448, y1: 1966, x2: 2476, y2: 2024 },
};

/** FREEEXP (Server.cpp:50): abaixo disso o DoRecall de um Mortal manda para (2112,2042). */
export const FREEEXP = 35;

/** Campo de Armia, fora da cidade e sem o bit 4 do AttributeMap. */
export const ARMIA_FIELD: Pt = { x: 2200, y: 2110 };

/**
 * Arena murada de Azran com o bit 0x04 no AttributeMap.dat (Release/TMsrv/run, [y/4][x/4]): x 2608–2647,
 * y 1708–1743, dentro da cidade. A Gema Estelar e o Portal recusam ali (_MSG_UseItem.cpp:1366, :1430). O
 * bloco do Campo de Armia (x 2380–2419, y 2076–2119) também tem o bit, mas é área de quest: o servidor
 * manda o StartTime e devolve o personagem para Armia.
 */
export const ATT4_POINT: Pt = { x: 2624, y: 1724 };
export const ATT_NO_TELEPORT = 0x04;

/** Pesadelo: (x/128, y/128) = (9,1) ou (8,2). O Portal recusa um ponto salvo ali (_MSG_UseItem.cpp:1424). */
export function inPesadelo(p: Pt): boolean {
  const sx = Math.floor(p.x / 128), sy = Math.floor(p.y / 128);
  return (sx === 9 && sy === 1) || (sx === 8 && sy === 2);
}
export const PESADELO_SAVE: Pt = { x: 1200, y: 200 };

/** Ponto salvo em cidade para o Portal (Erion, dentro da cidade e longe de Armia). */
export const ERION_SAVE: Pt = { x: 2458, y: 2004 };

/** Destinos dos pergaminhos Vol 212 (DoTeleport(base + rand()%3)). */
export const SCROLL_DEST = {
  valeDeserto: spread({ x: 1090, y: 1766 }, 3),
  valeCongelado: spread({ x: 3895, y: 2878 }, 3),
} as const;

/** HuntingScrolls[0] (Armia), destinos do WarpID 1..10 (_MSG_UseItem.cpp:20-37). */
export const HUNTING_ARMIA: Pt[] = [
  { x: 2370, y: 2106 }, { x: 2508, y: 2101 }, { x: 2526, y: 2109 }, { x: 2529, y: 1882 }, { x: 2126, y: 1600 },
  { x: 2005, y: 1617 }, { x: 2241, y: 1474 }, { x: 1858, y: 1721 }, { x: 2250, y: 1316 }, { x: 1989, y: 1755 },
];

/** Gold do legado: teto de 2G (_MSG_UseItem.cpp:4263) e as barras. */
export const MAX_COIN = 2_000_000_000;
export const BAR_GOLD: Record<number, number> = { 4010: 100_000_000, 4011: 1_000_000_000 };

/** A barra cabe no teto? (o legado recusa sem gastar quando passa: _NN_Cant_get_more_than_2G). */
export function barFits(coin: number, gold: number): boolean {
  return coin + gold <= MAX_COIN;
}

/** Itens que o _MSG_SplitItem aceita (_MSG_SplitItem.cpp:42-46). */
export function splittable(index: number): boolean {
  return [412, 413, 414, 416, 419, 420].includes(index) || (index >= 2390 && index <= 2419);
}

/** Pilhas do _MSG_SplitItem: a original fica com amount − num e a nova com num; recusa num ≥ amount. */
export function splitResult(amount: number, num: number): [number, number] | undefined {
  if (num <= 0 || num >= 120 || amount <= 1 || amount <= num) return undefined;
  return [amount - num, num];
}

/** Quantidade do item (EF_AMOUNT; sem o efeito vale 1). */
export function amountOf(it: { index: number; eff: [number, number][] } | undefined): number {
  if (!it?.index) return 0;
  return it.eff.find(([e]) => e === EF_AMOUNT)?.[1] ?? 1;
}

/** Poeira de Fada: os dois ramos do rand()%2 levam o Exp ao próximo nível (_MSG_UseItem.cpp:1002-1060). */
export const MAX_LEVEL = 399;
export function poeiraLevel(level: number, uses: number): number {
  return Math.min(level + uses, Math.max(level, MAX_LEVEL));
}

/** Poção Divina: DivineEnd = agora + 8/16/31 dias (Vol 64/65/66; _MSG_UseItem.cpp:2142-2149). */
export const DIVINE_DAYS: Record<number, number> = { 3358: 8, 3359: 16, 3360: 31 };
export const AFFECT_DIVINE = 34;
export function divineEndOk(endUnix: number, usedAtMs: number, days: number, tolS = 300): boolean {
  return Math.abs(endUnix - (Math.floor(usedAtMs / 1000) + days * 86400)) <= tolS;
}

/**
 * 32 tipos de affect distintos e inofensivos para lotar os slots (MAX_AFFECT 32): sem o 9 e o 15 do
 * Chocolate, sem a Divina 34 e sem os que tiram HP (20 veneno, 22 Trovão, 23 Aura Bestial).
 */
export const AFFECT_FILL: number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 16, 17, 18, 19, 21, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 35, 36, 37, 38,
];

/** Textos do legado (Release/TMsrv/run/Language.txt; Language.h). */
export const MSG = {
  /** _NN_Not_Enough_Money (113). */
  notEnoughMoney: 'Não possui gold suficiente.',
  /** _NN_Cant_Use_That_Here (96). */
  cantUseHere: 'Não está disponível nesta área.',
  /** _NN_GOD2CHARONLY_ (498). */
  god2CharOnly: 'Somente personagem Celestial.',
  /** _NN_Only_same_kingdom (282). */
  onlySameKingdom: 'Somente para o mesmo Reino.',
  /** _NN_Cant_get_more_than_2G (273). */
  cantGetMore2G: 'Não é possível armazenar mais que 2 bilhões de Gold.',
  /** Fama da Guild sem ser líder (_MSG_UseItem.cpp:6170, texto fixo). */
  guildLeaderOnly: 'Uso permitido somente ao líder da Guild',
  valeDeserto: 'Bem vindo ao Vale do Deserto',
  valeCongelado: 'Bem vindo ao Vale Congelado',
} as const;

/**
 * Códigos do MessageBoxOk do Go (handler/notice.go, iota). O Go manda o _NN_ por esse código quando não
 * usa o texto: CantUseHere = _NN_Cant_Use_That_Here, CantEatMore = _NN_CantEatMore.
 */
export const GO_NOTICE = { cargoFull: 14, reqNotMet: 15, cantEatMore: 16, cantUseHere: 39, setWarp: 40, cantGetMore2G: 44 } as const;

/** MSG_SplitItem (Basedef.h:2381; protocol/types.go MsgSplitItem). */
export const OP_SPLIT_ITEM = 0x02e5;
