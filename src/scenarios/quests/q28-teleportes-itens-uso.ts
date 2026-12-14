// Quest 28 — Teleportes e itens de uso (docs/quests/28-teleportes-itens-uso.md, issue #31).
//
// Cada caso é um personagem novo com o item semeado pelo banco no Carry[10] (a pilha no EF_AMOUNT). TP-01..03
// e TP-07: o bot anda até o tile e manda o MSG_ReqTeleport (só header). TP-04..08 e UI-*: MSG_UseItem do
// Carry[10] onde o caso pede (cidade, campo de Armia ou o bloco com o bit 0x04 do AttributeMap). UI-03:
// MSG_SplitItem. UI-04: larga a pílula aos pés e a pega de volta (o caminho do chão da quest 07). O efeito é
// conferido no cliente (teleporte, gold, HP, nível, affects) e no banco depois do relog (pilha, gold, affects).
import type { GameClient } from '../../client/GameClient.ts';
import { dropAtFeet, pickUpNear } from '../../bot/ground.ts';
import { selfTeleportIn, walkTo } from '../../bot/movement.ts';
import { sleep } from '../../bot/util.ts';
import { CLASS_MASTER, type Db, type SeedItem } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { ITEM as PO_ITEM, LEVEL as PO_LEVEL, PILULA_BONUS } from '../../world/quests/07-pilula-orc.ts';
import {
  AFFECT_DIVINE, AFFECT_FILL, amountOf, ARMIA_FIELD, ATT4_POINT, BAR_GOLD, cheb, CITY_SPAWN, DIVINE_DAYS, EF_AMOUNT,
  ERION_SAVE, GO_NOTICE, HUNTING_ARMIA, inBox, ITEM, MAX_COIN, MSG, NOATUM_ZONE, OP_SPLIT_ITEM, otherClan, PESADELO_SAVE,
  type Pt, poeiraLevel, SCROLL_DEST, splitResult, TELEPORT,
} from '../../world/quests/28-teleportes-itens-uso.ts';
import type { CaseCtx, CaseResult, QuestSpec } from './runner.ts';

/** Slot do item semeado. */
const SLOT = 10;
const LEVEL = 100;

interface Base {
  level?: number;
  coin?: number;
  clan?: number;
  lastCity?: number;
  save?: Pt;
  classMaster?: number;
  hp?: number;
}

async function base(db: Db, ch: string, b: Base = {}): Promise<void> {
  await db.setCharacter(ch, {
    level: b.level ?? LEVEL, exp: 0, coin: b.coin ?? 1000, class_master: b.classMaster ?? CLASS_MASTER.MORTAL,
    max_hp: 2000, hp: b.hp ?? 2000, clan: b.clan ?? 0, last_city: b.lastCity ?? 0,
    ...(b.save ? { save_x: b.save.x, save_y: b.save.y } : {}),
  });
}

const stack = (index: number, amount = 1): SeedItem => ({ index, eff: amount > 1 ? [[EF_AMOUNT, amount]] : [] });

/** Personagem base com o item `index` (pilha `amount`) no Carry[SLOT]. */
const withItem = (index: number, amount = 1, b: Base = {}) => async (db: Db, ch: string) => {
  await base(db, ch, b);
  await db.putItem(ch, 'carry', SLOT, stack(index, amount));
};

const here = (c: GameClient): Pt => ({ x: c.self!.x, y: c.self!.y });
const fmtP = (p?: Pt) => (p ? `(${p.x},${p.y})` : '—');

interface Reply {
  t: string;
  from: Pt;
  teleport?: { from: Pt; to: Pt };
  notices: number[];
  texts: string[];
  /** SendItem do slot usado (index×quantidade). */
  slotSync: string[];
  coin: { before: number; after: number };
}

/** Lê o que o servidor respondeu depois de `since`. */
function reply(c: GameClient, since: number, t: string, from: Pt, coin0: number, slot = SLOT): Reply {
  const fr = c.framesSince(since);
  return {
    t,
    from,
    teleport: selfTeleportIn(c, fr),
    notices: fr.filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body)),
    texts: fr.filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body).trim()),
    slotSync: fr.filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body))
      .filter((s) => s.place === P.PLACE_CARRY && s.slot === slot).map((s) => `${s.item.index}×${P.itemAmount(s.item)}`),
    coin: { before: coin0, after: c.self!.coin },
  };
}

