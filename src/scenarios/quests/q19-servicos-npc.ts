// Quest 19 — Serviços de NPC (docs/quests/19-servicos-npc.md): Mestre de Habilidade (Mestre_Haby),
// Carbuncle (os Ajudante* com MOB.Merchant 120), Curandeiro, Governo (GodGovernment, em Noatum) e
// Líder Aprendiz. Cada caso semeia o personagem pelo banco, anda até o NPC, manda o MSG_Quest
// (confirm no Parm2) e confere a resposta do NPC, o estado na hora (affects, HP/MP, inventário,
// Equip[15]) e o banco depois do relog (atributos, ScoreBonus, safiras, PK e CurKill).
//
// Governo e Curandeiro só têm rota no Go com o w2pp-OpenWYD#471: o precheck consulta o PR e deixa
// o caso ⏸️ enquanto ele não estiver mergeado (e, no caso, silêncio total do NPC = rota ausente).
import { execFileSync } from 'node:child_process';
import type { GameClient, Mob } from '../../client/GameClient.ts';
import { walkPath, walkTo } from '../../bot/movement.ts';
import { NpcError, type NpcSpec } from '../../bot/npc.ts';
import { teleportTile } from '../../bot/travel.ts';
import { dist, sleep } from '../../bot/util.ts';
import type { Db } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { HUNT_ATTRS, HUNT_GEAR, HUNT_HP, ROUTE_TO_LIDER } from '../../world/quests/03-capa-verde.ts';
import {
  AFFECT_MAX_TICKS, AFFECT_TICK_S, CARBUNCLE_AFFECTS, ROUTE_NORTH, CARBUNCLE_LEVEL, CLASS_MASTER, CURANDEIRO_SPOT, governmentLegacy, ITEM, mestreHabReset, NPC, PR_ROTAS,
  sapphireValue, SAY, scoreBonus, STAT_SAPPHIRE, type Stats,
} from '../../world/quests/19-servicos-npc.ts';
import { TELEPORT } from '../../world/quest256.ts';
import { carryOf } from './helpers.ts';
import type { CaseCtx, QuestCase, QuestSpec } from './runner.ts';

type Pt = { x: number; y: number };
const pos = (c: GameClient): Pt => ({ x: c.self!.x, y: c.self!.y });

// ---------------------------------------------------------------- clique no NPC

interface Click {
  t: string;
  npc: string;
  npcId: number;
  at: Pt;
  confirm: number;
  texts: string[];
  notices: number[];
  /** Opcodes recebidos depois do clique (hex). */
  ops: string[];
}

/** O NPC perto da posição dele (pelo nome, senão o não-jogador mais perto). */
async function findNpc(c: GameClient, npc: NpcSpec): Promise<Mob> {
  for (let i = 0; i < 12; i++) {
    const near = [...c.mobs.values()].filter((m) => !m.isPlayer && dist(m.x, m.y, npc.pos.x, npc.pos.y) <= 4);
    const found = near.find((m) => m.name === npc.name) ?? near.sort((a, b) => dist(a.x, a.y, npc.pos.x, npc.pos.y) - dist(b.x, b.y, npc.pos.x, npc.pos.y))[0];
    if (found) return found;
    await sleep(500);
  }
  throw new NpcError(`NPC ${npc.name} não apareceu perto de (${npc.pos.x},${npc.pos.y})`);
}

/** Anda até o NPC, guarda o id, vai para `at` (se dado) e manda o MSG_Quest; observa `waitMs`. */
async function click(ctx: CaseCtx, npc: NpcSpec, o: { confirm?: number; at?: Pt; waitMs?: number; route?: Pt[]; away?: Pt[] } = {}): Promise<Click> {
  const c = ctx.c;
  if (o.route) await walkPath(c, o.route);
  await walkTo(c, npc.stand.x, npc.stand.y);
  const ent = await findNpc(c, npc);
  if (o.away) await walkPath(c, o.away);
  if (o.at) await walkTo(c, o.at.x, o.at.y);
  await sleep(800);
  const at = pos(c);
  const since = c.mark;
  c.send(Op.Quest, P.quest(ent.id, o.confirm ?? 0));
  await sleep(o.waitMs ?? 3000);
  const frames = c.framesSince(since);
  const r: Click = {
    t: new Date().toISOString(), npc: npc.name, npcId: ent.id, at, confirm: o.confirm ?? 0,
    texts: frames.filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body)),
    notices: frames.filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body)),
    ops: [...new Set(frames.map((f) => `0x${f.header.type.toString(16)}`))],
  };
  ctx.log.info(`clique em ${npc.name}`, r as unknown as Record<string, unknown>);
  return r;
}

