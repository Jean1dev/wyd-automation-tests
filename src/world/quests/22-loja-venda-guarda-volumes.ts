// Quest 22 — loja, venda e guarda-volumes (docs/quests/22-loja-venda-guarda-volumes.md).
//
// Constantes e contas do legado (oráculo) para a loja de NPC (_MSG_Buy.cpp, _MSG_Sell.cpp), o
// baú da conta (_MSG_Deposit.cpp, _MSG_Withdraw.cpp) e o arrastar de itens para o baú
// (_MSG_TradingItem.cpp). Funções puras, testadas em tests/world/lojaVendaGuardaVolumes.test.ts.
import type { NpcSpec } from '../../bot/npc.ts';

/** Teto de gold do personagem e do baú (int32 do legado; _MSG_Deposit.cpp:34-38, _MSG_Sell.cpp:216-219). */
export const MAX_COIN = 2_000_000_000;

/** Slots do baú da conta (MAX_CARGO, Basedef.h). DestSlot 128 está fora. */
export const MAX_CARGO = 128;

/** Opcodes da quest que o bot ainda não tinha (tmserver/internal/protocol/types.go). */
export const OP = {
  /** _MSG_Withdraw (C↔S, MSG_STANDARDPARM: Parm = gold). */
  withdraw: 0x0387,
  /** _MSG_Deposit (C↔S, MSG_STANDARDPARM: Parm = gold). */
  deposit: 0x0388,
  /** _MSG_UpdateCargoCoin (S→C): o gold do baú (SendCargoCoin, SendFunc.cpp). */
  updateCargoCoin: 0x0339,
  /** Sinal 412 (SendClientSignal(conn, ESCENE_FIELD, 412), _MSG_TradingItem.cpp:31-50): baú fora de alcance. */
  cargoDenied: 412,
  /** _MSG_CloseShop (S→C): NPC fora da visão (_MSG_Buy.cpp:60-64). */
  closeShop: 0x0196,
} as const;

/** ITEM_PLACE_CARGO (Basedef.h): o baú no MSG_TradingItem e no SendItem. */
export const PLACE_CARGO = 2;

/** Itens da quest com o Price da ItemList (Release/Common/ItemList.csv, coluna 6). */
export const ITEM = {
  /** Pergaminho do Retorno: a Aki vende, Price 1500. */
  pergaminhoRetorno: 410,
  /** Lança Escorpião, Price 40000 (SH-07). */
  lancaEscorpiao: 850,
  /** Elmo de Aço (N), Price 100000 (SH-08 e SH-11, elmo = Equip[1]). */
  elmoAco: 1161,
  /** Faca Quimérica, Price 20000: rende 5000 na venda (SH-10). */
  facaQuimerica: 835,
  /** Poção de Cura, EF_VOLATILE 1 (SH-09). */
  pocaoCura: 400,
  /** Medalha da Guilda (SH-13): só com GuildLevel (_MSG_Buy.cpp:179-184). */
  medalhaGuilda: 508,
  /** Item qualquer para o baú (CG-06..CG-10). */
  lacto: 413,
} as const;

export const PRICE: Record<number, number> = {
  [ITEM.pergaminhoRetorno]: 1500,
  [ITEM.lancaEscorpiao]: 40_000,
  [ITEM.elmoAco]: 100_000,
  [ITEM.facaQuimerica]: 20_000,
  [ITEM.pocaoCura]: 150,
  [ITEM.medalhaGuilda]: 4_000_000,
};

/** Equip[1]: o elmo. */
export const EQUIP_ELMO = 1;

/** Zona da cidade de Armia em guild_zone/g_pGuildZone (BASE_GetVillage). */
export const ZONE_ARMIA = 0;

/** NPCs de Armia (NPCGener.txt; Merchant do arquivo em Release/TMsrv/run/npc). */
export const NPC = {
  /** Mercador (Merchant 1) que vende o Pergaminho do Retorno. */
  aki: { name: 'Aki', merchant: 1, pos: { x: 2144, y: 2088 }, stand: { x: 2143, y: 2090 } },
  /** Guarda do baú (Merchant 2) ao lado da Aki. */
  guardaCarga: { name: 'Guarda_Carga', merchant: 2, pos: { x: 2144, y: 2082 }, stand: { x: 2142, y: 2084 } },
} satisfies Record<string, NpcSpec>;

