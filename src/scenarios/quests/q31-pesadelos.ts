// Quest 31 — Pesadelos (docs/quests/31-pesadelos.md).
//
// Cada caso é um personagem novo semeado pelo banco (Mortal, Arch ou Celestial; tickets e Escrituras no inventário;
// `nightmare_entries` = NT). O bot vai ao bloco de origem com os comandos de teleporte do Go (/erion para o N,
// /armia para o M, /azran para o A) e manda MSG_UseItem do slot. O horário é o relógio real do servidor, lido com o
// /nig ("!!HHMMSS"): os casos de agenda esperam a janela (as rodadas se repetem a cada 20 min), então não precisam
// do /gm hour nem do /gm nightmare (w2pp-OpenWYD#476) e não mexem em estado global.
// O caso lê o teleporte (MSG_Action Effect 1), o _MSG_StartTime, os textos (MessagePanel/MessageChat, com o HEADER.ID:
// o cliente 7662 só mostra o painel com ID 0), o SendItem do slot e os CreateMob/RemoveMob no mapa.
import type { GameClient, Received } from '../../client/GameClient.ts';
import { isSelfTeleport, selfTeleportIn } from '../../bot/movement.ts';
import { sleep } from '../../bot/util.ts';
import { CLASS_MASTER, type Db } from '../../db/seed.ts';
import { MAX_USER, Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { CEL_SEED, celExp } from '../../world/quests/13-celestial-destravas.ts';
import {
  DEST, entryTimer, inMap, inOrigin, ITEM, type Kind, KIND_NAME, ORIGIN_CMD, parseNig, parseNt, roundMinute, START_TIME_MOBS,
  secondsUntilRound, TEXT,
} from '../../world/quests/31-pesadelos.ts';
import { makeParty, secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestSpec } from './runner.ts';

const MIN = 60_000;
const N: Kind = 0, M: Kind = 1, A: Kind = 2;

// ---------------------------------------------------------------- semente

type Who = 'mortal' | 'arch' | 'celestial';

async function seedChar(db: Db, name: string, who: Who, items: number[], nt = 0): Promise<void> {
  const base = { str: 1500, dex: 600, con: 1500, int: 50, max_hp: 60000, hp: 60000, max_mp: 2000, mp: 2000, coin: 1000, clan: 0 };
  if (who === 'celestial') {
    await db.setCharacter(name, { ...CEL_SEED, max_hp: 60000, hp: 60000, level: 100, exp: celExp(100), class_master: CLASS_MASTER.CELESTIAL, clan: 0, nightmare_entries: nt });
  } else {
    await db.setCharacter(name, { ...base, level: 350, exp: 0, class_master: who === 'arch' ? CLASS_MASTER.ARCH : CLASS_MASTER.MORTAL, nightmare_entries: nt });
  }
  for (let i = 0; i < items.length; i++) await db.putItem(name, 'carry', i, { index: items[i] });
}

const seedWith = (who: Who, items: number[], nt = 0) => (db: Db, ch: string) => seedChar(db, ch, who, items, nt);

// ---------------------------------------------------------------- relógio do servidor

interface Clock { m: number; s: number; at: string }

/** Diferença (s) entre o relógio do servidor e o local, dentro da hora; lida pelo /nig. */
let skewS: number | undefined;

function textFrames(c: GameClient, since: number) {
  return c.framesSince(since).filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat)
    .map((f) => ({ op: f.header.type === Op.MessagePanel ? 'panel' : 'chat', id: f.header.id, text: P.parseText(f.body) }));
}

async function command(c: GameClient, cmd: string, pred: (t: string) => boolean, timeoutMs = 5000): Promise<string | undefined> {
  const since = c.mark;
  c.send(Op.MessageWhisper, P.whisper(cmd));
  try {
    const f = await c.waitFor((x) => (x.header.type === Op.MessagePanel || x.header.type === Op.MessageChat) && pred(P.parseText(x.body)), { timeoutMs, since, what: `/${cmd}` });
    return P.parseText(f.body);
  } catch {
    return undefined;
  }
}

