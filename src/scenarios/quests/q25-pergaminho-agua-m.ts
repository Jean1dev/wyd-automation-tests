// Quest 25 — Pergaminho da Água M (docs/quests/25-pergaminho-agua-m.md).
//
// Cada caso é um personagem novo (nível 399, forte o bastante para aguentar a sala) com os pergaminhos semeados no
// inventário pelo banco. O bot vai à entrada pelo /agua (o Go deixa em (1966,1770)) e anda até (1965,1773), dentro do
// quadrado 4×4 da entrada. O uso é um MSG_UseItem do slot; o caso lê o teleporte (MSG_Action Effect 1), o
// _MSG_StartTime, os textos (MessagePanel/MessageChat), o SendItem do slot e os CreateMob que nascem na sala.
// Salas ocupadas por um caso anterior (o timer do Go segue depois do logout) são esperadas com novas tentativas.
import type { GameClient } from '../../client/GameClient.ts';
import { fight } from '../../bot/combat.ts';
import { isSelfTeleport, selfTeleportIn, walkTo } from '../../bot/movement.ts';
import { sleep } from '../../bot/util.ts';
import type { Db } from '../../db/seed.ts';
import { MAX_USER, Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import {
  bossDistributionOk, type BossGen, classifyBoss, ENTRANCE, inEntrance, inRoom, ITEM, normName, RETURN, ROOM, ROOM_MOB,
  START_TIME, START_TIME_CLEARED, TEXT, tiles,
} from '../../world/quests/25-pergaminho-agua-m.ts';
import { makeParty, secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestSpec } from './runner.ts';

const MIN = 60_000;
const SLOT = 0;

// ---------------------------------------------------------------- semente

/** Nível 399 com HP alto (max_hp é o BaseMaxHP; o Go não o recalcula pelo nível) e os itens nos slots 0.. */
async function seedChar(db: Db, name: string, items: number[], weapon = false): Promise<void> {
  await db.setCharacter(name, {
    level: 399, exp: 0, str: 2000, dex: 600, con: 1200, int: 50, max_hp: 40000, hp: 40000, max_mp: 2000, mp: 2000, coin: 1000, clan: 0,
  });
  for (let i = 0; i < items.length; i++) await db.putItem(name, 'carry', i, { index: items[i] });
  // Hrotti(Anct) +9 (EF_DAMAGE 1154): para tentar limpar a sala no AQ-05.
  if (weapon) await db.putItem(name, 'equip', 6, { index: 3765, eff: [[43, 9]] });
}

const seedWith = (items: number[], weapon = false) => (db: Db, ch: string) => seedChar(db, ch, items, weapon);

// ---------------------------------------------------------------- uso

interface Use {
  t: string;
  slot: number;
  item: number;
  from: { x: number; y: number };
  to?: { x: number; y: number };
  startTime: number[];
  texts: { op: string; text: string }[];
  notices: number[];
  sendItem: string[];
  /** Item no slot depois do uso (0 = consumido). */
  after: number;
  /** Mobs (id ≥ MAX_USER) que apareceram depois do uso. */
  mobs: { id: number; name: string; x: number; y: number }[];
}

const pos = (c: GameClient) => ({ x: c.self!.x, y: c.self!.y });

function textsOf(c: GameClient, since: number) {
  return c.framesSince(since).filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat)
    .map((f) => ({ op: f.header.type === Op.MessagePanel ? 'panel' : 'chat', text: P.parseText(f.body) }));
}