const said = (k: Click, re: RegExp) => k.texts.some((t) => re.test(t));
const answer = (k: Click) => (k.texts.length ? `"${k.texts.join(' | ')}"` : k.notices.length ? `notices ${k.notices.join(',')}` : 'sem resposta');
const t0 = (k: Click) => k.t.slice(11, 19);

// ---------------------------------------------------------------- precheck do #471

let pr471: string | undefined | null = null;
/** ⏸️ enquanto o PR das rotas (Governo/Curandeiro) não estiver mergeado no servidor. */
async function needs471(): Promise<string | undefined> {
  if (process.env.WYD_ASSUME_471 === '1') return undefined;
  if (pr471 !== null) return pr471;
  try {
    const out = execFileSync('gh', ['pr', 'view', '471', '-R', 'Jean1dev/w2pp-OpenWYD', '--json', 'state'], { encoding: 'utf8' });
    const state = (JSON.parse(out) as { state: string }).state;
    pr471 = state === 'MERGED' ? undefined : `rota ausente no Go: depende do ${PR_ROTAS} (estado ${state}, ainda não deployado); issues #460/#461`;
  } catch (e) {
    pr471 = `não deu para consultar o ${PR_ROTAS} (${e instanceof Error ? e.message.split('\n')[0] : e}); rode com WYD_ASSUME_471=1 depois do deploy`;
  }
  return pr471;
}
/** Resposta nenhuma: o deploy ainda não tem a rota (o #471 mergeado mas não publicado). */
const silentNote = (k: Click) => (!k.texts.length && !k.notices.length ? ` (silêncio total: deploy sem a rota do ${PR_ROTAS}?)` : '');

// ---------------------------------------------------------------- Mestre de Habilidade

const TK_BASE: Stats = [8, 4, 7, 6];
const MH_LEVEL = 99;

interface MhSeed {
  stats: Stats;
  packs?: number;
  units?: number;
  retorno?: boolean;
  weapon?: boolean;
}

async function seedMh(db: Db, n: string, s: MhSeed): Promise<void> {
  const [str, int, dex, con] = s.stats;
  await db.setCharacter(n, {
    level: MH_LEVEL, exp: 0, coin: 1000, class_master: CLASS_MASTER.MORTAL, str, int, dex, con, score_bonus: scoreBonus(0, MH_LEVEL, s.stats),
    max_hp: 2000, hp: 2000, max_mp: 500, mp: 500,
  });
  for (let i = 1; i < 8; i++) await db.clearItem(n, 'equip', i);
  if (s.weapon) await db.putItem(n, 'equip', 6, { index: ITEM.arma });
  for (let i = 0; i < 30; i++) await db.clearItem(n, 'carry', i);
  let slot = 0;
  if (s.retorno) await db.putItem(n, 'carry', slot++, { index: ITEM.retornoHabilidade });
  for (let i = 0; i < (s.packs ?? 0); i++) await db.putItem(n, 'carry', slot++, { index: ITEM.pacoteSafiras });
  for (let i = 0; i < (s.units ?? 0); i++) await db.putItem(n, 'carry', slot++, { index: ITEM.safira });
}

interface MhSaved {
  stats: Stats;
  scoreBonus: number;
  sapphires: number;
  retorno: number;
}

async function mhSaved(ctx: CaseCtx): Promise<MhSaved> {
  return ctx.query(async (db, n) => {
    const ch = await db.character(n);
    const carry = await db.items(n, 'carry');
    return { stats: [ch.str, ch.int, ch.dex, ch.con], scoreBonus: ch.score_bonus, sapphires: sapphireValue(carry), retorno: carry.filter((x) => x.index === ITEM.retornoHabilidade).length };
  });
}

