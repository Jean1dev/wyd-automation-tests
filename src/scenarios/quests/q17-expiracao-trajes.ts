// Quest 17 — Expiração de trajes (docs/quests/17-expiracao-trajes.md).
//
// Cada caso é um personagem novo com o traje (ou a montaria com prazo) semeado pelo banco já com a
// validade em item.expires_at. "Vence online" semeia a validade a ~90 s do login e espera a varredura de
// 120 s do legado tirar o item sem relogar (até 5 min); "Traje movido" manda MSG_TradingItem de um slot
// do inventário para outro e confere o carimbo de 30 dias no banco depois do relog.
import { sleep } from '../../bot/util.ts';
import type { Db, SeedItem } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { EQUIP_SLOT, ITEM, stampedDays, SWEEP_MS } from '../../world/quests/17-expiracao-trajes.ts';
import type { CaseCtx, CaseResult, QuestSpec } from './runner.ts';

const MIN = 60_000;
const DAY = 86_400_000;
const at = (ms: number) => new Date(Date.now() + ms);

const SLOT_A = 20;
const SLOT_B = 21;

interface Row {
  index: number;
  expiresAt?: string;
}

async function row(ctx: CaseCtx, kind: 'equip' | 'carry', slot: number): Promise<Row> {
  return ctx.query(async (db, ch) => {
    const it = (await db.items(ch, kind)).find((x) => x.slot === slot && x.index);
    return { index: it?.index ?? 0, expiresAt: it?.expiresAt?.toISOString() };
  });
}

const fmtR = (r: Row) => (r.index ? `${r.index}${r.expiresAt ? ` vence ${r.expiresAt}` : ' sem validade'}` : 'vazio');

const seedEquip = (slot: number, it: SeedItem) => async (db: Db, ch: string) => db.putItem(ch, 'equip', slot, it);

/** O item no equipamento logo depois do login (o que o servidor mandou no CharacterLogin). */
const liveEquip = (ctx: CaseCtx, slot: number) => ctx.c.self?.equip[slot]?.index ?? 0;

/** Controle/feliz "no login": confere o equipamento ao entrar e o banco depois do relog. */
async function onLogin(ctx: CaseCtx, slot: number, expectGone: boolean): Promise<CaseResult> {
  const t = new Date().toISOString();
  const live = liveEquip(ctx, slot);
  await ctx.relog();
  const db = await row(ctx, 'equip', slot);
  const pass = expectGone ? !live && !db.index : !!live && !!db.index;
  return { pass, evidence: { t, live, db }, note: `${t}: no login Equip[${slot}] = ${live || 'vazio'}; banco depois do relog ${fmtR(db)}` };
}

/** Feliz "vence online": o item está no login e some sem relogar em até 2 varreduras + folga. */
async function expiresOnline(ctx: CaseCtx, slot: number, expiresAt: Date): Promise<CaseResult> {
  const c = ctx.c;
  const t0 = new Date();
  const live = liveEquip(ctx, slot);
  const since = c.mark;
  const deadline = expiresAt.getTime() + 2 * SWEEP_MS + 30_000;
  let goneAt: string | undefined;
  while (Date.now() < deadline) {
    if (!(c.self?.equip[slot]?.index)) { goneAt = new Date().toISOString(); break; }
    await sleep(2000);
  }
  const frames = c.framesSince(since).filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body))
    .filter((x) => x.place === P.PLACE_EQUIP && x.slot === slot).map((x) => `${x.slot}:${x.item.index}`);
  await ctx.relog();
  const db = await row(ctx, 'equip', slot);
  const pass = !!live && !!goneAt && !db.index;
  return {
    pass,
    evidence: { t0: t0.toISOString(), expiresAt: expiresAt.toISOString(), live, goneAt, sendItem: frames, db },
    note: `${t0.toISOString()}: no login Equip[${slot}] = ${live || 'vazio'} (vence ${expiresAt.toISOString()}); `
      + `${goneAt ? `sumiu online às ${goneAt}` : `continuou equipado até ${new Date(deadline).toISOString()}`}`
      + `${frames.length ? `, SendItem [${frames.join(' ')}]` : ', sem SendItem'}; banco depois do relog ${fmtR(db)}`,
  };
}

const quest: QuestSpec = {
  id: '17',
  name: 'Expiração de trajes',
  cases: [
    {
      id: 'EX-01',
      title: 'Traje dentro do prazo',
      type: 'controle',
      seed: seedEquip(EQUIP_SLOT.traje, { index: ITEM.trajeYinYang, expiresAt: at(7 * DAY) }),
      run: (ctx) => onLogin(ctx, EQUIP_SLOT.traje, false),
    },
    {
      id: 'EX-02',
      title: 'Traje vencido some no login',
      type: 'feliz',
      seed: seedEquip(EQUIP_SLOT.traje, { index: ITEM.trajeYinYang, expiresAt: at(-60 * MIN) }),
      run: (ctx) => onLogin(ctx, EQUIP_SLOT.traje, true),
    },
    {
      id: 'EX-03',
      title: 'Traje vence com o personagem online',
      type: 'feliz',
      timeoutMs: 10 * MIN,
      seed: async (db, ch) => db.putItem(ch, 'equip', EQUIP_SLOT.traje, { index: ITEM.trajeYinYang, expiresAt: at(90_000) }),
      run: async (ctx) => {
        const r = await row(ctx, 'equip', EQUIP_SLOT.traje);
        return expiresOnline(ctx, EQUIP_SLOT.traje, new Date(r.expiresAt ?? Date.now()));
      },
    },
    {
      id: 'EX-04',
      title: 'Traje novo ganha 30 dias ao ser movido',
      type: 'feliz',
      seed: async (db, ch) => db.putItem(ch, 'carry', SLOT_A, { index: ITEM.trajeYinYang }),
      run: async (ctx) => {
        const before = await row(ctx, 'carry', SLOT_A);
        const t = new Date();
        ctx.c.send(Op.TradingItem, P.tradingItem({ place: P.PLACE_CARRY, slot: SLOT_A }, { place: P.PLACE_CARRY, slot: SLOT_B }));
        await sleep(3000);
        await ctx.relog();
        const a = await row(ctx, 'carry', SLOT_A);
        const b = await row(ctx, 'carry', SLOT_B);
        const pass = !a.index && b.index === ITEM.trajeYinYang && stampedDays(b.expiresAt ? new Date(b.expiresAt) : undefined, t);
        return {
          pass,
          evidence: { t: t.toISOString(), before, a, b },
          note: `${t.toISOString()}: Carry[${SLOT_A}] ${fmtR(before)} movido para o ${SLOT_B}; banco depois do relog Carry[${SLOT_A}] ${fmtR(a)}, Carry[${SLOT_B}] ${fmtR(b)}`,
        };
      },
    },
    {
      id: 'EX-05',
      title: 'Montaria com prazo vence com o personagem online',
      type: 'feliz',
      timeoutMs: 10 * MIN,
      seed: async (db, ch) => db.putItem(ch, 'equip', EQUIP_SLOT.montaria, { index: ITEM.shire, expiresAt: at(90_000) }),
      run: async (ctx) => {
        const r = await row(ctx, 'equip', EQUIP_SLOT.montaria);
        return expiresOnline(ctx, EQUIP_SLOT.montaria, new Date(r.expiresAt ?? Date.now()));
      },
    },
  ],
};

export default quest;
