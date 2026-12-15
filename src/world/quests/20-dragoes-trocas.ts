// Quest 20 — Dragões e trocas (docs/quests/20-dragoes-trocas.md): Dragão de Azran, Dragão Dourado,
// Guarda Real de evento (Guarda_da_Sorte) e Jeffi sem Círculo. Legado = oráculo (_MSG_Quest.cpp).
//
// - ARZAN_DRAGON (MOB.Merchant 62): _MSG_Quest.cpp:1397-1469; 2M de gold + 1721×10, 1722×2, 1723×4, 1724, 1725 → Griupan 1726.
// - GOLD_DRAGON (Merchant 4): _MSG_Quest.cpp:1471-1625; tesouro (g_pTreasure) e encanto de arma com os cristais 421–427.
// - GUARDA_REAL_EVT1 (Merchant 100, grade 30): _MSG_Quest.cpp:2664-2709; Bolsa da Sorte 4104 → 4007.
// - JEFFI (Merchant 12), ramo sem Círculo no Equip[13]: _MSG_Quest.cpp:560-606 (Combine, Server.cpp:9448).
// - Posições (NPCGener.txt): Dragao_Dourado (2068,2068); Guarda_da_Sorte (2098,2101); Dragao_de_Azran (2486,1687);
//   Jeffi (2517,1727).
import type { NpcSpec } from '../../bot/npc.ts';

export const NPC = {
  dragaoAzran: { name: 'Dragao_de_Azran', merchant: 62, pos: { x: 2486, y: 1687 }, stand: { x: 2488, y: 1690 } },
  dragaoDourado: { name: 'Dragao_Dourado', merchant: 4, pos: { x: 2068, y: 2068 }, stand: { x: 2070, y: 2071 } },
  guardaSorte: { name: 'Guarda_da_Sorte', merchant: 100, pos: { x: 2098, y: 2101 }, stand: { x: 2100, y: 2103 } },
  jeffi: { name: 'Jeffi', merchant: 12, pos: { x: 2517, y: 1727 }, stand: { x: 2515, y: 1729 } },
} satisfies Record<string, NpcSpec>;

export const ITEM = {
  /** Materiais do Griupan: 1721 ×10, 1722 ×2, 1723 ×4, 1724 (Chapéu) ×1, 1725 ×1. */
  mat: [1721, 1722, 1723, 1724, 1725],
  griupan: 1726,
  /** Cristais 421–427 (um de cada). */
  cristais: [421, 422, 423, 424, 425, 426, 427],
  /** Arma comum de teste (Equip[6]). */
  arma: 3766,
  bolsaDaSorte: 4104,
  premioBolsa: 4007,
  restoOri: 419,
  restoLac: 420,
  poeiraOri: 412,
  poeiraLac: 413,
  /** Peças do Mapa do Tesouro 788..793 (Mapa_do_Continente_1..6) e o que sobra de uma peça avulsa (CombineTreasureMap). */
  mapa: [788, 789, 790, 791, 792, 793],
  mapaSobra: 485,
} as const;

/** Posições das seis peças a partir da primeira (788 em i, 789 em i+1, 790 em i+9, ... 793 em i+19; Server.cpp:9341-9371). */
export const MAPA_OFFSETS = [0, 1, 9, 10, 18, 19] as const;

/** Quantidade de cada material (índice = ITEM.mat). */
export const MAT_QTY = [10, 2, 4, 1, 1] as const;
export const AZRAN_GOLD = 2_000_000;
export const JEFFI_GOLD = 1_000_000;
export const EQUIP_ARMA = 6;
/** EF_SANC e EF_AMOUNT (ItemEffect.h): refinação e quantidade da pilha. */
export const EF_SANC = 43;
export const EF_AMOUNT = 61;

/** Falas do legado (Language.txt, lado do servidor), sem os acentos para não depender da codificação. */
export const SAY = {
  need5: /coletar cinco/, // _NN_Need_5_materials (291)
  need2M: /Requer 2000000/, // _NN_snowimp_need_2MGold (293)
  azranOk: /sucesso na produ/, // _NN_snowimp_create_success (292)
  need10: /agrupar Ori/, // _NN_Need_10_Particle (157)
  need1M: /Requer 1000000/, // _NN_Need_1000000_Gold (152)
  processing: /combina..o foi conclu/, // _NN_Processing_Complete (158)
  onlyNormal: /Somente armas comuns/, // _NN_Only_Nomal_Weapons (64)
  equipWeapon: /Traga uma arma/, // _NN_Equip_Weapon_To_Enchant (63)
  gather7: /Consiga 7 cristais/, // _NN_Gather_7_Clistals (62)
  enchant: /Aprimorarei sua arma/, // _SN_I_Wwill_Enchant_Your_Weapon (61)
  bring: /deve trazer o item/, // _SN_BRINGITEM (519)
  arrived: /Chegou o item/, // _SN_Item_Arrived (478)
  treasureMap: /Mapa do tesouro est/, // _NN_Treasure_Map (267)
  congrats: /Parab.ns/, // _NN_Congratulations (201)
} as const;