interface MhRun {
  clicks: Click[];
  live: { sapphires: number; retorno: number; affects: number[] };
  saved: MhSaved;
}

/** Visita(s) ao Mestre_Haby e o banco depois do relog. */
async function visitMh(ctx: CaseCtx, confirm: number, times = 1, weapon = false): Promise<MhRun> {
  // O 1º login equipa o kit inicial nos Equip[1..7] vazios (q12 noStarterHelm): sai e limpa de novo.
  await ctx.reseed(async (db, n) => { for (let i = 1; i < 8; i++) if (!(weapon && i === 6)) await db.clearItem(n, 'equip', i); });
  const clicks: Click[] = [];
  for (let i = 0; i < times; i++) clicks.push(await click(ctx, NPC.mestreHab, { confirm }));
  const carry = carryOf(ctx.c);
  const live = { sapphires: sapphireValue(carry), retorno: carry.filter((x) => x.index === ITEM.retornoHabilidade).length, affects: ctx.c.self!.affects.map((a) => a.type) };
  await ctx.relog();
  return { clicks, live, saved: await mhSaved(ctx) };
}

const fmtStats = (s: Stats) => `FOR ${s[0]} INT ${s[1]} DES ${s[2]} CON ${s[3]}`;
const eqStats = (a: Stats, b: Stats) => a.every((v, i) => v === b[i]);
/** Arma_Mágica (skill 44) é o AffectType 9. */
const AFFECT_44 = 9;

/** Reset pago: atributos e ScoreBonus esperados, safiras/retorno esperados e a fala de sucesso. */
function mhReset(r: MhRun, seed: Stats, want: { stats: Stats; sapphires: number; retorno?: number }) {
  const wantBonus = scoreBonus(0, MH_LEVEL, want.stats);
  const last = r.clicks[r.clicks.length - 1];
  const pass = eqStats(r.saved.stats, want.stats) && r.saved.scoreBonus === wantBonus && r.saved.sapphires === want.sapphires &&
    r.saved.retorno === (want.retorno ?? 0) && r.clicks.every((k) => said(k, SAY.statInit)) && r.live.affects.includes(AFFECT_44);
  const note = `${t0(r.clicks[0])} UTC: ${fmtStats(seed)} (bônus ${scoreBonus(0, MH_LEVEL, seed)}) → banco ${fmtStats(r.saved.stats)} (bônus ${r.saved.scoreBonus}), ` +
    `safiras ${r.saved.sapphires}, retorno ${r.saved.retorno}, affect 44 ${r.live.affects.includes(AFFECT_44) ? 'sim' : 'não'}; ${r.clicks.map(answer).join(' / ')}` +
    (pass ? '' : `; esperado ${fmtStats(want.stats)} (bônus ${wantBonus}), safiras ${want.sapphires}`);
  return { pass, evidence: r as unknown as Record<string, unknown>, note };
}

/** Recusa: a fala do legado e nada muda no banco. */
function mhRefuse(r: MhRun, seed: Stats, sapphires: number, re: RegExp) {
  const k = r.clicks[0];
  const pass = said(k, re) && eqStats(r.saved.stats, seed) && r.saved.sapphires === sapphires;
  return { pass, evidence: r as unknown as Record<string, unknown>, note: `${t0(k)} UTC: ${answer(k)}; banco ${fmtStats(r.saved.stats)}, safiras ${r.saved.sapphires}${pass ? ' (nada muda)' : ''}` };
}

const plus = (s: number): Stats => [TK_BASE[0] + s, TK_BASE[1], TK_BASE[2], TK_BASE[3]];

