// Quest 26 — Hall do Kefra (docs/quests/26-kefra-hall.md): troca do 4127 no Sobrevivente (KefraTicket +100),
// entrada pelo portal (2364,3892) e persistência do saldo. O bot chega à cidade do Kefra com o /kefra, que só
// leva até lá com o Kefra VIVO; por isso os casos têm precheck no kefra_state e ficam ⏸️ com o Kefra derrotado.
// XP-01/XP-02 (EXP com o Kefra vivo × morto) mudam o estado global em produção e ficam ⏸️ até haver autorização.
import type { GameClient } from '../../client/GameClient.ts';
import { talkQuest } from '../../bot/npc.ts';
import { teleportTile } from '../../bot/travel.ts';
import { dist, sleep } from '../../bot/util.ts';
import type { Db } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { CITY, COUNT_RE, HALL, ITEM, NPC, PORTAL, TICKETS_PER_SELO } from '../../world/quests/26-kefra-hall.ts';
import { expMulti, flagCombos, MOB, soloExp, SPOT } from '../../world/quests/23-morte-hold-pk.ts';
import { carryOf } from './helpers.ts';
import { hunter, killFor } from './q23-morte-hold-pk.ts';
import type { CaseCtx, CaseResult, QuestCase, QuestSpec } from './runner.ts';

const ALIVE_ONLY = async (db: Db): Promise<string | undefined> => ((await db.kefraState())?.defeated
  ? 'o Kefra está derrotado no mundo: o /kefra não leva à cidade do Kefra; o estado é global (docs/quests/14) e mudar exige autorização' : undefined);

const level = async (db: Db, ch: string, o: { ticket?: number; selos?: number } = {}) => {
  await db.setCharacter(ch, { level: 99, exp: 0, hp: 3000, max_hp: 3000, kefra_ticket: o.ticket ?? 0 });
  for (let i = 0; i < (o.selos ?? 0); i++) await db.putItem(ch, 'carry', i, { index: ITEM.selo });
};

const texts = (c: GameClient, since: number) => c.framesSince(since)
  .filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body));
const balanceIn = (t: string[]) => { const m = t.map((x) => COUNT_RE.exec(x)).filter(Boolean).pop(); return m ? Number(m[1]) : undefined; };
const ticketDb = (ctx: CaseCtx) => ctx.query(async (db, ch) => (await db.character(ch)).kefra_ticket);
const selos = (c: GameClient) => carryOf(c).filter((x) => x.index === ITEM.selo).length;
const near = (c: GameClient, p: { x: number; y: number }, r = 6) => dist(c.self!.x, c.self!.y, p.x, p.y) <= r;

/** /kefra (Kefra vivo): leva à cidade do Kefra. */
async function toCity(ctx: CaseCtx): Promise<void> {
  ctx.c.send(Op.MessageWhisper, P.whisper('kefra'));
  await sleep(3500);
  if (!near(ctx.c, CITY)) throw new Error(`o /kefra não levou à cidade do Kefra (bot em ${ctx.c.self!.x},${ctx.c.self!.y})`);
}

/** Pisa no portal e pede o teleporte como o cliente (MSG_ReqTeleport); `inHall` diz se o servidor teleportou. */
async function enterPortal(ctx: CaseCtx): Promise<{ inHall: boolean; balance?: number; pos: { x: number; y: number } }> {
  const since = ctx.c.mark;
  try {
    await teleportTile(ctx.c, ctx.log, { tile: PORTAL, dest: HALL }, 'Portal do Hall');
  } catch {
    // sem teleporte: o servidor recusou (ou não respondeu)
  }
  await sleep(1000);
  const me = ctx.c.self!;
  return { inHall: near(ctx.c, HALL, 8), balance: balanceIn(texts(ctx.c, since)), pos: { x: me.x, y: me.y } };
}

async function exchange(ctx: CaseCtx) {
  await toCity(ctx);
  const before = selos(ctx.c);
  const since = ctx.c.mark;
  const talk = await talkQuest(ctx.c, ctx.log, NPC.sobrevivente, 2500);
  await sleep(1000);
  return { talk, before, after: selos(ctx.c), balance: balanceIn(texts(ctx.c, since)), texts: texts(ctx.c, since) };
}

const caso = (c: QuestCase): QuestCase => ({ precheck: ALIVE_ONLY, ...c });

/**
 * XP-01/XP-02: o mesmo Troll (nível 40) morto por um Mortal nível 60 em Erion. O legado corta o EXP pela metade com o Kefra vivo
 * (MobKilled.cpp:1272-1384, `!KefraLive`); a fórmula `soloExp` da quest 23 entra com o estado lido do banco. Passa se o ganho
 * está entre os valores do estado atual (os dois estados se sobrepõem em 1415/2392 por causa das flags de dobro/evento; o ambíguo é anotado). O estado do Kefra é global: o caso fica ⏸️ quando o mundo não está no estado pedido.
 */
