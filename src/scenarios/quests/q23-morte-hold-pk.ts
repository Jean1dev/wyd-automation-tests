// Suíte 23 — Morte, Hold e PK (docs/quests/23-morte-hold-pk.md).
//
// - Morte para mob: o personagem (HP baixo) provoca o ChaosOrc a leste de Armia (fora da cidade) e fica parado até
//   morrer. A EXP salva vem do banco depois do logout; os textos, do cliente.
// - PvP: A (TK forte) fica em (2171,2100), o último tile de Armia, e B em (2172,2100), já no campo. O golpe dado de
//   dentro da cidade não deixa ninguém Guilty (_MSG_Attack.cpp:1373, tile do atacante) e a morte cai no ramo de campo
//   (posição da vítima): é o único jeito de ver a perda de CP do matador no legado.
// - EXP de kill: o personagem mata um mob de nível conhecido; a EXP ganha é comparada com a fórmula do legado com o
//   multiplicador do caso e com o multiplicador "errado" (as quatro combinações dobro/evento do portal, Kefra do banco).
// - PK-05: /gm tick regen (w2pp-OpenWYD#470) na conta WYD_ACCOUNT_GM, com account.role 'moderator' só durante o caso.
import type { GameClient, Mob } from '../../client/GameClient.ts';
import { Logger } from '../../client/logger.ts';
import { resolveConfig } from '../../config.ts';
import { fight } from '../../bot/combat.ts';
import { walkPath, walkTo } from '../../bot/movement.ts';
import { framesOf, killPlayer, placePair, recordMessages, setPkMode } from '../../bot/pvp.ts';
import { createCharacter, enterWorld, login } from '../../bot/session.ts';
import { dist, sleep } from '../../bot/util.ts';
import { CLASS_MASTER, type Db } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { CEL_SEED } from '../../world/quests/13-celestial-destravas.ts';
import { PATH as PATH15, SPOT as SPOT15 } from '../../world/quests/15-pvp-duelo.ts';
import {
  ATTACKER, DEATH_CHARM, deathLoss, expMulti, flagCombos, inBox, lostPkField, lostPkKingdom, MOB, PK_CAPES, PK_NEUTRAL, RECALL, soloExp, SPOT, TEXT,
} from '../../world/quests/23-morte-hold-pk.ts';
import { EF_SANC, secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestSpec } from './runner.ts';

const SAVE_GRACE_MS = 6000;
const PR_TICK = 'https://github.com/Jean1dev/w2pp-OpenWYD/pull/470';
type Fields = Parameters<Db['setCharacter']>[1];

// ---------------------------------------------------------------- sementes

/** Personagem frágil (morre num golpe do ChaosOrc). */
const frail = (f: Fields) => async (db: Db, n: string) =>
  db.setCharacter(n, { exp: 0, coin: 1000, clan: 0, pk_point: PK_NEUTRAL, guilty: 0, max_hp: 40, hp: 40, last_city: 0, class_master: CLASS_MASTER.MORTAL, ...f });

/** Caçador forte (mata o mob do caso e aguenta a volta). */
export const hunter = (f: Fields) => async (db: Db, n: string) =>
  db.setCharacter(n, { exp: 0, coin: 1000, clan: 0, pk_point: PK_NEUTRAL, guilty: 0, str: 1000, dex: 300, con: 600, int: 10, max_hp: 20000, hp: 20000, max_mp: 500, mp: 500, last_city: 0, class_master: CLASS_MASTER.MORTAL, ...f });

export const attackerSeed = (f: Fields = {}) => async (db: Db, n: string) =>
  db.setCharacter(n, { ...ATTACKER, exp: 0, coin: 1000, clan: 0, pk_point: PK_NEUTRAL, guilty: 0, max_mp: 500, mp: 500, class_master: CLASS_MASTER.MORTAL, ...f });

/** Vítima nível 60 com EXP no meio da faixa (1131635..1198670). */
export const victimSeed = (f: Fields = {}, equip15?: number) => async (db: Db, n: string) => {
  await db.setCharacter(n, { level: 60, exp: 1_160_000, str: 60, dex: 60, con: 60, int: 50, max_hp: 900, hp: 900, coin: 1000, clan: 0, pk_point: PK_NEUTRAL, guilty: 0, class_master: CLASS_MASTER.MORTAL, ...f });
  if (equip15) await db.putItem(n, 'equip', 15, { index: equip15 });
};