const mhCases: QuestCase[] = [
  {
    id: 'MH-01', title: 'Reset com 30 safiras', type: 'feliz',
    seed: (db, n) => seedMh(db, n, { stats: plus(150), units: STAT_SAPPHIRE }),
    run: async (ctx) => mhReset(await visitMh(ctx, 1), plus(150), { stats: mestreHabReset(0, plus(150)), sapphires: 0 }),
  },
  {
    id: 'MH-02', title: 'Confirm 0 só cota o preço', type: 'controle',
    seed: (db, n) => seedMh(db, n, { stats: plus(150), units: STAT_SAPPHIRE }),
    run: async (ctx) => mhRefuse(await visitMh(ctx, 0), plus(150), STAT_SAPPHIRE, SAY.wantStatInit(STAT_SAPPHIRE)),
  },
  {
    id: 'MH-03', title: 'Arma equipada', type: 'controle',
    seed: (db, n) => seedMh(db, n, { stats: plus(150), units: STAT_SAPPHIRE, weapon: true }),
    run: async (ctx) => mhRefuse(await visitMh(ctx, 1, 1, true), plus(150), STAT_SAPPHIRE, SAY.cantWithArmor),
  },
  {
    id: 'MH-04', title: '29 safiras', type: 'controle',
    seed: (db, n) => seedMh(db, n, { stats: plus(150), packs: 2, units: 9 }),
    run: async (ctx) => mhRefuse(await visitMh(ctx, 1), plus(150), 29, SAY.needSapphire(STAT_SAPPHIRE)),
  },
  {
    id: 'MH-05', title: '3 Pacotes de safiras', type: 'borda',
    seed: (db, n) => seedMh(db, n, { stats: plus(150), packs: 3 }),
    run: async (ctx) => mhReset(await visitMh(ctx, 1), plus(150), { stats: mestreHabReset(0, plus(150)), sapphires: 0 }),
  },
  {
    id: 'MH-06', title: 'Retorno da Habilidade sem safiras', type: 'feliz',
    seed: (db, n) => seedMh(db, n, { stats: plus(150), retorno: true }),
    run: async (ctx) => mhReset(await visitMh(ctx, 1), plus(150), { stats: mestreHabReset(0, plus(150)), sapphires: 0, retorno: 0 }),
  },
  {
    id: 'MH-07', title: 'Atributos na base', type: 'borda',
    seed: (db, n) => seedMh(db, n, { stats: TK_BASE, units: STAT_SAPPHIRE }),
    run: async (ctx) => mhReset(await visitMh(ctx, 1), TK_BASE, { stats: TK_BASE, sapphires: 0 }),
  },
  {
    id: 'MH-08', title: 'FOR +250 em duas visitas', type: 'borda',
    seed: (db, n) => seedMh(db, n, { stats: plus(250), packs: 6 }),
    run: async (ctx) => mhReset(await visitMh(ctx, 1, 2), plus(250), { stats: plus(50), sapphires: 0 }),
  },
];

// ---------------------------------------------------------------- Carbuncle

async function seedCarb(db: Db, n: string, classMaster: number, level: number): Promise<void> {
  await db.setCharacter(n, { level, exp: 0, class_master: classMaster, max_hp: 2000, hp: 2000, max_mp: 500, mp: 500 });
  await db.setAffects(n, []);
}

type Aff = { type: number; value: number; level: number; time: number };
const carbTypes: number[] = CARBUNCLE_AFFECTS.map((a) => a.type);
const carbAffects = (c: GameClient): Aff[] => c.self!.affects.filter((a) => carbTypes.includes(a.type));
const fmtAff = (l: Aff[]) => (l.length ? l.map((a) => `${a.type}:${a.value}/nv${a.level}/t${a.time}`).join(' ') : 'nenhum');

/** Nível do seed: o Ajudante fica no Campo de Treino, que só deixa entrar até o nível 35. */
const FIELD_LEVEL = 30;

/**
 * Clica no Carbuncle. Com `level` (acima do limite do campo), entra no campo com o nível do seed,
 * guarda o id do Ajudante, sai, grava o nível no banco e volta: se o login põe o personagem de volta
 * ao lado do NPC, clica dali; senão manda o MSG_Quest com o id guardado (o legado não confere distância).
 */