const xp = (id: string, title: string, defeated: boolean): QuestCase => ({
  id, title, type: defeated ? 'feliz' : 'controle', timeoutMs: 15 * 60_000,
  precheck: async (db) => (((await db.kefraState())?.defeated ?? false) === defeated ? undefined
    : `o Kefra está ${defeated ? 'vivo' : 'derrotado'} no mundo; rode npm run gm:kefra -- ${defeated ? 'derrotado' : 'vivo'} (global, autorizado em 2026-12-11) e repita`),
  seed: hunter({ level: 60, exp: 1_140_000, last_city: 2 }),
  run: async (ctx): Promise<CaseResult> => {
    const k = await killFor(ctx, MOB.troll, SPOT.troll);
    const multi = expMulti(60, MOB.troll.level);
    const mine = flagCombos(defeated).map((f) => soloExp(MOB.troll.exp, 60, multi, f));
    const other = flagCombos(!defeated).map((f) => soloExp(MOB.troll.exp, 60, multi, f));
    const pass = mine.includes(k.gain);
    const ambiguo = pass && other.includes(k.gain);
    return { pass, evidence: { ...k, multi, defeated, mine, other, ambiguo },
      note: `${k.t}: Kefra ${defeated ? 'derrotado' : 'vivo'}; ${k.mob} nível ${k.mobLevel} deu ${k.gain}; esperado ${JSON.stringify(mine)}; com o outro estado seria ${JSON.stringify(other)}${ambiguo ? ' (valor também cabe no outro estado: sem dobro/evento ligado)' : ''}` };
  },
});

const quest: QuestSpec = {
  id: '26',
  name: 'Hall do Kefra e bônus de EXP',
  cases: [
    caso({
      id: 'KF-01', title: 'Selo 4127 vira +100 entradas', type: 'feliz',
      seed: (db, ch) => level(db, ch, { selos: 1 }),
      run: async (ctx): Promise<CaseResult> => {
        const r = await exchange(ctx);
        await ctx.relog();
        const db = await ticketDb(ctx);
        return { pass: r.before === 1 && r.after === 0 && db === TICKETS_PER_SELO && r.balance === TICKETS_PER_SELO, evidence: { ...r, db },
          note: `selos ${r.before}→${r.after}; fala ${r.balance ?? 'nenhuma'}; banco kefra_ticket ${db}` };
      },
    }),
    caso({
      id: 'KF-02', title: 'Sem o 4127', type: 'controle',
      seed: (db, ch) => level(db, ch),
      run: async (ctx) => {
        const r = await exchange(ctx);
        await ctx.relog();
        const db = await ticketDb(ctx);
        // O legado fica em silêncio; o Go manda o saldo (w2pp-OpenWYD#343, divergência intencional): só o estado conta.
        return { pass: r.after === 0 && db === 0, evidence: { ...r, db }, note: `ticket no banco ${db}; textos ${JSON.stringify(r.texts)} (o legado não diz nada; o Go manda o saldo, #343)` };
      },
    }),
    caso({
      id: 'KF-03', title: 'Dois selos em slots distintos: consome só o primeiro', type: 'borda',
      seed: (db, ch) => level(db, ch, { selos: 2 }),
      run: async (ctx) => {
        const r = await exchange(ctx);
        await ctx.relog();
        const db = await ticketDb(ctx);
        return { pass: r.before === 2 && r.after === 1 && db === TICKETS_PER_SELO, evidence: { ...r, db }, note: `selos ${r.before}→${r.after}; banco kefra_ticket ${db}` };
      },
    }),
    caso({
      id: 'KF-04', title: 'Portal com 100 entradas leva ao Hall e gasta 1', type: 'feliz',
      seed: (db, ch) => level(db, ch, { ticket: 100 }),
      run: async (ctx) => {
        await toCity(ctx);
        const r = await enterPortal(ctx);
        await ctx.relog();
        const db = await ticketDb(ctx);
        return { pass: r.inHall && db === 99, evidence: { ...r, db }, note: `bot em ${r.pos.x},${r.pos.y} (esperado Hall ${HALL.x}..${HALL.x + 2},${HALL.y}..${HALL.y + 2}); fala ${r.balance ?? 'nenhuma'}; banco ${db}` };
      },
    }),
    caso({
      id: 'KF-05', title: 'Portal sem entradas', type: 'controle',
      seed: (db, ch) => level(db, ch, { ticket: 0 }),
      run: async (ctx) => {
        await toCity(ctx);
        const r = await enterPortal(ctx);
        return { pass: !r.inHall, evidence: r, note: `bot em ${r.pos.x},${r.pos.y}; esperado sem teleporte` };
      },
    }),
    caso({
      id: 'KF-06', title: 'Uma entrada: a primeira passa, a segunda é negada', type: 'borda',
      seed: (db, ch) => level(db, ch, { ticket: 1 }),
      run: async (ctx) => {
        await toCity(ctx);
        const a = await enterPortal(ctx);
        await toCity(ctx);
        const b = await enterPortal(ctx);
        await ctx.relog();
        const db = await ticketDb(ctx);
        return { pass: a.inHall && !b.inHall && db === 0, evidence: { a, b, db }, note: `1ª entrada ${a.inHall ? 'ok' : 'negada'}; 2ª ${b.inHall ? 'passou' : 'negada'}; banco ${db}` };
      },
    }),
    caso({
      id: 'KF-07', title: 'Saldo persiste no logout/login', type: 'borda',
      seed: (db, ch) => level(db, ch, { ticket: 37 }),
      run: async (ctx) => {
        await ctx.relog();
        const db = await ticketDb(ctx);
        return { pass: db === 37, evidence: { db }, note: `banco kefra_ticket ${db} (semeado 37)` };
      },
    }),
    xp('XP-01', 'EXP do Troll com o Kefra vivo (E)', false),
    xp('XP-02', 'EXP do mesmo Troll com o Kefra morto (≈ 2E)', true),
  ],
};

export default quest;