// ---------------------------------------------------------------- utilidades

const textsOf = (m: { texts: { text: string }[] }) => m.texts.map((t) => t.text);
const findText = (m: { texts: { text: string }[] }, re: RegExp) => m.texts.map((t) => re.exec(t.text)).find(Boolean) ?? undefined;
const pos = (c: GameClient) => ({ x: c.self!.x, y: c.self!.y });

/** Fecha o cliente e lê o personagem salvo no logout. */
async function saved(ctx: CaseCtx, cs: GameClient[], names: string[]) {
  for (const c of cs) c.close();
  await sleep(SAVE_GRACE_MS);
  return Promise.all(names.map((n) => ctx.query((db) => db.character(n))));
}

function mobsLike(c: GameClient, level: number): Mob[] {
  const me = c.self!;
  return [...c.mobs.values()].filter((m) => !m.isPlayer && m.level === level && m.hp > 0).sort((a, b) => dist(me.x, me.y, a.x, a.y) - dist(me.x, me.y, b.x, b.y));
}

interface Hunt { spot: { x: number; y: number }; level: number; path?: { x: number; y: number }[] }

/**
 * ChaosOrc nível 290 a leste de Armia (fora da cidade): mata o personagem frágil num golpe e não morre com a
 * provocação. Os Gremlins (nível 4) não passavam do regen de um personagem com 40 de HP.
 */
const CHAOS_ORC: Hunt = { spot: SPOT.chaosOrc, level: MOB.chaosOrc.level, path: [...SPOT.armiaStreet, SPOT.borderOut] };

/** Provoca mobs do nível pedido (um golpe por vez) e fica parado até morrer. */
async function dieToMob(c: GameClient, ctx: CaseCtx, h: Hunt = CHAOS_ORC, timeoutMs = 180_000): Promise<{ died: boolean; at: { x: number; y: number }; t: string }> {
  if (h.path?.length && dist(c.self!.x, c.self!.y, h.spot.x, h.spot.y) > 12) await walkPath(c, h.path);
  await walkTo(c, h.spot.x, h.spot.y);
  const t0 = Date.now();
  let lastPoke = 0;
  while (c.self!.hp > 0 && Date.now() - t0 < timeoutMs) {
    if (Date.now() - lastPoke > 6000) {
      const m = mobsLike(c, h.level)[0];
      if (m) {
        await fight(c, m, { minHpRatio: 0, maxSwings: 1 });
        lastPoke = Date.now();
      } else {
        await walkTo(c, h.spot.x + Math.round(Math.random() * 16 - 8), h.spot.y + Math.round(Math.random() * 16 - 8));
      }
    }
    await sleep(500);
  }
  const r = { died: c.self!.hp <= 0, at: pos(c), t: new Date().toISOString() };
  ctx.log.info('morte para mob', r);
  return r;
}

/** MSG_Restart: devolve HP e posição depois do teleporte. */
async function restart(c: GameClient): Promise<{ hp: number; x: number; y: number }> {
  await sleep(2500);
  const since = c.mark;
  c.send(Op.Restart, Buffer.alloc(0));
  await c.waitType([Op.UpdateScore, Op.SetHpMp], { timeoutMs: 10_000, since }).catch(() => undefined);
  await sleep(2500);
  return { hp: c.self!.hp, ...pos(c) };
}

// ---------------------------------------------------------------- PvP na borda de Armia

export interface PvpOut {
  killed: boolean;
  textsA: string[];
  textsB: string[];
  a: Awaited<ReturnType<CaseCtx['query']>> & Record<string, number>;
  b: Record<string, number>;
  expBefore: number;
  t: string;
}