async function carbClick(ctx: CaseCtx, level?: number, classMaster: number = CLASS_MASTER.MORTAL) {
  let relogAt: Pt | undefined;
  if (level !== undefined) {
    await walkPath(ctx.c, ROUTE_NORTH);
    await walkTo(ctx.c, NPC.carbuncle.stand.x, NPC.carbuncle.stand.y);
    const ent = await findNpc(ctx.c, NPC.carbuncle);
    await ctx.reseed((db, n) => db.setCharacter(n, { level, class_master: classMaster }));
    relogAt = pos(ctx.c);
    await sleep(1500);
    const before = carbAffects(ctx.c);
    const since = ctx.c.mark;
    ctx.c.send(Op.Quest, P.quest(ent.id, 0));
    await sleep(3000);
    const frames = ctx.c.framesSince(since);
    const k: Click = {
      t: new Date().toISOString(), npc: NPC.carbuncle.name, npcId: ent.id, at: pos(ctx.c), confirm: 0,
      texts: frames.filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body)),
      notices: frames.filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body)),
      ops: [...new Set(frames.map((f) => `0x${f.header.type.toString(16)}`))],
    };
    ctx.log.info('clique no Carbuncle depois do relog', k as unknown as Record<string, unknown>);
    return { k, before, after: carbAffects(ctx.c), relogAt, storedLevel: ctx.c.self!.level };
  }
  const before = carbAffects(ctx.c);
  const k = await click(ctx, NPC.carbuncle, { route: ROUTE_NORTH });
  return { k, before, after: carbAffects(ctx.c), relogAt, storedLevel: ctx.c.self!.level };
}

function carbRefuse(r: Awaited<ReturnType<typeof carbClick>>, who: string) {
  const pass = said(r.k, SAY.levelLimit2) && r.after.length === 0;
  return { pass, evidence: r as unknown as Record<string, unknown>, note: `${t0(r.k)} UTC, ${who}${r.relogAt ? ` (clique de (${r.relogAt.x},${r.relogAt.y}) depois do relog)` : ''}: ${answer(r.k)}; affects ${fmtAff(r.after)}${pass ? '' : ' (esperado _NN_Level_Limit2 "Seu nível não permite o uso disto." e nenhum buff)'}` };
}