/** Lê o /nig e acerta a diferença para o relógio local. */
async function syncClock(c: GameClient): Promise<void> {
  const t = await command(c, 'nig', (x) => !!parseNig(x));
  const nig = t ? parseNig(t) : undefined;
  if (!nig) throw new Error('o /nig não respondeu "!!HHMMSS"');
  const d = new Date();
  let diff = (nig.m * 60 + nig.s) - (d.getUTCMinutes() * 60 + d.getUTCSeconds());
  diff = ((diff % 3600) + 5400) % 3600 - 1800;
  skewS = diff;
}

function serverNow(): Clock {
  const d = new Date(Date.now() + (skewS ?? 0) * 1000);
  return { m: d.getUTCMinutes(), s: d.getUTCSeconds(), at: new Date().toISOString() };
}

const fmtClock = (k: Clock) => `${String(k.m).padStart(2, '0')}:${String(k.s).padStart(2, '0')}`;

/** Espera o minuto `m` (0..19) da rodada do Pesadelo `k` (+ `extraS`); não espera se já está entre m e m + `slackS`. */
async function waitRound(ctx: CaseCtx, k: Kind, m: number, extraS = 2, slackS = 0): Promise<void> {
  const now = serverNow();
  const into = roundMinute(k, now.m) * 60 + now.s - m * 60;
  if (into >= 0 && into <= slackS) return;
  const wait = secondsUntilRound(k, now.m, now.s, m) + extraS;
  ctx.log.info('esperando o relógio', { pesadelo: KIND_NAME[k], minutoDaRodada: m, servidor: fmtClock(now), esperaS: wait });
  await sleep(wait * 1000);
}

/** Espera a entrada aberta com pelo menos `needS` segundos sobrando. */
const waitOpen = (ctx: CaseCtx, k: Kind, needS = 30) => waitRound(ctx, k, 0, 2, 240 - needS);

// ---------------------------------------------------------------- deslocamento e uso

async function goOrigin(c: GameClient, k: Kind): Promise<void> {
  const since = c.mark;
  c.send(Op.MessageWhisper, P.whisper(ORIGIN_CMD[k]));
  await c.waitFor((f) => isSelfTeleport(c, f), { timeoutMs: 8000, since, what: `/${ORIGIN_CMD[k]}` });
  await sleep(1500);
  if (!inOrigin(k, c.self!.x, c.self!.y)) throw new Error(`/${ORIGIN_CMD[k]} deixou em (${c.self!.x},${c.self!.y}), fora do bloco do Pesadelo ${KIND_NAME[k]}`);
}

interface Use {
  t: string;
  clock: Clock;
  slot: number;
  item: number;
  from: { x: number; y: number };
  to?: { x: number; y: number };
  startTime: number[];
  texts: { op: string; id: number; text: string }[];
  sendItem: string[];
  after: number;
}

async function useSlot(c: GameClient, slot: number, waitMs = 4000): Promise<Use> {
  const item = c.self!.carry[slot]?.index ?? 0;
  const from = { x: c.self!.x, y: c.self!.y };
  const since = c.mark;
  const clock = serverNow();
  const t = new Date().toISOString();
  c.send(Op.UseItem, P.useItem(slot));
  try {
    await c.waitFor((f) => isSelfTeleport(c, f) || f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat || f.header.type === Op.SendItem,
      { timeoutMs: waitMs, since, what: 'resposta do ticket' });
  } catch { /* calado */ }
  await sleep(2000);
  const frames = c.framesSince(since);
  return {
    t, clock, slot, item, from,
    to: selfTeleportIn(c, frames)?.to,
    startTime: frames.filter((f) => f.header.type === Op.StartTime).map((f) => P.parseStandardParm(f.body)),
    texts: textFrames(c, since),
    sendItem: frames.filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body))
      .filter((x) => x.place === P.PLACE_CARRY && x.slot === slot).map((x) => `${x.slot}:${x.item.index}`),
    after: c.self!.carry[slot]?.index ?? 0,
  };
}