/** `setup` roda com A e B no mundo, antes de irem para a borda (ex.: guildas e guerra na quest 27). */
export async function borderKill(ctx: CaseCtx, seedB: (db: Db, n: string) => Promise<void>, setup?: (a: GameClient, b: GameClient) => Promise<void>): Promise<PvpOut> {
  const B = await secondChar(ctx, seedB);
  try {
    const a = ctx.c, b = B.c;
    if (setup) await setup(a, b);
    const seen = await placePair(a, b, SPOT.borderIn, SPOT.armiaStreet);
    if (!seen) throw new Error(`A e B não se viram na borda (${JSON.stringify({ a: pos(a), b: pos(b) })})`);
    await setPkMode(a, true);
    const msgA = recordMessages(a), msgB = recordMessages(b);
    const expBefore = Number(b.self!.exp);
    const t = new Date().toISOString();
    const k = await killPlayer(a, b);
    await sleep(3000);
    msgA.stop(); msgB.stop();
    ctx.log.info('morte pvp', { killed: k.killed, a: pos(a), b: pos(b) });
    const [sa, sb] = await saved(ctx, [b, a], [ctx.char, B.name]);
    return { killed: k.killed, textsA: textsOf(msgA), textsB: textsOf(msgB), a: sa as never, b: sb as never, expBefore, t };
  } finally {
    B.c.close();
  }
}

function pkCase(o: { victim: Fields; cape?: number; attacker?: Fields; want: (victimPk: number) => number; label: string }) {
  return async (ctx: CaseCtx): Promise<CaseResult> => {
    const r = await borderKill(ctx, victimSeed(o.victim, o.cape));
    const victimPk = o.victim.pk_point ?? PK_NEUTRAL;
    const lost = o.want(victimPk);
    const wantA = PK_NEUTRAL + lost;
    const wantB = Math.min(PK_NEUTRAL, victimPk + (victimPk < PK_NEUTRAL ? 1 : 0));
    const msg = r.textsA.map((t) => TEXT.pkMinus.exec(t)).find(Boolean);
    const crit = { morreu: r.killed, cpDoMatador: Number(r.a.pk_point) === wantA, cpDaVitima: Number(r.b.pk_point) === wantB, avisoMatador: lost === 0 ? !msg : !!msg };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, ...r },
      note: `${r.t}: esperado (legado) ${o.label}: CP de A ${PK_NEUTRAL} → ${wantA} (${lost}), CP de B ${victimPk} → ${wantB}. ` +
        `Visto: CP de A ${r.a.pk_point}, CP de B ${r.b.pk_point}, ${JSON.stringify(crit)}; textos A ${JSON.stringify(r.textsA)}`,
    };
  };
}

// ---------------------------------------------------------------- EXP de kill

async function kefraLive(ctx: CaseCtx): Promise<boolean> {
  return ctx.query(async (db) => (await db.kefraState())?.defeated ?? false);
}

/** Mata um mob do nível pedido perto de `spot` e devolve a EXP ganha (cliente). */
export async function killFor(ctx: CaseCtx, mob: { level: number }, spot: { x: number; y: number }, path: { x: number; y: number }[] = []) {
  const c = ctx.c;
  if (path.length) await walkPath(c, path);
  await walkTo(c, spot.x, spot.y);
  const t0 = Date.now();
  while (Date.now() - t0 < 240_000) {
    const m = mobsLike(c, mob.level)[0];
    if (!m) {
      await walkTo(c, spot.x + Math.round(Math.random() * 12 - 6), spot.y + Math.round(Math.random() * 12 - 6));
      await sleep(1500);
      continue;
    }
    const before = c.self!.exp;
    const f = await fight(c, m, { minHpRatio: 0.15, maxSwings: 120 });
    await sleep(2000);
    const gain = Number(c.self!.exp - before);
    ctx.log.info('kill', { mob: m.name, level: m.level, result: f.result, gain });
    if (f.result === 'killed') return { mob: m.name, mobLevel: m.level, gain, swings: f.swings, t: new Date().toISOString() };
    if (f.result === 'low-hp' || f.result === 'dead') throw new Error(`o bot não aguentou o ${m.name} (${f.result})`);
  }
  throw new Error(`nenhum mob nível ${mob.level} morto perto de ${JSON.stringify(spot)}`);
}