const carbCases: QuestCase[] = [
  {
    id: 'CB-01', title: 'Mortal nível 99 recebe os buffs', type: 'feliz',
    seed: (db, n) => seedCarb(db, n, CLASS_MASTER.MORTAL, FIELD_LEVEL),
    run: async (ctx) => {
      const r = await carbClick(ctx, 99);
      const got = new Set(r.after.map((a) => a.type));
      const pass = said(r.k, SAY.carbuncle) && carbTypes.every((t) => got.has(t)) && r.after.every((a) => a.level === CARBUNCLE_LEVEL);
      return { pass, evidence: r as unknown as Record<string, unknown>, note: `${t0(r.k)} UTC, Mortal armazenado 99 (clique de (${r.relogAt?.x},${r.relogAt?.y}) depois do relog): ${answer(r.k)}; affects ${fmtAff(r.after)}${pass ? '' : ` (esperado tipos ${carbTypes.join('/')} nv ${CARBUNCLE_LEVEL} e "Sente-se mais forte agora")`}` };
    },
  },
  {
    id: 'CB-02', title: 'Mortal nível 100', type: 'borda',
    seed: (db, n) => seedCarb(db, n, CLASS_MASTER.MORTAL, FIELD_LEVEL),
    run: async (ctx) => carbRefuse(await carbClick(ctx, 100), 'Mortal armazenado 100'),
  },
  {
    id: 'CB-03', title: 'Celestial de nível baixo', type: 'controle',
    seed: (db, n) => seedCarb(db, n, CLASS_MASTER.MORTAL, FIELD_LEVEL),
    run: async (ctx) => carbRefuse(await carbClick(ctx, 10, CLASS_MASTER.CELESTIAL), 'Celestial armazenado 10'),
  },
  {
    // Mortal armazenado 30: abaixo do FREEEXP 35, para o Go também aplicar o buff e a duração ser comparável.
    // Informativo (decisão do dono, 2026-12-14): o teto de 75 ticks da #229 (AffectDuration.MaxTicks) corta os
    // buffs longos do Carbuncle (legado: Time 604). Exige o tipo 2 do legado (Time 64, some em ~512 s) e aceita
    // nos tipos 11/9/15 o Time do legado ou o teto, anotando qual veio.
    id: 'CB-04', title: 'Duração dos buffs até expirar', type: 'borda', timeoutMs: 16 * 60_000,
    seed: (db, n) => seedCarb(db, n, CLASS_MASTER.MORTAL, FIELD_LEVEL),
    run: async (ctx) => {
      const r = await carbClick(ctx);
      const start = Date.now();
      const samples: { s: number; affects: Aff[] }[] = [{ s: 0, affects: carbAffects(ctx.c) }];
      const speed0 = r.after.find((a) => a.type === 2);
      let speedGoneS: number | undefined;
      const limitS = 13 * 60;
      while ((Date.now() - start) / 1000 < limitS) {
        await sleep(10_000);
        const s = Math.round((Date.now() - start) / 1000);
        const now = carbAffects(ctx.c);
        if (JSON.stringify(now) !== JSON.stringify(samples[samples.length - 1].affects)) samples.push({ s, affects: now });
        if (speed0 && !now.some((a) => a.type === 2)) { speedGoneS = s; break; }
        if (!speed0) break;
      }
      const want = CARBUNCLE_AFFECTS.map((a) => ({ type: a.type, time: a.time }));
      const near = (a: number, b: number) => Math.abs(a - b) <= 2;
      // O tipo 2 (o primeiro) tem de bater com o legado; nos outros vale o legado ou o teto da #229.
      const capped = want.slice(1).filter((w) => r.after.some((a) => a.type === w.type && near(a.time, AFFECT_MAX_TICKS)));
      const timesOk = want.every((w, i) => r.after.some((a) => a.type === w.type && (near(a.time, w.time) || (i > 0 && near(a.time, AFFECT_MAX_TICKS)))));
      const wantSpeedS = CARBUNCLE_AFFECTS[0].time * AFFECT_TICK_S;
      const unit = speed0 && speedGoneS ? speedGoneS / speed0.time : undefined;
      const durOk = speedGoneS !== undefined && Math.abs(speedGoneS - wantSpeedS) <= 40;
      const pass = timesOk && durOk;
      return {
        pass,
        evidence: { ...r, samples, speedGoneS, unitSeconds: unit, legacy: { affects: want, speedSeconds: wantSpeedS, tickSeconds: AFFECT_TICK_S } },
        note: `${t0(r.k)} UTC, Mortal armazenado 30: ${answer(r.k)}; affects ${fmtAff(r.after)}; tipo 2 sumiu ${speedGoneS !== undefined ? `em ${speedGoneS} s` : `não sumiu em ${limitS} s`}` +
          `${unit ? ` (≈${unit.toFixed(1)} s por unidade)` : ''}; legado: tipos 2/11/9/15 com Time 64/604/604/604 nv 100, 8 s por unidade (tipo 2 some em ${wantSpeedS} s, os outros em ~80 min)` +
          `${capped.length ? `; informativo: tipos ${capped.map((w) => w.type).join('/')} no teto de ${AFFECT_MAX_TICKS} ticks da #229` : ''}`,
      };
    },
  },
];

// ---------------------------------------------------------------- Curandeiro

const CU_HP = 2000, CU_MP = 500;
async function seedCu(db: Db, n: string, level = 50): Promise<void> {
  await db.setCharacter(n, { level, coin: 1000, class_master: CLASS_MASTER.MORTAL, max_hp: CU_HP, hp: 60, max_mp: CU_MP, mp: 10 });
}

async function cuClick(ctx: CaseCtx, at: Pt, away?: Pt[]) {
  const me = ctx.c.self!;
  const k = await click(ctx, NPC.curandeiro, { at, away });
  await sleep(500);
  return { k, hp: { now: me.hp, max: me.maxHp }, mp: { now: me.mp, max: me.maxMp }, coin: me.coin };
}
type CuRun = Awaited<ReturnType<typeof cuClick>>;
const fmtCu = (r: CuRun) => `HP ${r.hp.now}/${r.hp.max}, MP ${r.mp.now}/${r.mp.max}, gold ${r.coin}`;
const full = (r: CuRun) => r.hp.now === r.hp.max && r.mp.now === r.mp.max;

