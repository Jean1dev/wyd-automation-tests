// Quest 20 — Dragões e trocas (docs/quests/20-dragoes-trocas.md): Dragão de Azran (Griupan), Dragão Dourado
// (encanto de arma), Guarda Real de evento (Bolsa da Sorte) e Jeffi sem Círculo (Ori/Lac). Cada caso é um
// personagem novo semeado pelo banco; o bot anda até o NPC, manda o MSG_Quest e confere a fala, o gold e o
// inventário/equipamento na hora (cliente) e, nos felizes, no banco depois do relog.
//
// Sem rota de bot (⏸️): DD-04 (mapa de tesouro) e DD-05 (+trsource/+trrate são comandos de GM).
import type { GameClient } from '../../client/GameClient.ts';
import { walkPath, walkTo } from '../../bot/movement.ts';
import { type NpcSpec, type QuestTalk, talkQuest } from '../../bot/npc.ts';
import { griffTravel, isInArmia, returnToArmia } from '../../bot/travel.ts';
import { dist, sleep } from '../../bot/util.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { CLASS_MASTER, type Db } from '../../db/seed.ts';
import { ROUTE_TO_AZRAN, GRIFF_WARP } from '../../world/quests/08-circulo-divino.ts';
import { AZRAN_GOLD, EF_AMOUNT, EF_SANC, EQUIP_ARMA, ITEM, JEFFI_GOLD, MAT_QTY, NPC, SAY } from '../../world/quests/20-dragoes-trocas.ts';
import { bonusEffs, carryOf, effValue, equipOf, type SlotItem } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestCase, QuestSpec } from './runner.ts';

// ---------------------------------------------------------------- estado e ações

interface Snap {
  coin: number;
  carry: SlotItem[];
  equip: SlotItem[];
}

const snap = (c: GameClient): Snap => ({ coin: c.self!.coin, carry: carryOf(c), equip: equipOf(c) });

/** Quantidade de `index` no inventário contando a pilha (EF_AMOUNT) como o legado (`Combine`). */
const units = (s: SlotItem[], index: number) => s.filter((x) => x.index === index).reduce((n, x) => n + (effValue(x, EF_AMOUNT) || 1), 0);
/** Quantidade de slots com `index` (o Dragão de Azran conta por slot). */
const slots = (s: SlotItem[], index: number) => s.filter((x) => x.index === index).length;

async function goTo(ctx: CaseCtx, npc: NpcSpec, azran: boolean): Promise<void> {
  const c = ctx.c;
  const me = c.self!;
  if (!azran) {
    if (!isInArmia(me.x, me.y)) await returnToArmia(c, ctx.log);
    return;
  }
  if (dist(me.x, me.y, npc.pos.x, npc.pos.y) > 60) {
    if (!isInArmia(me.x, me.y)) await returnToArmia(c, ctx.log);
    await griffTravel(c, ctx.log, GRIFF_WARP.jardimDosDeuses);
    await walkPath(c, [...ROUTE_TO_AZRAN], { abort: () => me.hp <= 0 });
    if (me.hp <= 0) throw new Error(`morreu no caminho do ${npc.name}`);
  }
  await walkTo(c, npc.stand.x, npc.stand.y);
}

interface Click {
  talk: QuestTalk;
  before: Snap;
  after: Snap;
}

async function click(ctx: CaseCtx, npc: NpcSpec, azran = false): Promise<Click> {
  await goTo(ctx, npc, azran);
  const before = snap(ctx.c);
  const talk = await talkQuest(ctx.c, ctx.log, npc, 2500);
  await sleep(1000);
  return { talk, before, after: snap(ctx.c) };
}

const said = (k: Click, re: RegExp) => k.talk.texts.some((t) => re.test(t));
const answer = (k: Click) => (k.talk.texts.length ? `"${k.talk.texts.join(' | ')}"` : k.talk.notices.length ? `notices ${k.talk.notices.join(',')}` : 'sem resposta');
const unchanged = (k: Click) => k.before.coin === k.after.coin && JSON.stringify(k.before.carry) === JSON.stringify(k.after.carry)
  && JSON.stringify(k.before.equip) === JSON.stringify(k.after.equip);
