// Quest 26 — Hall do Kefra e bônus de EXP (docs/quests/26-kefra-hall.md).
//
// - SOBREVIVENTE (MOB.Merchant 100): _MSG_Quest.cpp:2598-2622; troca o 4127 por +100 em extra.KefraTicket
//   (coluna character.kefra_ticket). Go: handler/kefra.go (survivorExchange).
// - Portal do Hall (2364,3892): GetFunc.cpp:994-1003; com KefraTicket > 0 gasta 1 e leva a (2364..2366,3906..3908).
//   Go: handler/movement.go:262.
// - NPCGener.txt: Sobrevivente (2370,3888). A cidade do Kefra se alcança com o /kefra (Kefra vivo → 2365..2367,3884..3886).
import type { NpcSpec } from '../../bot/npc.ts';

export const NPC = {
  sobrevivente: { name: 'Sobrevivente', merchant: 100, pos: { x: 2370, y: 3888 }, stand: { x: 2368, y: 3887 } },
} satisfies Record<string, NpcSpec>;

export const ITEM = { selo: 4127 } as const;
export const TICKETS_PER_SELO = 100;
/** Pisar aqui (com ticket) leva ao Hall. */
export const PORTAL = { x: 2364, y: 3892 } as const;
export const HALL = { x: 2364, y: 3906 } as const;
/** Cidade do Kefra pelo /kefra com o Kefra vivo. */
export const CITY = { x: 2365, y: 3884 } as const;
/** _DN_CHANGE_COUNT (420): "Você pode usar isto %d vezes." */
export const COUNT_RE = /usar isto (\d+) vezes/;