const fmtUse = (u: Use) =>
  `${u.t} (servidor ${fmtClock(u.clock)}): UseItem ${u.item} (slot ${u.slot}) em (${u.from.x},${u.from.y}) → ` +
  `${u.to ? `teleporte para (${u.to.x},${u.to.y})` : 'sem teleporte'}; StartTime [${u.startTime.join(' ')}]; ` +
  `textos ${JSON.stringify(u.texts.map((x) => `${x.op}(id ${x.id}):${x.text}`))}; SendItem [${u.sendItem.join(' ')}]; slot depois ${u.after || 'vazio'}`;

const tiles = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Controle: recusado sem teleporte, item no slot, texto do legado num MessagePanel com ID 0 (o que o cliente mostra). */
function refused(u: Use, want: string, extra = ''): CaseResult {
  const text = u.texts.find((x) => x.text === want);
  const why: string[] = [];
  if (u.to) why.push('teleportou');
  if (u.after !== u.item) why.push('item consumido');
  if (!text) why.push(`sem o texto "${want}"`);
  else if (text.op !== 'panel' || text.id !== 0) why.push(`texto em ${text.op} com HEADER.ID ${text.id} (o cliente só mostra MessagePanel com ID 0)`);
  return {
    pass: !why.length,
    evidence: { use: u },
    note: `esperado (legado): "${want}" (MessagePanel ID 0), sem teleporte, item ${u.item} devolvido. Visto: ${fmtUse(u)}${extra}${why.length ? `. Falhou: ${why.join('; ')}` : ''}`,
  };
}

/** Entrada: teleporte para o destino, StartTime = 240 − passados (±2 s), ticket consumido. */
function entered(k: Kind, u: Use): string[] {
  const why: string[] = [];
  if (!u.to || !inMap(k, u.to.x, u.to.y) || tiles(u.to, DEST[k]) > 3) why.push(`teleporte ${u.to ? `(${u.to.x},${u.to.y})` : 'ausente'} ≠ (${DEST[k].x},${DEST[k].y})`);
  const want = entryTimer(k, u.clock.m, u.clock.s);
  if (!u.startTime.some((x) => Math.abs(x - want) <= 2)) why.push(`StartTime [${u.startTime.join(' ')}] ≠ ${want} (240 − passados)`);
  if (u.after) why.push('ticket não foi consumido');
  return why;
}

async function readNt(c: GameClient): Promise<number | undefined> {
  const t = await command(c, 'nt', (x) => parseNt(x) !== undefined);
  return t ? parseNt(t) : undefined;
}

// ---------------------------------------------------------------- casos

/** Caso de entrada solo: vai à origem, espera a janela, usa o ticket individual. */
async function soloEntry(ctx: CaseCtx, k: Kind): Promise<Use> {
  await syncClock(ctx.c);
  await goOrigin(ctx.c, k);
  await waitOpen(ctx, k);
  const u = await useSlot(ctx.c, 0);
  ctx.log.info('uso', u as unknown as Record<string, unknown>);
  return u;
}