const brief = (s: Snap) => ({ coin: s.coin, carry: s.carry.map((x) => `${x.slot}:${x.index}${effValue(x, EF_AMOUNT) ? `x${effValue(x, EF_AMOUNT)}` : ''}`), equip: s.equip.map((x) => `${x.slot}:${x.index}`) });
const result = (k: Click, pass: boolean, extra: Record<string, unknown> = {}): CaseResult => ({
  pass,
  evidence: { t: k.talk.t, texts: k.talk.texts, notices: k.talk.notices, before: brief(k.before), after: brief(k.after), ...extra },
  note: `${k.talk.t.slice(11, 19)}: ${answer(k)}; gold ${k.before.coin}→${k.after.coin}`,
});

// ---------------------------------------------------------------- sementes

const level = async (db: Db, ch: string, coin: number) =>
  db.setCharacter(ch, { level: 99, exp: 0, coin, class_master: CLASS_MASTER.MORTAL, max_hp: 3000, hp: 3000 });

/** Materiais do Griupan, um por slot, a partir do slot 0; `skip` tira o material daquele índice (0..4). */
async function seedMats(db: Db, ch: string, o: { skip?: number; extra1721?: number; stacked1721?: boolean } = {}): Promise<void> {
  let slot = 0;
  for (let m = 0; m < 5; m++) {
    if (m === o.skip) continue;
    if (m === 0 && o.stacked1721) { await db.putItem(ch, 'carry', slot++, { index: ITEM.mat[0], eff: [[EF_AMOUNT, MAT_QTY[0]]] }); continue; }
    const n = MAT_QTY[m] + (m === 0 ? (o.extra1721 ?? 0) : 0);
    for (let i = 0; i < n; i++) await db.putItem(ch, 'carry', slot++, { index: ITEM.mat[m] });
  }
}

const seedCristais = async (db: Db, ch: string) => {
  for (let i = 0; i < 7; i++) await db.putItem(ch, 'carry', i, { index: ITEM.cristais[i] });
};

// ---------------------------------------------------------------- casos

const azranCase = (id: string, title: string, type: QuestCase['type'], coin: number, mats: Parameters<typeof seedMats>[2], check: (k: Click) => CaseResult): QuestCase => ({
  id, title, type,
  seed: async (db, ch) => { await level(db, ch, coin); await seedMats(db, ch, mats); },
  run: async (ctx) => check(await click(ctx, NPC.dragaoAzran, true)),
});

const NPC_AUSENTE = process.env.WYD_ASSUME_534 === '1' ? undefined : 'ausente no servidor: Jeffi/Guarda_da_Sorte não aparecem para o cliente (w2pp-OpenWYD#534); rode de novo depois do deploy';
const AZ_FULL = 2_000_000;