function expCase(o: { mob: { level: number; exp: number }; level: number; spot: { x: number; y: number }; path?: { x: number; y: number }[]; alt: number; label: string }) {
  return async (ctx: CaseCtx): Promise<CaseResult> => {
    const live = await kefraLive(ctx);
    const k = await killFor(ctx, o.mob, o.spot, o.path);
    const multi = expMulti(o.level, o.mob.level);
    const combos = flagCombos(live);
    const want = combos.map((f) => soloExp(o.mob.exp, o.level, multi, f));
    const wrong = combos.map((f) => soloExp(o.mob.exp, o.level, o.alt, f));
    const pass = want.includes(k.gain) && !wrong.includes(k.gain);
    return {
      pass,
      evidence: { ...k, multi, alt: o.alt, kefraLive: live, want, wrong },
      note: `${k.t}: esperado (legado) ${o.label}: multiplicador ${multi}% → EXP ${JSON.stringify(want)} (dobro/evento: ${combos.map((f) => `${+f.doubleMode}${+f.newbieEvent}`).join(' ')}); ` +
        `com ${o.alt}% seria ${JSON.stringify(wrong)}. Visto: ${k.mob} nível ${k.mobLevel} deu ${k.gain}`,
    };
  };
}

function expZeroCase(o: { label: string }) {
  return async (ctx: CaseCtx): Promise<CaseResult> => {
    const k = await killFor(ctx, MOB.chaosOrc, SPOT.chaosOrc, [...SPOT.armiaStreet, SPOT.borderOut]);
    return {
      pass: k.gain === 0,
      evidence: { ...k },
      note: `${k.t}: esperado (legado, GetFunc.cpp:1030-1047) ${o.label}: EXP 0. Visto: ${k.mob} nível ${k.mobLevel} deu ${k.gain}`,
    };
  };
}

// ---------------------------------------------------------------- GM (/gm tick regen)

let gmRestore: { account: string; role: string } | undefined;

async function gmLogin() {
  const cfg = await resolveConfig('gm');
  const log = new Logger('gm');
  let c = await login(cfg, log);
  let name = c.selChars[0]?.name;
  if (!name) {
    name = `${cfg.charPrefix}gm${Math.random().toString(36).slice(2, 8)}`;
    await createCharacter(c, name, cfg.charClass, log);
    c.close();
    c = await login(cfg, log);
  }
  return { cfg, c, name, log };
}

async function gmWhisper(c: GameClient, text: string, waitMs = 3000): Promise<string[]> {
  const since = c.mark;
  c.send(Op.MessageWhisper, P.whisper('gm', text));
  await sleep(waitMs);
  return c.framesSince(since).filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body));
}

async function restoreGmRole(db: Db): Promise<void> {
  if (!gmRestore) return;
  await db.setAccountRole(gmRestore.account, 'player');
  gmRestore = undefined;
}

/** Liga a role moderator da conta GM e testa se o /gm tick existe (resposta com "tick regen"). */
async function tickRegenPrecheck(db: Db): Promise<string | undefined> {
  const cfg = await resolveConfig('gm');
  const before = (await db.accountRole(cfg.account)) ?? 'player';
  if (before === 'player') {
    await db.setAccountRole(cfg.account, 'moderator');
    gmRestore = { account: cfg.account, role: before };
  }
  let texts: string[] = [];
  try {
    const g = await gmLogin();
    await enterWorld(g.c, g.name, g.log);
    texts = await gmWhisper(g.c, 'tick');
    g.c.close();
  } catch (e) {
    await restoreGmRole(db);
    return `erro ao testar o /gm tick: ${e instanceof Error ? e.message : String(e)}`;
  }
  if (texts.some((t) => TEXT.tickRegen.test(t))) return undefined;
  await restoreGmRole(db);
  return `/gm tick regen ainda não está no servidor (sem resposta ao "/gm tick"; ${JSON.stringify(texts)}): aguarda o deploy de w2pp-OpenWYD#470 (${PR_TICK})`;
}