function cuRefuse(r: CuRun, re: RegExp, what: string) {
  const pass = said(r.k, re) && !full(r);
  return { pass, evidence: r as unknown as Record<string, unknown>, note: `${t0(r.k)} UTC em (${r.k.at.x},${r.k.at.y}): ${answer(r.k)}${silentNote(r.k)}; ${fmtCu(r)}${pass ? '' : ` (esperado ${what} e HP/MP sem cura)`}` };
}

const cuCases: QuestCase[] = [
  {
    id: 'CU-01', title: 'Cura em Armia', type: 'feliz', precheck: needs471, seed: seedCu,
    run: async (ctx) => {
      const r = await cuClick(ctx, CURANDEIRO_SPOT.cura);
      const pass = said(r.k, SAY.curaOk) && full(r) && r.coin === 1000;
      return { pass, evidence: r as unknown as Record<string, unknown>, note: `${t0(r.k)} UTC em (${r.k.at.x},${r.k.at.y}): ${answer(r.k)}${silentNote(r.k)}; ${fmtCu(r)}` };
    },
  },
  {
    // Nível 30: o Campo de Treino (fora de Armia, Y < 2052) só deixa entrar até o nível 35; com 50 o bot fica preso no portão.
    id: 'CU-02', title: 'Fora de Armia', type: 'controle', precheck: needs471, seed: (db, n) => seedCu(db, n, 30),
    run: async (ctx) => cuRefuse(await cuClick(ctx, CURANDEIRO_SPOT.fora, ROUTE_NORTH.slice(0, 3)), SAY.onlyVillage, '_NN_OnlyVillage "Apenas na cidade."'),
  },
  {
    id: 'CU-03', title: 'Armia com X = 2115', type: 'borda', precheck: needs471, seed: seedCu,
    run: async (ctx) => cuRefuse(await cuClick(ctx, CURANDEIRO_SPOT.aproxime), SAY.aproxime, '"Aproxime-se"'),
  },
];

// ---------------------------------------------------------------- Governo

async function seedGv(db: Db, n: string, curKill: number, pk: number): Promise<void> {
  await db.setCharacter(n, { level: 50, coin: 5000, class_master: CLASS_MASTER.MORTAL, max_hp: 2000, hp: 2000, cur_kill: curKill, pk_point: pk });
}

async function gvRun(ctx: CaseCtx, curKill: number, pk: number) {
  await teleportTile(ctx.c, ctx.log, TELEPORT.armiaToNoatum, 'Armia → Noatum');
  const k = await click(ctx, NPC.governo);
  await ctx.relog();
  const saved = await ctx.query(async (db, n) => { const ch = await db.character(n); return { curKill: ch.cur_kill, pk: ch.pk_point }; });
  const want = governmentLegacy(curKill, pk);
  return { k, seed: { curKill, pk }, want, saved };
}

function gvCheck(r: Awaited<ReturnType<typeof gvRun>>) {
  const ok = r.saved.curKill === r.want.curKill && r.saved.pk === r.want.pk;
  const pass = ok && (r.want.converted ? !said(r.k, SAY.moreKill) : said(r.k, SAY.moreKill));
  return {
    pass, evidence: r as unknown as Record<string, unknown>,
    note: `${t0(r.k)} UTC: CurKill ${r.seed.curKill}, PK ${r.seed.pk} → banco CurKill ${r.saved.curKill}, PK ${r.saved.pk}; ${answer(r.k)}${silentNote(r.k)}${pass ? '' : `; esperado CurKill ${r.want.curKill}, PK ${r.want.pk}${r.want.converted ? '' : ' e _NN_MOREKILLPOINT'}`}`,
  };
}