const quest: QuestSpec = {
  id: '20',
  name: 'Dragões e trocas',
  cases: [
    azranCase('AZ-01', 'Griupan: 2M e 18 materiais', 'feliz', AZ_FULL, {}, (k) => {
      const g = k.after.carry.find((x) => x.index === ITEM.griupan);
      const sanc = effValue(g, EF_SANC);
      const matsLeft = ITEM.mat.map((i) => slots(k.after.carry, i));
      const pass = k.after.coin === k.before.coin - AZRAN_GOLD && !!g && sanc >= 0 && sanc <= 3 && matsLeft.every((n) => n === 0) && said(k, SAY.azranOk);
      return result(k, pass, { griupan: g, sanc, matsLeft });
    }),
    azranCase('AZ-02', 'Griupan com 11 Bolas de Neve: consome 10, sobra 1', 'borda', AZ_FULL, { extra1721: 1 }, (k) => {
      const left = slots(k.after.carry, ITEM.mat[0]);
      const pass = k.after.coin === k.before.coin - AZRAN_GOLD && left === 1 && slots(k.after.carry, ITEM.griupan) === 1;
      return result(k, pass, { bolasRestantes: left });
    }),
    azranCase('AZ-03', 'Bolas de Neve empilhadas num slot: conta por slot', 'borda', AZ_FULL, { stacked1721: true }, (k) => {
      const pass = said(k, SAY.need5) && unchanged(k);
      return result(k, pass);
    }),
    azranCase('AZ-04', 'Falta o Chapéu 1724', 'controle', AZ_FULL, { skip: 3 }, (k) => result(k, said(k, SAY.need5) && unchanged(k))),
    azranCase('AZ-05', '1.999.999 de gold', 'controle', AZ_FULL - 1, {}, (k) => result(k, said(k, SAY.need2M) && unchanged(k))),

    {
      id: 'DD-01', title: 'Encanto de arma com os 7 cristais', type: 'feliz',
      seed: async (db, ch) => {
        await level(db, ch, 0);
        await seedCristais(db, ch);
        await db.putItem(ch, 'equip', EQUIP_ARMA, { index: ITEM.arma, eff: [[2, 1]] });
      },
      run: async (ctx) => {
        const k = await click(ctx, NPC.dragaoDourado);
        const w0 = k.before.equip.find((x) => x.slot === EQUIP_ARMA);
        const w1 = k.after.equip.find((x) => x.slot === EQUIP_ARMA);
        const crLeft = ITEM.cristais.filter((i) => slots(k.after.carry, i) > 0);
        const changed = JSON.stringify(w0?.eff) !== JSON.stringify(w1?.eff);
        const pass = !!w1 && w1.index === ITEM.arma && changed && bonusEffs(w1).length > 0 && crLeft.length === 0 && effValue(w1, EF_SANC) === 0;
        return result(k, pass, { w0, w1, crLeft });
      },
    },
    {
      id: 'DD-02', title: 'Arma +1 não é encantada', type: 'controle',
      seed: async (db, ch) => {
        await level(db, ch, 0);
        await seedCristais(db, ch);
        await db.putItem(ch, 'equip', EQUIP_ARMA, { index: ITEM.arma, eff: [[EF_SANC, 1]] });
      },
      run: async (ctx) => { const k = await click(ctx, NPC.dragaoDourado); return result(k, said(k, SAY.onlyNormal) && unchanged(k)); },
    },
    {
      id: 'DD-03', title: 'Sem arma equipada', type: 'controle',
      seed: async (db, ch) => { await level(db, ch, 0); await seedCristais(db, ch); },
      // o personagem novo chega ao mundo com uma arma no Equip[6] mesmo sem ela no banco (causa não investigada); o bot a guarda no inventário
      run: async (ctx) => {
        if (ctx.c.self!.equip[EQUIP_ARMA]?.index) {
          ctx.c.send(Op.TradingItem, P.tradingItem({ place: P.PLACE_EQUIP, slot: EQUIP_ARMA }, { place: P.PLACE_CARRY, slot: 20 }));
          await sleep(2000);
        }
        const k = await click(ctx, NPC.dragaoDourado); return result(k, said(k, SAY.equipWeapon) && unchanged(k)); },
    },
    {
      id: 'DD-04', title: 'Mapa de tesouro com g_pTreasure vazio', type: 'controle',
      blocked: 'depende de um mapa de tesouro (CombineTreasureMap, Server.cpp:9337) que o banco não consegue montar sem o item certo; sem rota de bot até a issue #36',
    },
    {
      id: 'DD-05', title: 'Tesouro com +trsource/+trrate (Rate[1] pelo índice do slot)', type: 'borda',
      blocked: '+trsource/+trrate são comandos de GM; entra nos casos de GM/estado global (issue #36)',
    },

    {
      id: 'GR-01', blocked: NPC_AUSENTE, title: '28× Bolsa da Sorte: 4007 só com 1 ou 3, nunca 2', type: 'borda',
      timeoutMs: 15 * 60_000,
      seed: async (db, ch) => { await level(db, ch, 0); for (let i = 0; i < 28; i++) await db.putItem(ch, 'carry', i, { index: ITEM.bolsaDaSorte }); },
      run: async (ctx) => {
        await goTo(ctx, NPC.guardaSorte, false);
        const deltas: number[] = [];
        for (let i = 0; i < 28; i++) {
          const before = units(carryOf(ctx.c), ITEM.premioBolsa);
          await talkQuest(ctx.c, ctx.log, NPC.guardaSorte, 1200);
          await sleep(300);
          deltas.push(units(carryOf(ctx.c), ITEM.premioBolsa) - before);
        }
        const count = (v: number) => deltas.filter((d) => d === v).length;
        const left = units(carryOf(ctx.c), ITEM.bolsaDaSorte);
        const pass = count(2) === 0 && count(1) > 0 && count(3) > 0 && count(1) + count(3) === deltas.length - count(0) && left === 0;
        return {
          pass,
          evidence: { deltas, um: count(1), dois: count(2), tres: count(3), semTroca: count(0), bolsasRestantes: left },
          note: `${new Date().toISOString().slice(11, 19)}: ${deltas.length} cliques: 1×${count(1)}, 2×${count(2)}, 3×${count(3)}, sem troca ${count(0)}; bolsas restantes ${left}`,
        };
      },
    },
    {
      id: 'GR-02', blocked: NPC_AUSENTE, title: 'Sem a Bolsa da Sorte', type: 'controle',
      seed: async (db, ch) => level(db, ch, 0),
      run: async (ctx) => { const k = await click(ctx, NPC.guardaSorte); return result(k, said(k, SAY.bring) && unchanged(k)); },
    },

    {
      id: 'JF-01', blocked: NPC_AUSENTE, title: 'Jeffi: 10 Restos de Ori viram 1 Poeira', type: 'feliz',
      seed: async (db, ch) => { await level(db, ch, JEFFI_GOLD); for (let i = 0; i < 10; i++) await db.putItem(ch, 'carry', i, { index: ITEM.restoOri }); },
      run: async (ctx) => {
        const k = await click(ctx, NPC.jeffi, true);
        const pass = k.after.coin === k.before.coin - JEFFI_GOLD && units(k.after.carry, ITEM.poeiraOri) === 1 && units(k.after.carry, ITEM.restoOri) === 0 && said(k, SAY.processing);
        return result(k, pass);
      },
    },
    {
      id: 'JF-02', blocked: NPC_AUSENTE, title: '20 Ori + 10 Lac: 2 + 1 poeiras e só 1M', type: 'borda',
      seed: async (db, ch) => {
        await level(db, ch, JEFFI_GOLD);
        for (let i = 0; i < 20; i++) await db.putItem(ch, 'carry', i, { index: ITEM.restoOri });
        for (let i = 0; i < 10; i++) await db.putItem(ch, 'carry', 20 + i, { index: ITEM.restoLac });
      },
      run: async (ctx) => {
        const k = await click(ctx, NPC.jeffi, true);
        const pass = k.after.coin === k.before.coin - JEFFI_GOLD && units(k.after.carry, ITEM.poeiraOri) === 2 && units(k.after.carry, ITEM.poeiraLac) === 1;
        return result(k, pass, { ori: units(k.after.carry, ITEM.poeiraOri), lac: units(k.after.carry, ITEM.poeiraLac) });
      },
    },
    {
      id: 'JF-03', blocked: NPC_AUSENTE, title: '9 Restos de Ori', type: 'controle',
      seed: async (db, ch) => { await level(db, ch, JEFFI_GOLD); for (let i = 0; i < 9; i++) await db.putItem(ch, 'carry', i, { index: ITEM.restoOri }); },
      run: async (ctx) => { const k = await click(ctx, NPC.jeffi, true); return result(k, said(k, SAY.need10) && unchanged(k)); },
    },
    {
      id: 'JF-04', blocked: NPC_AUSENTE, title: '10 Restos de Ori e 999.999 de gold', type: 'controle',
      seed: async (db, ch) => { await level(db, ch, JEFFI_GOLD - 1); for (let i = 0; i < 10; i++) await db.putItem(ch, 'carry', i, { index: ITEM.restoOri }); },
      run: async (ctx) => { const k = await click(ctx, NPC.jeffi, true); return result(k, said(k, SAY.need1M) && unchanged(k)); },
    },
    {
      id: 'JF-05', blocked: NPC_AUSENTE, title: 'Pilha de Ori com EF_AMOUNT 10 conta como 10', type: 'borda',
      seed: async (db, ch) => { await level(db, ch, JEFFI_GOLD); await db.putItem(ch, 'carry', 0, { index: ITEM.restoOri, eff: [[EF_AMOUNT, 10]] }); },
      run: async (ctx) => {
        const k = await click(ctx, NPC.jeffi, true);
        const pass = k.after.coin === k.before.coin - JEFFI_GOLD && units(k.after.carry, ITEM.poeiraOri) === 1 && units(k.after.carry, ITEM.restoOri) === 0;
        return result(k, pass);
      },
    },
  ],
};

export default quest;