/** MSG_UseItem do Carry[slot] (WarpID opcional) e espera `waitMs` pela reação. */
async function use(ctx: CaseCtx, o: { slot?: number; warpId?: number; waitMs?: number } = {}): Promise<Reply> {
  const c = ctx.c;
  const slot = o.slot ?? SLOT;
  const me = c.self!;
  const from = here(c), coin0 = me.coin;
  const since = c.mark;
  const t = new Date().toISOString();
  c.send(Op.UseItem, o.warpId ? P.useItemWarp(slot, o.warpId, me.x, me.y) : P.useItem(slot, me.x, me.y));
  await sleep(o.waitMs ?? 3500);
  const r = reply(c, since, t, from, coin0, slot);
  ctx.log.info('usou item', { slot, ...r } as unknown as Record<string, unknown>);
  return r;
}

/** Anda até o tile e manda o MSG_ReqTeleport. */
async function reqTeleport(ctx: CaseCtx, tile: Pt): Promise<Reply> {
  const c = ctx.c;
  await walkTo(c, tile.x, tile.y);
  await sleep(800);
  const from = here(c), coin0 = c.self!.coin;
  const since = c.mark;
  const t = new Date().toISOString();
  c.send(Op.ReqTeleport, Buffer.alloc(0));
  await sleep(4000);
  const r = reply(c, since, t, from, coin0);
  ctx.log.info('pediu teleporte', r as unknown as Record<string, unknown>);
  return r;
}

const said = (r: Reply, text: string, goCode?: number) => r.texts.includes(text) || (goCode !== undefined && r.notices.includes(goCode));

const fmtR = (r: Reply) => `${r.t}: em ${fmtP(r.from)} ${r.teleport ? `teleportou para ${fmtP(r.teleport.to)}` : 'sem teleporte'}`
  + `${r.coin.after !== r.coin.before ? `, gold ${r.coin.before}→${r.coin.after}` : `, gold ${r.coin.before}`}`
  + `${r.notices.length ? `, MessageBoxOk [${r.notices.join(',')}]` : ''}${r.texts.length ? `, "${r.texts.join(' | ')}"` : ''}`
  + `${r.slotSync.length ? `, SendItem Carry[${SLOT}] ${r.slotSync.join(' ')}` : ''}`;

/** Pilha do Carry[slot] e o resto do personagem no banco (depois do relog). */
async function dbAfterRelog(ctx: CaseCtx, slot = SLOT) {
  await ctx.relog();
  return ctx.query(async (db, ch) => {
    const row = await db.character(ch);
    const carry = await db.items(ch, 'carry');
    const it = carry.find((x) => x.slot === slot && x.index);
    return {
      index: it?.index ?? 0, amount: amountOf(it), coin: Number(row.coin), level: Number(row.level),
      save: { x: Number(row.save_x), y: Number(row.save_y) }, carry: carry.filter((x) => x.index).map((x) => ({ slot: x.slot, index: x.index, amount: amountOf(x) })),
    };
  });
}
const fmtDb = (d: { index: number; amount: number }) => (d.index ? `${d.index}×${d.amount}` : 'vazio');

/** Anda até `to` em trechos de 40 tiles, registrando a posição; desiste em 4 min. */
async function goTo(ctx: CaseCtx, to: Pt): Promise<void> {
  const c = ctx.c;
  const deadline = Date.now() + 4 * 60_000;
  while (cheb(here(c), to) > 0) {
    const p = here(c);
    const d = cheb(p, to);
    const n = Math.min(40, d);
    const wp = { x: p.x + Math.round(((to.x - p.x) * n) / d), y: p.y + Math.round(((to.y - p.y) * n) / d) };
    await walkTo(c, wp.x, wp.y, { abort: () => Date.now() > deadline });
    await sleep(300);
    ctx.log.info('andando', { at: here(c), to, hp: c.self!.hp });
    if (Date.now() > deadline) throw new Error(`não chegou em ${fmtP(to)}: parou em ${fmtP(here(c))}`);
  }
}