/** Manda o MSG_UseItem do slot e junta o que voltou em `waitMs` (mais 2,5 s para os CreateMob da sala). */
async function useScroll(c: GameClient, slot: number, waitMs = 4000): Promise<Use> {
  const item = c.self!.carry[slot]?.index ?? 0;
  const from = pos(c);
  const since = c.mark;
  const t = new Date().toISOString();
  c.send(Op.UseItem, P.useItem(slot));
  try {
    await c.waitFor((f) => isSelfTeleport(c, f) || f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat || f.header.type === Op.MessageBoxOk,
      { timeoutMs: waitMs, since, what: 'resposta do pergaminho' });
  } catch { /* calado */ }
  await sleep(2500);
  const frames = c.framesSince(since);
  const seen = new Map<number, { id: number; name: string; x: number; y: number }>();
  for (const f of frames) {
    if (f.header.type !== Op.CreateMob || f.body.length < 152) continue;
    const m = P.parseCreateMob(f.body);
    if (m.id >= MAX_USER && m.merchant === 0) seen.set(m.id, { id: m.id, name: m.name, x: m.x, y: m.y });
  }
  return {
    t, slot, item, from,
    to: selfTeleportIn(c, frames)?.to,
    startTime: frames.filter((f) => f.header.type === Op.StartTime).map((f) => P.parseStandardParm(f.body)),
    texts: textsOf(c, since),
    notices: frames.filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body)),
    sendItem: frames.filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body))
      .filter((x) => x.place === P.PLACE_CARRY && x.slot === slot).map((x) => `${x.slot}:${x.item.index}`),
    after: c.self!.carry[slot]?.index ?? 0,
    mobs: [...seen.values()],
  };
}

const fmtUse = (u: Use) =>
  `${u.t}: UseItem ${u.item} (slot ${u.slot}) em (${u.from.x},${u.from.y}) → ` +
  `${u.to ? `teleporte para (${u.to.x},${u.to.y})` : 'sem teleporte'}; StartTime [${u.startTime.join(' ')}]; ` +
  `textos ${JSON.stringify(u.texts.map((x) => `${x.op}:${x.text}`))}${u.notices.length ? `; MessageBoxOk [${u.notices.join(' ')}]` : ''}; ` +
  `SendItem [${u.sendItem.join(' ')}]; slot depois ${u.after || 'vazio'}; ${u.mobs.length} mobs novos`;

/** Sala ocupada (por outro caso ou pelo timer que segue depois do logout): refusa sem teleporte com texto de ocupação. */
const busy = (u: Use) => !u.to && u.texts.some((x) => /em uso|nesta sala|realizando esta quest/i.test(x.text));

/** Usa o pergaminho do slot e, se a sala estiver ocupada, espera e tenta de novo (até `maxWaitMs`). */
async function useWhenFree(ctx: CaseCtx, slot: number, maxWaitMs = 3 * MIN): Promise<{ use: Use; tries: number }> {
  const deadline = Date.now() + maxWaitMs;
  for (let tries = 1; ; tries++) {
    await toEntrance(ctx.c);
    const use = await useScroll(ctx.c, slot);
    ctx.log.info('uso do pergaminho', { tries, ...use } as unknown as Record<string, unknown>);
    if (!busy(use) || Date.now() > deadline) return { use, tries };
    await sleep(15_000);
  }
}

/** /agua (o Go deixa em (1966,1770)) e anda até (1965,1773), dentro do quadrado da entrada. */
async function toEntrance(c: GameClient): Promise<void> {
  const me = c.self!;
  if (inEntrance(me.x, me.y)) return;
  if (tiles(me, ENTRANCE) > 12) {
    const since = c.mark;
    c.send(Op.MessageWhisper, P.whisper('agua'));
    await c.waitFor((f) => isSelfTeleport(c, f), { timeoutMs: 8000, since, what: '/agua' });
    await sleep(1500);
  }
  await walkTo(c, ENTRANCE.x, ENTRANCE.y);
  await sleep(800);
  if (!inEntrance(me.x, me.y)) throw new Error(`o bot não chegou à entrada: (${me.x},${me.y})`);
}

/** Espera o teleporte forçado do próprio personagem (o fim do timer). */
async function waitReturn(c: GameClient, sinceMs: number, timeoutMs: number) {
  const since = c.mark;
  try {
    const f = await c.waitFor((x) => isSelfTeleport(c, x), { timeoutMs, since, what: 'fim do timer da sala' });
    const a = P.parseAction(f.body);
    await sleep(1000);
    return { to: { x: a.targetX, y: a.targetY }, at: new Date(f.at).toISOString(), afterS: Math.round((f.at - sinceMs) / 100) / 10, startTime: c.framesSince(since).filter((x) => x.header.type === Op.StartTime).map((x) => P.parseStandardParm(x.body)) };
  } catch {
    return undefined;
  }
}

