// Quest 17 — Expiração de trajes (docs/quests/17-expiracao-trajes.md).
//
// - Legado: BASE_SetItemDate/BASE_CheckItemDate (Basedef.cpp:7387-7435) gravam/leem a data nos efeitos
//   EF_WDAY 106 / EF_WMONTH 110 / EF_YEAR 109. Um traje 4150-4188 sem efeitos ganha 30 dias ao ser
//   movido ou trocado (_MSG_TradingItem.cpp:290-299), e o mesmo handler apaga os vencidos (:301-311).
//   Um timer de 120 s (ProcessSecMinTimer.cpp:585-645) apaga o Equip[12] 4150-4188, o Equip[14]
//   3980-3989 e as bolsas 3467 do Carry[60/61] vencidos.
// - Go (main 0a54fd1a): validade em Item.ExpiresAt (world/items.go:16-18), coluna item.expires_at
//   (migração 0003). Só o carregamento do personagem descarta vencidos (handler/character.go:14-20).
//   Correção em w2pp-OpenWYD#444 (carimbo de 30 dias no mover/trocar + varredura de 120 s).

export const ITEM = {
  /** Conjunto_Yin-Yang(30dias), o primeiro traje da faixa 4150-4188. */
  trajeYinYang: 4150,
  /** Shire(3dias), a primeira montaria com prazo da faixa 3980-3989. */
  shire: 3980,
} as const;

export const EQUIP_SLOT = { traje: 12, montaria: 14 } as const;

/** Validade carimbada no traje movido (30 dias). */
export const COSTUME_DAYS = 30;
/** Intervalo da varredura do legado (e do Go depois da correção). */
export const SWEEP_MS = 120_000;

const DAY = 86_400_000;

/** O carimbo está a `days` dias de `from`, com 1 dia de folga? */
export function stampedDays(expiresAt: Date | undefined, from: Date, days = COSTUME_DAYS): boolean {
  if (!expiresAt) return false;
  return Math.abs(expiresAt.getTime() - from.getTime() - days * DAY) <= DAY;
}