/** Usa o item no lugar `at` (anda até lá antes) e confere o teleporte e a pilha no banco. */
async function useAndCheck(ctx: CaseCtx, o: {
  at?: Pt; warpId?: number; amount: number;
  expect: { dest?: (p: Pt) => boolean; refuse?: { text: string; goCode?: number }; amountAfter: number };
}): Promise<CaseResult> {
  if (o.at) await goTo(ctx, o.at);
  await sleep(500);
  const r = await use(ctx, { warpId: o.warpId });
  const d = await dbAfterRelog(ctx);
  const tpOk = o.expect.dest ? !!r.teleport && o.expect.dest(r.teleport.to) : !r.teleport;
  const msgOk = o.expect.refuse ? said(r, o.expect.refuse.text, o.expect.refuse.goCode) : true;
  const pass = tpOk && msgOk && d.amount === o.expect.amountAfter;
  return { pass, evidence: { use: r, db: d }, note: `${fmtR(r)}; banco depois do relog Carry[${SLOT}] ${o.amount}→${fmtDb(d)}` };
}

const zoneClan = (db: Db) => db.guildZoneClan(NOATUM_ZONE);

/** O servidor não deixa largar item no chão (w2pp-OpenWYD#487, decisão do dono): o caminho do chão não tem como rodar. */
const SEM_CHAO = 'sem itens no chão: o servidor recusa o DropItem por decisão do dono (w2pp-OpenWYD#487)';