const quest: QuestSpec = {
  id: '31',
  name: 'Pesadelos',
  cases: [
    {
      id: 'PS-01',
      title: 'Mortal líder entra no Pesadelo N na janela',
      type: 'feliz',
      timeoutMs: 25 * MIN,
      seed: seedWith('mortal', [ITEM.ind[N]]),
      run: async (ctx) => {
        const u = await soloEntry(ctx, N);
        const why = entered(N, u);
        return { pass: !why.length, evidence: { use: u, skewS }, note: `${fmtUse(u)}; esperado StartTime ${entryTimer(N, u.clock.m, u.clock.s)}${why.length ? `. Falhou: ${why.join('; ')}` : ''}` };
      },
    },
    {
      id: 'PS-02',
      title: 'Arch com o Pesadelo N',
      type: 'controle',
      seed: seedWith('arch', [ITEM.ind[N]]),
      run: async (ctx) => {
        await syncClock(ctx.c);
        await goOrigin(ctx.c, N);
        return refused(await useSlot(ctx.c, 0), TEXT.onlyMortal);
      },
    },
    {
      id: 'PS-03',
      title: 'Mortal com o Pesadelo N fora da janela',
      type: 'controle',
      timeoutMs: 10 * MIN,
      seed: seedWith('mortal', [ITEM.ind[N]]),
      run: async (ctx) => {
        await syncClock(ctx.c);
        await goOrigin(ctx.c, N);
        // Fora da janela: do minuto 4:05 ao 18:30 da rodada do N (o legado recusa de 4 a 19).
        await waitRound(ctx, N, 4, 5, 14 * 60 + 25);
        const u = await useSlot(ctx.c, 0);
        return refused(u, TEXT.wrongTime, `; minuto ${u.clock.m} do servidor`);
      },
    },
    {
      id: 'PS-04',
      title: 'Mortal com o Pesadelo N fora do bloco (19,15)',
      type: 'controle',
      seed: seedWith('mortal', [ITEM.ind[N]]),
      run: async (ctx) => {
        await goOrigin(ctx.c, M); // Armia, bloco (16,16)
        return refused(await useSlot(ctx.c, 0), TEXT.cantUseHere);
      },
    },
    {
      id: 'PS-05',
      title: 'Membro não-líder usa o Pesadelo N',
      type: 'controle',
      timeoutMs: 6 * MIN,
      seed: seedWith('mortal', []),
      run: async (ctx) => {
        const b = await secondChar(ctx, (db, n) => seedChar(db, n, 'mortal', [ITEM.ind[N]]));
        try {
          const party = await makeParty(ctx.c, b.c);
          if (!party.formed) throw new Error(`o grupo não se formou (${party.frames.join(' ')})`);
          await goOrigin(b.c, N);
          return refused(await useSlot(b.c, 0), TEXT.partyLeaderOnly, `; grupo ${ctx.char} (líder) + ${b.name} (membro)`);
        } finally {
          b.c.close();
        }
      },
    },
    {
      id: 'PS-06',
      title: 'Grupo Mortal com um Arch: o Arch fica',
      type: 'borda',
      timeoutMs: 28 * MIN,
      seed: seedWith('mortal', [ITEM.group[N]]),
      run: async (ctx) => {
        const arch = await secondChar(ctx, (db, n) => seedChar(db, n, 'arch', []));
        const mort = await secondChar(ctx, (db, n) => seedChar(db, n, 'mortal', []));
        try {
          const p1 = await makeParty(ctx.c, arch.c);
          const p2 = await makeParty(ctx.c, mort.c);
          if (!p1.formed || !p2.formed) throw new Error(`o grupo não se formou (${p1.frames.join(' ')} | ${p2.frames.join(' ')})`);
          await syncClock(ctx.c);
          await goOrigin(ctx.c, N);
          await waitOpen(ctx, N);
          const sa = arch.c.mark, sm = mort.c.mark;
          const u = await useSlot(ctx.c, 0);
          await sleep(1500);
          const archTp = selfTeleportIn(arch.c, arch.c.framesSince(sa))?.to;
          const mortTp = selfTeleportIn(mort.c, mort.c.framesSince(sm))?.to;
          const why = entered(N, u);
          if (archTp) why.push(`Arch teleportado para (${archTp.x},${archTp.y})`);
          if (!mortTp || !inMap(N, mortTp.x, mortTp.y)) why.push(`membro Mortal ${mortTp ? `em (${mortTp.x},${mortTp.y})` : 'não teleportado'}`);
          return {
            pass: !why.length,
            evidence: { use: u, archTp, mortTp },
            note: `líder ${ctx.char}: ${fmtUse(u)}; Arch ${arch.name}: ${archTp ? `teleporte (${archTp.x},${archTp.y})` : 'ficou'}; Mortal ${mort.name}: ${mortTp ? `teleporte (${mortTp.x},${mortTp.y})` : 'ficou'}${why.length ? `. Falhou: ${why.join('; ')}` : ''}`,
          };
        } finally {
          arch.c.close();
          mort.c.close();
        }
      },
    },
    {
      id: 'PS-07',
      title: '4º grupo no mesmo ciclo do N',
      type: 'borda',
      timeoutMs: 28 * MIN,
      seed: seedWith('mortal', [ITEM.group[N]]),
      run: async (ctx) => {
        const others = [];
        try {
          for (let i = 0; i < 3; i++) others.push(await secondChar(ctx, (db, n) => seedChar(db, n, 'mortal', [ITEM.group[N]])));
          const all = [{ c: ctx.c, name: ctx.char }, ...others];
          await syncClock(ctx.c);
          for (const p of all) await goOrigin(p.c, N);
          await waitOpen(ctx, N, 90);
          const uses: Use[] = [];
          for (const p of all) uses.push(await useSlot(p.c, 0));
          const why: string[] = [];
          uses.slice(0, 3).forEach((u, i) => { const w = entered(N, u); if (w.length) why.push(`líder ${i + 1}: ${w.join(', ')}`); });
          const last = refused(uses[3], TEXT.nightLimited);
          if (!last.pass) why.push(`4º líder: ${(last.note ?? '').split('Falhou: ')[1] ?? ''}`);
          return {
            pass: !why.length,
            evidence: { uses },
            note: `esperado (legado, maxNightmare 3): três entram, o 4º recebe "${TEXT.nightLimited}" e fica com o 3324. Visto: ${uses.map((u, i) => `${i + 1}º ${all[i].name}: ${fmtUse(u)}`).join(' | ')}${why.length ? `. Falhou: ${why.join('; ')}` : ''}`,
          };
        } finally {
          for (const o of others) o.c.close();
        }
      },
    },
    {
      id: 'PS-08',
      title: 'Arch entra no Pesadelo M na janela',
      type: 'feliz',
      timeoutMs: 25 * MIN,
      seed: seedWith('arch', [ITEM.ind[M]]),
      run: async (ctx) => {
        const u = await soloEntry(ctx, M);
        const why = entered(M, u);
        return { pass: !why.length, evidence: { use: u, skewS }, note: `${fmtUse(u)}${why.length ? `. Falhou: ${why.join('; ')}` : ''}` };
      },
    },
    {
      id: 'PS-09',
      title: 'Celestial com NT 0 no Pesadelo A',
      type: 'controle',
      timeoutMs: 25 * MIN,
      seed: seedWith('celestial', [ITEM.ind[A]], 0),
      run: async (ctx) => {
        const u = await soloEntry(ctx, A);
        return refused(u, TEXT.checkNt, `; NT 0, minuto ${u.clock.m} do servidor`);
      },
    },
    {
      id: 'PS-10',
      title: 'Celestial com NT 1 entra no Pesadelo A',
      type: 'feliz',
      timeoutMs: 25 * MIN,
      seed: seedWith('celestial', [ITEM.ind[A]], 1),
      run: async (ctx) => {
        await syncClock(ctx.c);
        const before = await readNt(ctx.c);
        const u = await soloEntry(ctx, A);
        const after = await readNt(ctx.c);
        const why = entered(A, u);
        if (after !== 0) why.push(`/nt depois = ${after}`);
        return { pass: !why.length, evidence: { use: u, before, after }, note: `/nt antes ${before}; ${fmtUse(u)}; /nt depois ${after}${why.length ? `. Falhou: ${why.join('; ')}` : ''}` };
      },
    },
    {
      id: 'PS-11',
      title: 'Escritura 5137 duas vezes seguidas',
      type: 'borda',
      seed: seedWith('mortal', [ITEM.escritura, ITEM.escritura]),
      run: async (ctx) => {
        const c = ctx.c;
        const nt0 = await readNt(c);
        const u1 = await useSlot(c, 0, 2000);
        const nt1 = await readNt(c);
        const u2 = await useSlot(c, 1, 2000);
        const nt2 = await readNt(c);
        const pass = nt0 === 0 && nt1 === 13 && nt2 === 26 && !u1.after && !u2.after;
        return {
          pass,
          evidence: { nt0, nt1, nt2, u1, u2 },
          note: `esperado (legado): NT +13 a cada uso, sem cooldown (0 → 13 → 26), escrituras consumidas. Visto: /nt ${nt0} → ${fmtUse(u1)} → /nt ${nt1} → ${fmtUse(u2)} → /nt ${nt2}`,
        };
      },
    },
    {
      id: 'PS-12',
      title: 'Minuto 19: mobs apagados e expulsão',
      type: 'feliz',
      timeoutMs: 45 * MIN,
      seed: seedWith('mortal', [ITEM.ind[N]]),
      run: async (ctx) => {
        const c = ctx.c;
        const u = await soloEntry(ctx, N);
        const w = entered(N, u);
        if (w.length) throw new Error(`não entrou no Pesadelo N: ${fmtUse(u)}`);
        // Mobs nascidos no minuto 4: ids no mapa, para conferir o RemoveMob no 19.
        await waitRound(ctx, N, 4, 20);
        const inside = new Set([...c.mobs.values()].filter((m) => !m.isPlayer && m.id >= MAX_USER && inMap(N, m.x, m.y)).map((m) => m.id));
        await waitRound(ctx, N, 18, 50);
        const since = c.mark;
        let out: Received | undefined;
        try {
          out = await c.waitFor((f) => isSelfTeleport(c, f), { timeoutMs: 90_000, since, what: 'expulsão do minuto 19' });
        } catch { /* sem expulsão */ }
        const clock = serverNow();
        await sleep(2000);
        const removed = c.framesSince(since).filter((f) => f.header.type === Op.RemoveMob && inside.has(f.header.id)).length;
        const to = out ? P.parseAction(out.body) : undefined;
        const why: string[] = [];
        if (!to || inMap(N, to.targetX, to.targetY)) why.push(to ? `teleporte para (${to.targetX},${to.targetY}) dentro do mapa` : 'sem expulsão até 19:40 da rodada');
        if (inside.size && !removed) why.push(`nenhum RemoveMob dos ${inside.size} mobs do mapa`);
        return {
          pass: !why.length,
          evidence: { use: u, mobs: inside.size, removed, to, clock, hp: c.self!.hp },
          note: `${fmtUse(u)}; ${inside.size} mobs à vista no minuto 4; expulsão ${to ? `para (${to.targetX},${to.targetY}) às ${new Date(out!.at).toISOString()} (servidor ~${fmtClock(clock)})` : 'não veio'}; RemoveMob de ${removed}/${inside.size}; HP ${c.self!.hp}${why.length ? `. Falhou: ${why.join('; ')}` : ''}`,
        };
      },
    },
    {
      id: 'PS-13',
      title: 'Minuto 4: mobs gerados e StartTime 900',
      type: 'feliz',
      timeoutMs: 30 * MIN,
      seed: seedWith('mortal', [ITEM.ind[N]]),
      run: async (ctx) => {
        const c = ctx.c;
        const u = await soloEntry(ctx, N);
        if (entered(N, u).length) throw new Error(`não entrou no Pesadelo N: ${fmtUse(u)}`);
        await waitRound(ctx, N, 3, 50);
        const since = c.mark;
        await waitRound(ctx, N, 4, 15);
        const frames = c.framesSince(since);
        const st = frames.filter((f) => f.header.type === Op.StartTime).map((f) => ({ v: P.parseStandardParm(f.body), at: new Date(f.at).toISOString() }));
        const mobs = new Set<number>();
        for (const f of frames) {
          if (f.header.type !== Op.CreateMob || f.body.length < 152) continue;
          const m = P.parseCreateMob(f.body);
          if (m.id >= MAX_USER && m.merchant === 0 && inMap(N, m.x, m.y)) mobs.add(m.id);
        }
        const why: string[] = [];
        if (!st.some((x) => x.v === START_TIME_MOBS)) why.push(`StartTime [${st.map((x) => x.v).join(' ')}] sem ${START_TIME_MOBS}`);
        if (!mobs.size) why.push('nenhum mob criado no mapa');
        return {
          pass: !why.length,
          evidence: { use: u, startTime: st, mobs: mobs.size },
          note: `${fmtUse(u)}; entre 3:50 e 4:15 da rodada: StartTime ${JSON.stringify(st)}, ${mobs.size} mobs criados no mapa${why.length ? `. Falhou: ${why.join('; ')}` : ''}`,
        };
      },
    },
  ],
};

export default quest;