/**
 * Um ponto de Armia a mais de VIEWGRIDX (23) de qualquer NPC (sondagem de 2026-12-05: Guarda_Carga em
 * (2144,2082), (2102,2116), (2104,2050) e (2185,2142); o mais perto daqui é a Rapein, em (2089,2125)).
 */
export const FAR_FROM_NPCS = { x: 2060, y: 2140 } as const;

/** Textos do Language.txt (Windows-1252, como o servidor manda no MessagePanel). */
export const TEXT = {
  cantDepositThatMuch: 'Esta quantia n\xe3o pode ser armazenada.', // 44
  cantWithdrawThatMuch: 'Esta quantia n\xe3o pode ser retirada.', // 45
  onlyMerchantSells: 'Pode comprar itens apenas do mercador.', // 112
  notEnoughMoney: 'N\xe3o possui gold suficiente.', // 113
  onlyGuildMaster: 'Somente o Mestre de Guilda pode comprar.', // 114
  cantSellPotion: 'Po\xe7\xf5es n\xe3o podem ser vendidas.', // 167
  cantGetMore2G: 'N\xe3o \xe9 poss\xedvel armazenar mais que 2 bilh\xf5es de Gold.', // 273
} as const;

/**
 * Preço de compra no legado (_MSG_Buy.cpp:104-133): imposto da cidade só com 0 < CityTax < 30,
 * depois 30% de desconto para a guilda dona da cidade. Devolve o preço cobrado e o GuildTax
 * (metade do imposto; o NPC de imposto da cidade ganha GuildTax/2 de EXP).
 */
export function legacyBuyPrice(price: number, cityTax: number, ownerGuildMember = false): { price: number; guildTax: number } {
  let p = price;
  let guildTax = 0;
  if (cityTax > 0 && cityTax < 30) {
    p += Math.trunc((price * cityTax) / 100);
    guildTax = Math.trunc((p - price) / 2);
  }
  if (ownerGuildMember && p <= 1_999_999_999) p = Math.trunc((7 * p) / 10);
  return { price: p, guildTax };
}

/** Os passos da venda no legado (_MSG_Sell.cpp:142-193): Price/4, depois /2 ou ×2/3, depois o imposto 0..30. */
export function legacySellSteps(price: number, cityTax: number): number[] {
  const steps: number[] = [];
  let s = Math.trunc(price / 4);
  steps.push(s);
  if (s <= 10_000) {
    if (s > 5000) s = Math.trunc((2 * s) / 3);
  } else s = Math.trunc(s / 2);
  steps.push(s);
  if (cityTax >= 0 && cityTax <= 30) s = Math.trunc((s * (100 - cityTax)) / 100);
  steps.push(s);
  return steps;
}

export function legacySellPrice(price: number, cityTax: number): number {
  return legacySellSteps(price, cityTax).at(-1)!;
}

/** Gold depois da venda no legado: satura em 2G (_MSG_Sell.cpp:216-219). */
export function legacyCoinAfterSell(coin: number, gain: number): number {
  return coin + gain < MAX_COIN ? coin + gain : MAX_COIN;
}

/** Depósito no legado (_MSG_Deposit.cpp:34-56). */
export function legacyDeposit(coin: number, cargo: number, amount: number): 'ok' | 'cantDeposit' | 'cant2G' {
  if (!(coin >= amount && amount >= 0 && amount <= MAX_COIN)) return 'cantDeposit';
  const t = amount + cargo;
  return t >= 0 && t <= MAX_COIN ? 'ok' : 'cant2G';
}

/** Retirada no legado (_MSG_Withdraw.cpp:34-55). */
export function legacyWithdraw(coin: number, cargo: number, amount: number): 'ok' | 'cantWithdraw' | 'cant2G' {
  if (!(cargo >= amount && amount >= 0 && amount <= MAX_COIN)) return 'cantWithdraw';
  const t = amount + coin;
  return t >= 0 && t <= MAX_COIN ? 'ok' : 'cant2G';
}