const quest: QuestSpec = {
  id: '28',
  name: 'Teleportes e itens de uso',
  cases: [
    // ------------------------------------------------------------ teleportes
    {
      id: 'TP-01',
      title: 'Teleporte de Armia para Noatum cobra 700',
      type: 'feliz',
      seed: async (db, ch) => base(db, ch, { coin: 1000, clan: otherClan(await zoneClan(db)) }),
      run: async (ctx) => {
        const r = await reqTeleport(ctx, TELEPORT.armiaTile);
        const d = await dbAfterRelog(ctx);
        const pass = !!r.teleport && inBox(r.teleport.to, TELEPORT.noatum) && r.coin.after === 1000 - TELEPORT.cost && d.coin === 1000 - TELEPORT.cost;
        return { pass, evidence: { req: r, db: d }, note: `${fmtR(r)}; gold no banco ${d.coin}` };
      },
    },
    {
      id: 'TP-02',
      title: 'Teleporte com 699 de gold',
      type: 'borda',
      seed: async (db, ch) => base(db, ch, { coin: 699, clan: otherClan(await zoneClan(db)) }),
      run: async (ctx) => {
        const r = await reqTeleport(ctx, TELEPORT.armiaTile);
        const pass = !r.teleport && said(r, MSG.notEnoughMoney) && r.coin.after === 699;
        return { pass, evidence: { req: r }, note: fmtR(r) };
      },
    },
    {
      id: 'TP-03',
      title: 'Clan dono da zona 4 teleporta de graça',
      type: 'controle',
      seed: async (db, ch) => base(db, ch, { coin: 0, clan: await zoneClan(db) }),
      run: async (ctx) => {
        const clan = await ctx.query((db) => zoneClan(db));
        const r = await reqTeleport(ctx, TELEPORT.armiaTile);
        const pass = !!r.teleport && inBox(r.teleport.to, TELEPORT.noatum) && r.coin.after === 0;
        return { pass, evidence: { zoneClan: clan, req: r }, note: `guild_zone 4 clan ${clan} = clan do personagem, gold 0; ${fmtR(r)}` };
      },
    },
    {
      id: 'TP-04',
      title: 'Pergaminho do Retorno no campo',
      type: 'feliz',
      seed: withItem(ITEM.retorno, 3, { lastCity: 0 }),
      run: (ctx) => useAndCheck(ctx, { at: ARMIA_FIELD, amount: 3, expect: { dest: (p) => inBox(p, CITY_SPAWN[0]), amountAfter: 2 } }),
    },
    {
      id: 'TP-05',
      title: 'Pergaminho do Portal leva ao ponto salvo na cidade',
      type: 'feliz',
      seed: withItem(ITEM.portal, 3, { save: ERION_SAVE }),
      run: (ctx) => useAndCheck(ctx, { at: ARMIA_FIELD, amount: 3, expect: { dest: (p) => cheb(p, ERION_SAVE) <= 2, amountAfter: 2 } }),
    },
    {
      id: 'TP-06',
      title: 'Pergaminho do Portal em mapa com atributo 4',
      type: 'controle',
      timeoutMs: 8 * 60_000,
      seed: withItem(ITEM.portal, 3, { save: ERION_SAVE, lastCity: 1 }),
      run: (ctx) => useAndCheck(ctx, { at: ATT4_POINT, amount: 3, expect: { refuse: { text: MSG.cantUseHere, goCode: GO_NOTICE.cantUseHere }, amountAfter: 3 } }),
    },
    {
      id: 'TP-07',
      title: 'Portal do Vale sem a Fada do Vale',
      type: 'controle',
      seed: async (db, ch) => base(db, ch, { coin: 1000, lastCity: 1 }),
      run: async (ctx) => {
        const fairy = ctx.c.self!.equip[13]?.index ?? 0;
        const r = await reqTeleport(ctx, TELEPORT.valeTile);
        const pass = fairy !== ITEM.fadaVale && !r.teleport;
        return { pass, evidence: { fairy, req: r }, note: `Equip[13] ${fairy || 'vazio'}; ${fmtR(r)}` };
      },
    },
    {
      id: 'TP-08',
      title: 'Pergaminho do Portal com o ponto salvo no Pesadelo (9,1)',
      type: 'borda',
      seed: withItem(ITEM.portal, 3, { save: PESADELO_SAVE }),
      run: (ctx) => useAndCheck(ctx, { at: ARMIA_FIELD, amount: 3, expect: { refuse: { text: MSG.cantUseHere, goCode: GO_NOTICE.cantUseHere }, amountAfter: 3 } }),
    },

    // ------------------------------------------------------------ itens de uso
    {
      id: 'UI-01',
      title: 'Poção com HP abaixo do máximo',
      type: 'feliz',
      seed: withItem(ITEM.ultraPocao, 3, { hp: 1 }),
      run: async (ctx) => {
        const c = ctx.c;
        const hp0 = c.self!.hp, max = c.self!.maxHp;
        const since = c.mark;
        const r = await use(ctx, { waitMs: 6000 });
        const setHpMp = c.framesSince(since).filter((f) => f.header.type === Op.SetHpMp && f.body.length >= 16).map((f) => ({ hp: f.body.readInt32LE(0), reqHp: f.body.readInt32LE(8) }));
        const hp1 = c.self!.hp;
        const d = await dbAfterRelog(ctx);
        const want = Math.min(hp0 + 500, max);
        const pass = setHpMp.some((s) => s.reqHp >= want) && hp1 > hp0 && d.amount === 2;
        return {
          pass, evidence: { hp0, max, hp1, setHpMp, use: r, db: d },
          note: `${r.t}: HP ${hp0}/${max} → ${hp1} em 6 s; SetHpMp ${setHpMp.map((s) => `hp ${s.hp} req ${s.reqHp}`).join(', ') || 'nenhum'} (esperado ReqHp ≥ ${want}); banco Carry[${SLOT}] 3→${fmtDb(d)}`,
        };
      },
    },
    {
      id: 'UI-02',
      title: 'Poção com quantidade 1',
      type: 'borda',
      seed: withItem(ITEM.ultraPocao, 1, { hp: 1 }),
      run: (ctx) => useAndCheck(ctx, { amount: 1, expect: { amountAfter: 0 } }),
    },
    {
      id: 'UI-03',
      title: 'Dividir uma pilha de 10 em 7 e 3',
      type: 'feliz',
      seed: withItem(ITEM.lactolerium, 10),
      run: async (ctx) => {
        const c = ctx.c;
        const since = c.mark;
        const t = new Date().toISOString();
        c.send(OP_SPLIT_ITEM, P.splitItem(SLOT, ITEM.lactolerium, 3));
        await sleep(3000);
        const sync = c.framesSince(since).filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body))
          .filter((s) => s.place === P.PLACE_CARRY).map((s) => `${s.slot}:${s.item.index}×${P.itemAmount(s.item)}`);
        const d = await dbAfterRelog(ctx);
        const stacks = d.carry.filter((x) => x.index === ITEM.lactolerium);
        const want = splitResult(10, 3)!;
        const pass = stacks.length === 2 && stacks.find((x) => x.slot === SLOT)?.amount === want[0] && stacks.some((x) => x.slot !== SLOT && x.amount === want[1]);
        return { pass, evidence: { t, sync, stacks }, note: `${t}: MSG_SplitItem(Carry[${SLOT}] 413×10, 3); SendItem [${sync.join(' ')}]; banco depois do relog ${stacks.map((x) => `Carry[${x.slot}] ${x.index}×${x.amount}`).join(', ') || 'sem 413'}` };
      },
    },
    {
      id: 'UI-04',
      blocked: SEM_CHAO,
      title: 'Pílula Orc do chão com a flag já usada',
      type: 'borda',
      timeoutMs: 5 * 60_000,
      seed: async (db, ch) => {
        await base(db, ch, { level: PO_LEVEL });
        await db.setCharacter(ch, { pilula_orc: 1 });
        await db.putItem(ch, 'carry', SLOT, { index: PO_ITEM.pilula });
      },
      run: async (ctx) => {
        const c = ctx.c;
        const b0 = c.self!.skillBonus;
        const t = new Date().toISOString();
        if (!(await dropAtFeet(c, SLOT, ctx.log))) throw new Error('o servidor não aceitou largar a 470');
        const dest = c.freeCarrySlot();
        const pk = await pickUpNear(c, dest, { log: ctx.log, stopWhen: () => c.self!.skillBonus !== b0 });
        const r = reply(c, pk.since, t, here(c), c.self!.coin);
        const b1 = c.self!.skillBonus;
        await ctx.relog();
        const b2 = ctx.c.self!.skillBonus;
        const flag = await ctx.query(async (db, ch) => Number((await db.character(ch)).pilula_orc));
        const pass = b1 === b0 && b2 === b0 && flag === 1;
        return {
          pass, evidence: { b0, b1, b2, flag, pick: pk, reply: r },
          note: `${t}: pilula_orc 1, SkillBonus ${b0}; largou e pegou a 470 (id ${pk.groundId ?? '—'}, ${pk.cnfSlot !== undefined ? `CNFGetItem no slot ${pk.cnfSlot}` : 'sem CNFGetItem'})`
            + `${r.texts.length ? `, "${r.texts.join(' | ')}"` : ''}; SkillBonus ${b1} (+${PILULA_BONUS} seria ${b0 + PILULA_BONUS}), depois do relog ${b2}, flag ${flag}`,
        };
      },
    },
    {
      id: 'UI-05',
      title: 'Poeira de Fada ×20 abaixo do cap e no cap',
      type: 'feliz',
      timeoutMs: 6 * 60_000,
      seed: withItem(ITEM.poeiraFada, 20, { level: LEVEL }),
      run: async (ctx) => {
        const lv0 = ctx.c.self!.level;
        const t = new Date().toISOString();
        const levels: number[] = [];
        for (let i = 0; i < 20; i++) {
          await use(ctx, { waitMs: 1200 });
          levels.push(ctx.c.self!.level);
        }
        const d = await dbAfterRelog(ctx);
        // No cap: 399 + uma poeira.
        await ctx.reseed(async (db, ch) => {
          await db.setCharacter(ch, { level: 399, exp: 0 });
          await db.putItem(ch, 'carry', SLOT, stack(ITEM.poeiraFada, 2));
        });
        const cap0 = ctx.c.self!.level;
        const rc = await use(ctx);
        const cap1 = ctx.c.self!.level;
        const dc = await dbAfterRelog(ctx);
        const want = poeiraLevel(lv0, 20);
        const pass = d.level === want && d.amount === 0 && cap0 === 399 && cap1 === 399 && dc.level === 399 && dc.amount === 1;
        return {
          pass, evidence: { lv0, levels, db: d, cap: { cap0, cap1, use: rc, db: dc } },
          note: `${t}: nível ${lv0} + 20 poeiras → ${levels.join(',')}; banco nível ${d.level} (esperado ${want}), Carry[${SLOT}] ${fmtDb(d)}; `
            + `no cap: nível ${cap0} → ${cap1}, banco nível ${dc.level}, Carry[${SLOT}] 2→${fmtDb(dc)}`,
        };
      },
    },
    {
      id: 'UI-06',
      title: 'Gema Estelar em mapa com atributo 4',
      type: 'controle',
      timeoutMs: 8 * 60_000,
      seed: withItem(ITEM.gemaEstelar, 2, { save: ERION_SAVE, lastCity: 1 }),
      run: async (ctx) => {
        const res = await useAndCheck(ctx, { at: ATT4_POINT, amount: 2, expect: { refuse: { text: MSG.cantUseHere, goCode: GO_NOTICE.cantUseHere }, amountAfter: 2 } });
        const d = (res.evidence.db as { save: Pt });
        const saveKept = d.save.x === ERION_SAVE.x && d.save.y === ERION_SAVE.y;
        return { ...res, pass: res.pass && saveKept, note: `${res.note}; ponto salvo no banco ${fmtP(d.save)} (semeado ${fmtP(ERION_SAVE)})` };
      },
    },
    {
      id: 'UI-07',
      title: 'Barra de Prata 100Mi com gold 0',
      type: 'feliz',
      seed: withItem(ITEM.barra100Mi, 1, { coin: 0 }),
      run: async (ctx) => {
        const r = await use(ctx);
        const d = await dbAfterRelog(ctx);
        const gold = BAR_GOLD[ITEM.barra100Mi];
        const pass = r.coin.after === gold && d.coin === gold && d.amount === 0;
        return { pass, evidence: { use: r, db: d }, note: `${fmtR(r)}; banco gold ${d.coin}, Carry[${SLOT}] ${fmtDb(d)}` };
      },
    },
    {
      id: 'UI-08',
      title: 'Barra de 1Bi com 1,5Bi de gold',
      type: 'borda',
      seed: withItem(ITEM.barra1Bi, 1, { coin: 1_500_000_000 }),
      run: async (ctx) => {
        const r = await use(ctx);
        const d = await dbAfterRelog(ctx);
        // Legado: recusa sem gastar (_NN_Cant_get_more_than_2G); nunca passa de 2G.
        const refused = d.coin === 1_500_000_000 && d.amount === 1;
        const pass = d.coin <= MAX_COIN && refused;
        const how = refused ? 'recusou' : d.coin === MAX_COIN ? 'saturou em 2G' : `gold ${d.coin}`;
        return { pass, evidence: { use: r, db: d, how }, note: `${fmtR(r)}; ${how}; banco gold ${d.coin}, Carry[${SLOT}] ${fmtDb(d)}` };
      },
    },
    {
      id: 'UI-09',
      title: 'Pergaminho do Vale do Deserto',
      type: 'feliz',
      seed: withItem(ITEM.valeDeserto),
      run: (ctx) => useAndCheck(ctx, { amount: 1, expect: { dest: (p) => inBox(p, SCROLL_DEST.valeDeserto), amountAfter: 0 } }),
    },
    {
      id: 'UI-10',
      title: 'Pergaminho do Vale Congelado',
      type: 'feliz',
      seed: withItem(ITEM.valeCongelado),
      run: (ctx) => useAndCheck(ctx, { amount: 1, expect: { dest: (p) => inBox(p, SCROLL_DEST.valeCongelado), amountAfter: 0 } }),
    },
    {
      id: 'UI-11',
      title: 'Fama da Guild sem ser líder',
      type: 'controle',
      seed: withItem(ITEM.famaGuild),
      run: async (ctx) => {
        const res = await useAndCheck(ctx, { amount: 1, expect: { amountAfter: 1 } });
        const r = res.evidence.use as Reply;
        const legacyText = r.texts.includes(MSG.guildLeaderOnly);
        return { ...res, note: `${res.note}; ${legacyText ? 'com o texto do legado' : `sem o texto do legado ("${MSG.guildLeaderOnly}")`}` };
      },
    },
    {
      id: 'UI-12',
      title: 'Selo das Almas num Celestial (não Sub)',
      type: 'controle',
      seed: withItem(ITEM.seloAlmas, 1, { classMaster: CLASS_MASTER.CELESTIAL, level: 10 }),
      run: (ctx) => useAndCheck(ctx, { amount: 1, expect: { refuse: { text: MSG.god2CharOnly }, amountAfter: 1 } }),
    },
    {
      id: 'UI-13',
      title: 'Panqueca de 7 dias vence em 8',
      type: 'borda',
      seed: withItem(ITEM.panqueca7),
      run: async (ctx) => {
        const t = Date.now();
        const r = await use(ctx);
        const live = ctx.c.self!.affects.some((a) => a.type === AFFECT_DIVINE);
        const d = await dbAfterRelog(ctx);
        const aff = await ctx.query((db, ch) => db.affects(ch));
        const div = aff.find((a) => a.type === AFFECT_DIVINE);
        const days = DIVINE_DAYS[ITEM.panqueca7];
        const want = Math.floor(t / 1000) + days * 86400;
        const pass = live && !!div && Math.abs(div.time - want) <= 300 && d.amount === 0;
        return {
          pass, evidence: { use: r, live, affects: aff, db: d },
          note: `${fmtR(r)}; affect 34 no cliente: ${live ? 'sim' : 'não'}; banco depois do relog: DivineEnd ${div ? new Date(div.time * 1000).toISOString() : 'sem affect 34'} (esperado ${new Date(want * 1000).toISOString()}), Carry[${SLOT}] ${fmtDb(d)}`,
        };
      },
    },
    {
      id: 'UI-14',
      title: 'Chocolate com os 32 slots de affect ocupados',
      type: 'borda',
      seed: async (db, ch) => {
        await withItem(ITEM.chocolate, 3)(db, ch);
        await db.setAffects(ch, AFFECT_FILL.map((type) => ({ type, level: 1, time: 4500 })));
      },
      run: async (ctx) => {
        const busy = ctx.c.self!.affects.filter((a) => a.type).length;
        const r = await use(ctx);
        // O port não pode cair: o relog tem de funcionar e a pilha não pode duplicar.
        const d = await dbAfterRelog(ctx);
        const aff = await ctx.query((db, ch) => db.affects(ch));
        const pass = d.amount === 3 || d.amount === 2;
        const how = d.amount === 3 ? 'recusou (pilha 3)' : 'consumiu (pilha 2)';
        return {
          pass, evidence: { busy, use: r, db: d, affects: aff.length },
          note: `${fmtR(r)}; ${busy} affects no cliente antes; sessão sobreviveu e o relog entrou; ${how}; ${aff.length} affects no banco`,
        };
      },
    },
    {
      id: 'UI-15',
      title: 'Contrato de outro reino',
      type: 'controle',
      seed: withItem(ITEM.contratoCavaleiro, 1, { clan: 8 }),
      run: (ctx) => useAndCheck(ctx, { amount: 1, expect: { refuse: { text: MSG.onlySameKingdom }, amountAfter: 1 } }),
    },
    {
      id: 'UI-16',
      title: 'Pedido de Caça 3432 (WarpID 1)',
      type: 'feliz',
      seed: withItem(ITEM.pedidoCacaArmia, 3),
      run: (ctx) => useAndCheck(ctx, { warpId: 1, amount: 3, expect: { dest: (p) => cheb(p, HUNTING_ARMIA[0]) <= 3, amountAfter: 2 } }),
    },
    {
      id: 'UI-17',
      title: 'Fogos de artifício',
      type: 'feliz',
      seed: withItem(ITEM.fogos, 10),
      run: (ctx) => useAndCheck(ctx, { amount: 10, expect: { amountAfter: 9 } }),
    },
  ],
};

export default quest;