async function pk05(ctx: CaseCtx): Promise<CaseResult> {
  ctx.c.close();
  const g = await gmLogin();
  g.c.close();
  const orig = await ctx.query((db) => db.character(g.name));
  try {
    await sleep(SAVE_GRACE_MS);
    await ctx.query((db) => db.setCharacter(g.name, { pk_point: 70, guilty: 0 }));
    const c = await login(g.cfg, ctx.log);
    await enterWorld(c, g.name, ctx.log);
    const msg = recordMessages(c);
    const t = new Date().toISOString();
    const reply = await gmWhisper(c, 'tick regen 1', 4000);
    msg.stop();
    const [after] = await saved(ctx, [c], [g.name]);
    const plus = textsOf(msg).map((x) => TEXT.pkPlus.exec(x)).find(Boolean);
    const crit = { cp71: Number(after.pk_point) === 71, avisoMais1: !!plus && Number(plus[1]) === -4 && Number(plus[2]) === 1, respostaGm: reply.some((x) => TEXT.tickRegen.test(x)) };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, reply, texts: textsOf(msg), pkAfter: after.pk_point },
      note: `${t}: esperado (legado, Server.cpp:4872-4881): PK 70 → 71 e "_DD_PKPointPlus" (-4, Mais_1) depois de 1 passo horário (/gm tick regen 1). Visto: ${JSON.stringify(crit)}, banco ${after.pk_point}, textos ${JSON.stringify(textsOf(msg))}`,
    };
  } finally {
    await ctx.query(async (db) => {
      await db.setCharacter(g.name, { pk_point: Number(orig.pk_point) || PK_NEUTRAL, guilty: 0 });
      await restoreGmRole(db);
    });
  }
}

// ---------------------------------------------------------------- casos