/** Controle: recusado sem teleporte, o item continua no slot e o texto do legado chega. */
function refused(u: Use, want: string, item: number, extra = ''): CaseResult {
  const kept = u.after === item;
  const text = u.texts.find((x) => x.text === want);
  const pass = !u.to && kept && !!text;
  return {
    pass,
    evidence: { use: u },
    note: `esperado (legado): "${want}" (MessagePanel), sem teleporte, item ${item} devolvido (SendItem). Visto: ${fmtUse(u)}${extra}`,
  };
}

// ---------------------------------------------------------------- casos

const quest: QuestSpec = {
  id: '25',
  name: 'Pergaminho da Água M',
  cases: [
    {
      id: 'AQ-01',
      title: 'Líder solo entra na sala 1',
      type: 'feliz',
      seed: seedWith([ITEM.lv1]),
      run: async (ctx) => {
        const { use: u, tries } = await useWhenFree(ctx, SLOT);
        const room = ROOM[0];
        const mobs = u.mobs.filter((m) => inRoom(0, m.x, m.y) && normName(m.name) === normName(ROOM_MOB[0]));
        const why: string[] = [];
        if (!u.to || tiles(u.to, room) > 2) why.push(`teleporte ${u.to ? `(${u.to.x},${u.to.y})` : 'ausente'} ≠ (${room.x},${room.y})`);
        if (!u.startTime.includes(START_TIME.room)) why.push(`StartTime ≠ ${START_TIME.room}`);
        if (mobs.length < 2) why.push(`${mobs.length} ${ROOM_MOB[0]} na sala (esperado ≥ 2: duas GenerateMob)`);
        if (u.after) why.push('pergaminho não foi consumido');
        return {
          pass: !why.length,
          evidence: { use: u, tries, roomMobs: mobs.length },
          note: `${tries > 1 ? `${tries} tentativas (sala ocupada); ` : ''}${fmtUse(u)}; ${mobs.length} ${ROOM_MOB[0]} na sala${why.length ? `. Falhou: ${why.join('; ')}` : ''}`,
        };
      },
    },
    {
      id: 'AQ-02',
      title: 'Membro não-líder usa o pergaminho',
      type: 'controle',
      timeoutMs: 6 * MIN,
      seed: seedWith([]),
      run: async (ctx) => {
        const b = await secondChar(ctx, (db, n) => seedChar(db, n, [ITEM.lv1]));
        try {
          const party = await makeParty(ctx.c, b.c);
          ctx.log.info('grupo', party as unknown as Record<string, unknown>);
          if (!party.formed) throw new Error(`o grupo não se formou (${party.frames.join(' ')})`);
          await toEntrance(b.c);
          const u = await useScroll(b.c, SLOT);
          return refused(u, TEXT.partyLeaderOnly, ITEM.lv1, `; grupo formado (${ctx.char} líder, ${b.name} membro)`);
        } finally {
          b.c.close();
        }
      },
    },
    {
      id: 'AQ-03',
      title: 'Sala ocupada por outro jogador',
      type: 'borda',
      timeoutMs: 8 * MIN,
      seed: seedWith([ITEM.lv3]),
      run: async (ctx) => {
        const b = await secondChar(ctx, (db, n) => seedChar(db, n, [ITEM.lv3]));
        try {
          await toEntrance(b.c);
          const { use: a, tries } = await useWhenFree(ctx, SLOT);
          if (!a.to || !inRoom(2, a.to.x, a.to.y)) throw new Error(`A não entrou na sala 3: ${fmtUse(a)}`);
          const u = await useScroll(b.c, SLOT);
          return refused(u, TEXT.someoneOnQuest, ITEM.lv3, `; A (${ctx.char}) entrou na sala 3 em ${a.t} (${tries} tentativa(s)), B (${b.name}) usou da entrada`);
        } finally {
          b.c.close();
        }
      },
    },
    {
      id: 'AQ-04',
      title: 'Longe da entrada e das salas',
      type: 'controle',
      seed: seedWith([ITEM.lv1]),
      run: async (ctx) => {
        const u = await useScroll(ctx.c, SLOT);
        return refused(u, TEXT.cantUseHere, ITEM.lv1);
      },
    },
    {
      id: 'AQ-05',
      title: 'Limpar a sala reduz o timer',
      type: 'feliz',
      timeoutMs: 8 * MIN,
      seed: seedWith([ITEM.lv1], true),
      run: async (ctx) => {
        const c = ctx.c;
        const { use: u, tries } = await useWhenFree(ctx, SLOT);
        if (!u.to || !inRoom(0, u.to.x, u.to.y)) throw new Error(`não entrou na sala 1: ${fmtUse(u)}`);
        const since = c.mark;
        const t0 = Date.now();
        const spawned = new Set(u.mobs.filter((m) => inRoom(0, m.x, m.y)).map((m) => m.id));
        let kills = 0, swings = 0, hits = 0;
        const reduced = () => c.framesSince(since).some((f) => f.header.type === Op.StartTime && P.parseStandardParm(f.body) <= START_TIME_CLEARED.room);
        const left = () => !inRoom(0, c.self!.x, c.self!.y);
        while (Date.now() - t0 < 130_000 && !reduced() && !left() && c.self!.hp > 0) {
          const me = c.self!;
          const target = c.liveMobs().filter((m) => inRoom(0, m.x, m.y)).sort((a, b) => tiles(me, a) - tiles(me, b))[0];
          if (!target) { await sleep(500); continue; }
          const r = await fight(c, target, { minHpRatio: 0, maxSwings: 12 });
          swings += r.swings; hits += r.hits;
          if (r.result === 'killed') kills++;
        }
        const st = c.framesSince(since).filter((f) => f.header.type === Op.StartTime).map((f) => P.parseStandardParm(f.body));
        const reward = c.self!.carry.some((it) => it?.index === ITEM.lv2);
        const pass = st.some((x) => x <= START_TIME_CLEARED.room);
        return {
          pass,
          evidence: { use: u, tries, spawned: spawned.size, kills, swings, hits, startTime: st, reward, damage: c.self!.damage, hp: c.self!.hp },
          note: `${fmtUse(u)}; dano ${c.self!.damage}; ${kills} mortes de ${spawned.size} mobs em ${Math.round((Date.now() - t0) / 1000)} s (${hits}/${swings} golpes); `
            + `StartTime depois [${st.join(' ')}]; pergaminho LV2 ${reward ? 'recebido' : 'não recebido'}`,
        };
      },
    },
    {
      id: 'AQ-06',
      title: 'Fim do timer devolve para (1965,1769)',
      type: 'feliz',
      timeoutMs: 8 * MIN,
      seed: seedWith([ITEM.lv1]),
      run: async (ctx) => {
        const { use: u, tries } = await useWhenFree(ctx, SLOT);
        if (!u.to || !inRoom(0, u.to.x, u.to.y)) throw new Error(`não entrou na sala 1: ${fmtUse(u)}`);
        const t0 = Date.parse(u.t);
        const r = await waitReturn(ctx.c, t0, 3 * MIN);
        // Legado: 30 unidades × 4 ticks de 500 ms = 60 s.
        const pass = !!r && tiles(r.to, RETURN) <= 2 && r.afterS >= 50 && r.afterS <= 75;
        return {
          pass,
          evidence: { use: u, tries, ret: r, hp: ctx.c.self!.hp },
          note: `${fmtUse(u)}; ${r ? `devolvido para (${r.to.x},${r.to.y}) às ${r.at}, ${r.afterS} s depois do uso, StartTime [${r.startTime.join(' ')}]` : 'não saiu da sala em 3 min'}; HP no fim ${ctx.c.self!.hp}`,
        };
      },
    },
    {
      id: 'AQ-07',
      title: 'Pergaminho da sala central (Vol 29) na entrada',
      type: 'borda',
      blocked: 'nenhum item da ItemList.csv tem EF_VOLATILE 29 (777–784 são Vol 21–28 e o 785 Evocação_Neses(M) é o Vol 30; também não há Vol 139/169): o ramo "Vol == 29 na entrada" do legado (_MSG_UseItem.cpp:1750) não é alcançável por um item. O Go recusa igual (water.go:46, room != 8)',
    },
    {
      id: 'AQ-08',
      title: 'Portal da entrada sem pergaminho',
      type: 'borda',
      seed: seedWith([]),
      run: async (ctx) => {
        const c = ctx.c;
        await toEntrance(c);
        const from = pos(c);
        const since = c.mark;
        const t = new Date().toISOString();
        c.send(Op.ReqTeleport, Buffer.alloc(0));
        await sleep(3000);
        const frames = c.framesSince(since);
        const to = selfTeleportIn(c, frames)?.to;
        const texts = textsOf(c, since);
        const pass = !to && texts.some((x) => x.text === TEXT.onlyByWaterScroll);
        return {
          pass,
          evidence: { t, from, to, texts },
          note: `esperado (legado, _MSG_ReqTeleport.cpp:25-29): "${TEXT.onlyByWaterScroll}", sem teleporte. Visto: ${t}: ReqTeleport em (${from.x},${from.y}) → `
            + `${to ? `teleporte para (${to.x},${to.y})` : 'sem teleporte'}; textos ${JSON.stringify(texts.map((x) => `${x.op}:${x.text}`))}`,
        };
      },
    },
    {
      id: 'AQ-09',
      title: 'Evocação: distribuição do chefe em 20 usos',
      type: 'borda',
      timeoutMs: 40 * MIN,
      seed: seedWith(Array(20).fill(ITEM.evocacao)),
      run: async (ctx) => {
        const c = ctx.c;
        const counts: Record<BossGen, number> = { 18: 0, 19: 0, 20: 0, 21: 0 };
        const runs: { t: string; gen?: BossGen; mobs: string[]; startTime: number[]; back?: number; tries: number }[] = [];
        let unknown = 0;
        for (let i = 0; i < 20; i++) {
          const slot = c.self!.carry.findIndex((it, k) => k < P.BASE_CARRY_SLOTS && it?.index === ITEM.evocacao);
          if (slot < 0) throw new Error(`sem Evocação no inventário depois de ${i} usos`);
          const { use: u, tries } = await useWhenFree(ctx, slot);
          if (!u.to || !inRoom(9, u.to.x, u.to.y)) throw new Error(`uso ${i + 1} não entrou na sala central: ${fmtUse(u)}`);
          const names = u.mobs.filter((m) => inRoom(9, m.x, m.y)).map((m) => m.name);
          const gen = classifyBoss(names);
          if (gen) counts[gen]++; else unknown++;
          const r = await waitReturn(c, Date.parse(u.t), 2 * MIN);
          runs.push({ t: u.t, gen, mobs: names, startTime: u.startTime, back: r?.afterS, tries });
          ctx.log.info('evocação', runs[runs.length - 1] as unknown as Record<string, unknown>);
          if (!r) throw new Error(`uso ${i + 1}: não saiu da sala central em 2 min`);
        }
        const d = bossDistributionOk(counts, unknown);
        const st = runs.every((r) => r.startTime.includes(START_TIME.boss));
        return {
          pass: d.ok && st,
          evidence: { counts, unknown, p: d.p, runs },
          note: `esperado (legado): 40/10/10/40 nos geradores 18/19/20/21 e StartTime ${START_TIME.boss}. Visto em 20 usos (${runs[0]?.t} → ${runs[runs.length - 1]?.t}): `
            + `18=${counts[18]} 19=${counts[19]} 20=${counts[20]} 21=${counts[21]} sem classe=${unknown}; p-valores ${JSON.stringify(Object.fromEntries(Object.entries(d.p).map(([k, v]) => [k, Math.round(v * 1000) / 1000])))}; `
            + `StartTime ${st ? `${START_TIME.boss} em todos` : JSON.stringify(runs.map((r) => r.startTime))}; volta ${runs.map((r) => r.back).join('/')} s`,
        };
      },
    },
  ],
};

export default quest;