const gvCases: QuestCase[] = [
  { id: 'GV-01', title: 'CurKill 100 e PK 140: teto 150', type: 'borda', precheck: needs471, seed: (db, n) => seedGv(db, n, 100, 140), run: async (ctx) => gvCheck(await gvRun(ctx, 100, 140)) },
  { id: 'GV-02', title: 'CurKill 99', type: 'controle', precheck: needs471, seed: (db, n) => seedGv(db, n, 99, 75), run: async (ctx) => gvCheck(await gvRun(ctx, 99, 75)) },
  { id: 'GV-03', title: 'CurKill 250: uma conversão por clique', type: 'feliz', precheck: needs471, seed: (db, n) => seedGv(db, n, 250, 75), run: async (ctx) => gvCheck(await gvRun(ctx, 250, 75)) },
];

// ---------------------------------------------------------------- Líder Aprendiz

async function seedLa(db: Db, n: string, classMaster: number, level: number, cape = false): Promise<void> {
  await db.setCharacter(n, { level, exp: 0, coin: 1000, class_master: classMaster, ...HUNT_ATTRS, max_hp: HUNT_HP, hp: HUNT_HP, max_mp: 800, mp: 800 });
  for (const [slot, index] of Object.entries(HUNT_GEAR)) await db.putItem(n, 'equip', Number(slot), { index });
  if (cape) await db.putItem(n, 'equip', 15, { index: ITEM.mantoDoAprendiz });
  else await db.clearItem(n, 'equip', 15);
}

async function laRun(ctx: CaseCtx) {
  await walkPath(ctx.c, ROUTE_TO_LIDER);
  const k = await click(ctx, NPC.liderAprendiz);
  const live15 = ctx.c.self!.equip[15]?.index ?? 0;
  await ctx.relog();
  const saved15 = await ctx.query(async (db, n) => (await db.items(n, 'equip')).find((x) => x.slot === 15)?.index ?? 0);
  return { k, live15, saved15 };
}

function laRefuse(r: Awaited<ReturnType<typeof laRun>>, re: RegExp, cape: number, who: string) {
  const pass = said(r.k, re) && r.live15 === cape && r.saved15 === cape;
  return { pass, evidence: r as unknown as Record<string, unknown>, note: `${t0(r.k)} UTC, ${who}: ${answer(r.k)}; Equip[15] ${r.live15 || 'vazio'} (banco ${r.saved15 || 'vazio'})` };
}

const laCases: QuestCase[] = [
  {
    id: 'LA-01', title: 'Arch 120 sem capa', type: 'feliz',
    seed: (db, n) => seedLa(db, n, CLASS_MASTER.ARCH, 120),
    run: async (ctx) => {
      const r = await laRun(ctx);
      const pass = r.live15 === ITEM.mantoDoAprendiz && r.saved15 === ITEM.mantoDoAprendiz && said(r.k, SAY.playQuest);
      return { pass, evidence: r as unknown as Record<string, unknown>, note: `${t0(r.k)} UTC, Arch armazenado 120: ${answer(r.k)}; Equip[15] ${r.live15 || 'vazio'} (banco ${r.saved15 || 'vazio'})` };
    },
  },
  { id: 'LA-02', title: 'Mortal', type: 'controle', seed: (db, n) => seedLa(db, n, CLASS_MASTER.MORTAL, 120), run: async (ctx) => laRefuse(await laRun(ctx), SAY.needArch, 0, 'Mortal armazenado 120') },
  { id: 'LA-03', title: 'Arch 150', type: 'borda', seed: (db, n) => seedLa(db, n, CLASS_MASTER.ARCH, 150), run: async (ctx) => laRefuse(await laRun(ctx), SAY.levelLimit2, 0, 'Arch armazenado 150') },
  { id: 'LA-04', title: 'Arch 120 com capa', type: 'controle', seed: (db, n) => seedLa(db, n, CLASS_MASTER.ARCH, 120, true), run: async (ctx) => laRefuse(await laRun(ctx), SAY.doneAlready, ITEM.mantoDoAprendiz, 'Arch armazenado 120 com o 4006') },
];

const quest: QuestSpec = {
  id: '19',
  name: 'Serviços de NPC: Mestre de Habilidade, Carbuncle, Curandeiro, Governo e Líder Aprendiz',
  cases: [...carbCases, ...cuCases, ...gvCases, ...laCases, ...mhCases],
};

export default quest;