const quest: QuestSpec = {
  id: '23',
  name: 'Morte, Hold e PK',
  cases: [
    {
      id: 'MO-01',
      title: 'Mortal nível 34 morre para mob: sem perda e aviso de nível baixo',
      type: 'borda',
      seed: frail({ level: 34, exp: 180_000 }),
      run: async (ctx) => {
        const msg = recordMessages(ctx.c);
        const d = await dieToMob(ctx.c, ctx);
        await sleep(2000);
        msg.stop();
        const [s] = await saved(ctx, [ctx.c], [ctx.char]);
        const crit = { morreu: d.died, semPerda: Number(s.exp) === 180_000, aviso: !!findText(msg, TEXT.belowLv20) };
        return {
          pass: Object.values(crit).every(Boolean),
          evidence: { crit, d, exp: s.exp, texts: textsOf(msg) },
          note: `${d.t}: esperado (legado, MobKilled.cpp:3263-3264): "Abaixo de nível 20 não há perda de EXP." e EXP/Hold inalterados. Visto: ${JSON.stringify(crit)}, EXP 180000 → ${s.exp}, textos ${JSON.stringify(textsOf(msg))}`,
        };
      },
    },
    {
      id: 'MO-02',
      title: 'Mortal nível 35 morre para mob: perda = min(30000, 5·faixa/22)',
      type: 'feliz',
      seed: frail({ level: 35, exp: 200_000 }),
      run: async (ctx) => {
        const want = deathLoss(35, PK_NEUTRAL, false);
        const msg = recordMessages(ctx.c);
        const d = await dieToMob(ctx.c, ctx);
        await sleep(2000);
        msg.stop();
        const [s] = await saved(ctx, [ctx.c], [ctx.char]);
        const told = findText(msg, TEXT.loseExp);
        const lost = 200_000 - Number(s.exp);
        const crit = { morreu: d.died, valor: lost === want, aviso: !!told && Number(told[1]) === want };
        return {
          pass: Object.values(crit).every(Boolean),
          evidence: { crit, d, exp: s.exp, texts: textsOf(msg) },
          note: `${d.t}: esperado (legado, MobKilled.cpp:3250-3262): Hold += ${want} e "Você perdeu ${want} pontos de experiência."; o port desconta do Exp na hora (DEADPOINT sem Hold, divergência intencional documentada no w2pp-OpenWYD#469). ` +
            `Visto: EXP 200000 → ${s.exp} (−${lost}), ${JSON.stringify(crit)}, textos ${JSON.stringify(textsOf(msg))}`,
        };
      },
    },
    {
      id: 'MO-03',
      title: 'Mortal nível 60 morto por jogador fora da cidade: perda = (5·faixa/35)/6',
      type: 'feliz',
      seed: attackerSeed(),
      run: async (ctx) => {
        const want = deathLoss(60, PK_NEUTRAL, true);
        const r = await borderKill(ctx, victimSeed());
        const lost = r.expBefore - Number(r.b.exp);
        const told = r.textsB.map((t) => TEXT.loseExp.exec(t)).find(Boolean);
        const crit = { morreu: r.killed, valor: lost === want, aviso: !!told && Number(told[1]) === want };
        return {
          pass: Object.values(crit).every(Boolean),
          evidence: { crit, ...r },
          note: `${r.t}: esperado (legado, MobKilled.cpp:3101-3105, 3229-3262): Hold += ${want} e "_DN_lose_D_exp"; o port desconta do Exp (DEADPOINT sem Hold, #469). ` +
            `Visto: EXP ${r.expBefore} → ${r.b.exp} (−${lost}), ${JSON.stringify(crit)}, textos B ${JSON.stringify(r.textsB)}`,
        };
      },
    },
    {
      id: 'MO-04',
      title: 'Arena de Armia: A mata B; B sem perda e CurKill/TotKill de A +1',
      type: 'controle',
      seed: attackerSeed(),
      timeoutMs: 8 * 60_000,
      run: async (ctx) => {
        const B = await secondChar(ctx, victimSeed());
        try {
          const a = ctx.c, b = B.c;
          if (!(await placePair(a, b, SPOT15.armiaArena, PATH15.armiaArena))) throw new Error('A e B não se viram na arena');
          await setPkMode(a, true);
          await setPkMode(b, true);
          const idA = a.self!.clientId;
          const kills = (since: number) => framesOf(b, since, Op.CreateMob).filter((f) => f.body.length >= 152 && f.body.readUInt16LE(4) === idA).map((f) => ({ cur: f.body[6 + 13], tot: f.body[6 + 14] | (f.body[6 + 15] << 8) })).at(-1);
          const k0 = kills(0) ?? { cur: 0, tot: 0 };
          const msgB = recordMessages(b);
          const since = b.mark;
          const expBefore = Number(b.self!.exp);
          const t = new Date().toISOString();
          const k = await killPlayer(a, b);
          await sleep(3000);
          msgB.stop();
          const k1 = kills(since);
          const [, sb] = await saved(ctx, [b, a], [ctx.char, B.name]);
          const crit = { morreu: k.killed, semPerda: Number(sb.exp) === expBefore, aviso: !!findText(msgB, TEXT.noExpLoss), curKill: !!k1 && k1.cur === k0.cur + 1, totKill: !!k1 && k1.tot === k0.tot + 1 };
          return {
            pass: Object.values(crit).every(Boolean),
            evidence: { crit, k0, k1, expBefore, expAfter: sb.exp, textsB: textsOf(msgB) },
            note: `${t}: esperado (legado, MobKilled.cpp:3131-3228): "Na arena não há perda de EXP", EXP de B igual, CurKill/TotKill de A +1 (MobName[13..15] do CreateMob; a leitura literal do bloco duplicado daria +2). ` +
              `Visto: ${JSON.stringify(crit)}, kills ${JSON.stringify(k0)} → ${JSON.stringify(k1)}, EXP ${expBefore} → ${sb.exp}`,
          };
        } finally {
          B.c.close();
        }
      },
    },
    {
      id: 'MO-05',
      title: 'Hold > 0: a EXP dos kills abate o Hold antes de somar',
      type: 'feliz',
      blocked: 'o port não tem extra.Hold: a perda é descontada do Exp na hora (DEADPOINT sem Hold, divergência intencional documentada em w2pp-OpenWYD#469); não há Hold para semear nem abater',
    },
    {
      id: 'MO-06',
      title: 'Restart com a cidade em Azran: HP 2 no spawn de Azran',
      type: 'feliz',
      seed: frail({ level: 40, exp: 300_000, last_city: 1 }),
      run: async (ctx) => {
        // O login nasce em Azran; tenta morrer para os Orc Arqueiro ao sul. O Restart não olha o HP (_MSG_Restart.cpp e
        // character.go:715 só exigem USER_PLAY): se o bot não morrer, o Restart ainda mostra o destino.
        const d = await dieToMob(ctx.c, ctx, { spot: SPOT.azranOrcs, level: MOB.orcArqueiro.level, path: [{ x: 2500, y: 1740 }, { x: 2496, y: 1765 }] }, 90_000);
        const r = await restart(ctx.c);
        const crit = { hp2: r.hp === 2, azran: inBox(RECALL.azran, r.x, r.y, 2) };
        return {
          pass: Object.values(crit).every(Boolean),
          evidence: { crit, d, r },
          note: `${d.t}: esperado (legado, _MSG_Restart.cpp + DoRecall): HP 2 em (2494..2508, 1707..1721). Visto: ${d.died ? 'morto' : 'vivo (os Orc Arqueiro não mataram em 90 s)'}, HP ${r.hp} em (${r.x},${r.y}), ${JSON.stringify(crit)}`,
        };
      },
    },
    {
      id: 'MO-07',
      title: 'Mortal nível 20 com a cidade em Erion: o Restart leva ao ponto de novato de Armia',
      type: 'borda',
      seed: frail({ level: 20, exp: 50_000, last_city: 2 }),
      run: async (ctx) => {
        // last_city 2: o login nasce em Erion; morre para o Meio Orc a leste da cidade.
        const d = await dieToMob(ctx.c, ctx, { spot: SPOT.meioOrc, level: MOB.meioOrc.level });
        const r = await restart(ctx.c);
        const crit = { morreu: d.died, hp2: r.hp === 2, pontoNovato: inBox(RECALL.newbie, r.x, r.y, 1) };
        return {
          pass: Object.values(crit).every(Boolean),
          evidence: { crit, d, r },
          note: `${d.t}: esperado (legado, Server.cpp:8522-8526): Mortal < 35 vai para (2109..2113, 2039..2043) em Armia, qualquer que seja a cidade. Visto: HP ${r.hp} em (${r.x},${r.y}) (Erion seria ${JSON.stringify(RECALL.erion)}), ${JSON.stringify(crit)}`,
        };
      },
    },
    {
      id: 'MO-08',
      title: 'Equip[13] 753 com 1 carga: 1ª morte zera a carga, 2ª apaga o item',
      type: 'borda',
      seed: async (db, n) => {
        await frail({ level: 40, exp: 300_000 })(db, n);
        await db.putItem(n, 'equip', 13, { index: DEATH_CHARM, eff: [[EF_SANC, 1]] });
      },
      timeoutMs: 12 * 60_000,
      run: async (ctx) => {
        const slot = () => { const it = ctx.c.self!.equip[13]; return it?.index ? { index: it.index, sanc: it.eff.find(([e]) => e === EF_SANC)?.[1] ?? 0 } : undefined; };
        const s0 = slot();
        const d1 = await dieToMob(ctx.c, ctx);
        await sleep(1500);
        const s1 = slot();
        await restart(ctx.c);
        // Restart leva a Armia; volta ao ChaosOrc para a 2ª morte.
        const d2 = await dieToMob(ctx.c, ctx);
        await sleep(1500);
        const s2 = slot();
        await saved(ctx, [ctx.c], []);
        const db13 = await ctx.query(async (db) => (await db.items(ctx.char, 'equip')).find((i) => i.slot === 13));
        const crit = { mortes: d1.died && d2.died, cargaZerada: s1?.index === DEATH_CHARM && s1.sanc === 0, apagado: !s2 && !db13 };
        return {
          pass: Object.values(crit).every(Boolean),
          evidence: { crit, s0, s1, s2, db13, d1, d2 },
          note: `${d1.t}: esperado (legado, MobKilled.cpp:3485-3503): 753 +1 → +0 na 1ª morte e some na 2ª. Visto: ${JSON.stringify(s0)} → ${JSON.stringify(s1)} → ${JSON.stringify(s2)}, banco ${JSON.stringify(db13)}`,
        };
      },
    },
    {
      id: 'MO-09',
      title: 'Morte na arena de guerra de guilda: item 431 no chão',
      type: 'borda',
      blocked: 'as áreas de guerra de guilda (WarArea, Basedef.cpp:56-60: x 141–238, y 149–230) só se alcançam pelo teleporte da guerra de guildas; o login sempre nasce no spawn da cidade (character.go:223-229) e não há caminho a pé',
    },
    {
      id: 'PK-01',
      title: 'Campo: A mata B neutro (PK 75): A perde 9 de CP',
      type: 'feliz',
      seed: attackerSeed(),
      run: pkCase({ victim: {}, want: (pk) => lostPkField(pk), label: '3·75/−25 = −9 e "_DD_PKPointMinus"' }),
    },
    {
      id: 'PK-02',
      title: 'Campo: vítima com a capa 548: A perde 27 de CP',
      type: 'borda',
      seed: attackerSeed(),
      run: pkCase({ victim: {}, cape: PK_CAPES[0], want: (pk) => lostPkField(pk, { cape: true }), label: '−9 ×3 depois do teto (capa 548 na vítima)' }),
    },
    {
      id: 'PK-03',
      title: 'Campo: vítima Guilty (PK 60): A não perde CP',
      type: 'controle',
      seed: attackerSeed(),
      run: pkCase({ victim: { pk_point: 60, guilty: 50 }, want: () => 0, label: 'vítima Guilty → Lostpk 0, sem aviso' }),
    },
    {
      id: 'PK-04',
      title: 'Campo: vítima com PK 75 continua em 75',
      type: 'controle',
      seed: attackerSeed(),
      run: pkCase({ victim: {}, want: (pk) => lostPkField(pk), label: 'vítima neutra não ganha o +1 (já está em 75)' }),
    },
    {
      id: 'PK-05',
      title: 'PK < 75 recupera 1 ponto num passo horário do RegenMob',
      type: 'feliz',
      precheck: tickRegenPrecheck,
      run: pk05,
    },
    {
      id: 'PK-06',
      title: 'Reinos opostos (Clan 7 × 8) fora de guerra: 3·pk/−20',
      type: 'feliz',
      seed: attackerSeed({ clan: 7 }),
      run: pkCase({ victim: { clan: 8, pk_point: 50 }, want: (pk) => lostPkKingdom(pk), label: 'reinos opostos, vítima PK 50: 3·50/−20 = −7 (a regra de campo daria −6)' }),
    },
    {
      id: 'XP-03',
      title: 'Mortal 60 mata Troll nível 40: multiplicador 34%',
      type: 'borda',
      seed: hunter({ level: 60, exp: 1_140_000, last_city: 2 }),
      run: expCase({ mob: MOB.troll, level: 60, spot: SPOT.troll, alt: 67, label: '2·67 − 100 = 34% (atacante ≥ 50)' }),
    },
    {
      id: 'XP-04',
      title: 'Mortal 48 (exibe 49) mata Meio Orc nível 32: sem a penalidade dura',
      type: 'borda',
      seed: hunter({ level: 48, exp: 540_000, last_city: 2 }),
      run: expCase({ mob: MOB.meioOrc, level: 48, spot: SPOT.meioOrc, alt: expMulti(49, 32), label: '33·100/49 = 67% (atacante+1 = 49 < 50)' }),
    },
    {
      id: 'XP-05',
      title: 'Arch 354 sem a quest 355 mata ChaosOrc: EXP 0',
      type: 'controle',
      seed: hunter({ level: 354, exp: 0, class_master: CLASS_MASTER.ARCH, arch_lv355: 0, arch_lv370: 0 }),
      timeoutMs: 12 * 60_000,
      run: expZeroCase({ label: 'Arch ≥ 354 sem Level355 (sem o gate o ChaosOrc 290 daria 81%)' }),
    },
    {
      id: 'XP-06',
      title: 'Celestial 39 sem a quest Lv40 mata ChaosOrc: EXP 0',
      type: 'controle',
      charClass: 0,
      seed: async (db, n) => db.setCharacter(n, { ...CEL_SEED, level: 39, exp: 0, class_master: CLASS_MASTER.CELESTIAL, celestial_lv40: 0, celestial_lv90: 0, clan: 0, last_city: 0, pk_point: PK_NEUTRAL }),
      timeoutMs: 12 * 60_000,
      run: expZeroCase({ label: 'Celestial ≥ 39 sem Lv40' }),
    },
    {
      id: 'XP-07',
      title: 'Mortal nível 1 mata Gremlin nível 4: multiplicador limitado a 200%',
      type: 'borda',
      seed: hunter({ level: 1, exp: 600 }),
      run: expCase({ mob: MOB.gremlin, level: 1, spot: SPOT.gremlins, path: [...SPOT.armiaStreet, SPOT.borderOut], alt: 250, label: '5·100/2 = 250% → 200%' }),
    },
  ],
};

export default quest;
