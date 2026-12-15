// Quest 18 — Vida da montaria (docs/quests/18-vida-montaria.md, issue #21).
//
// Cada caso é um personagem novo com a montaria (ovo, cria ou adulta) semeada no Equip[14] pelo banco, com o
// estado nos efeitos do item (HP, nível, vitalidade, ração, abates: world/quests/18-vida-montaria.ts). O bot usa o
// item (MSG_UseItem com DestType 0/DestPos 14), fala com o NPC (MSG_Quest) ou deixa a cria caçar no Campo de
// Treino, e confere o slot 14 ao vivo (SendItem) e no banco depois do relog.
//
// Ração, Âmago, Restaurador/Catalisador e absorção dependem do w2pp-OpenWYD#472; o Mestre de Montaria, do #471.
// Enquanto não estão no ar, o `precheck` sonda o servidor uma vez por execução (conta descartável) e os casos
// viram ⏸️ com o link do PR.
import type { GameClient, Mob, Received } from '../../client/GameClient.ts';
import { Logger } from '../../client/logger.ts';
import type { BotConfig } from '../../config.ts';
import { signupAccount } from '../../bot/account.ts';
import { enterTrainingField } from '../../bot/grind.ts';
import { stepTo, walkTo } from '../../bot/movement.ts';
import { approachNpc, type NpcSpec } from '../../bot/npc.ts';
import { createCharacter, enterWorld, login } from '../../bot/session.ts';
import { teleportTile } from '../../bot/travel.ts';
import { dist, sleep } from '../../bot/util.ts';
import type { Db, SeedItem } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { TELEPORT } from '../../world/quest256.ts';
import { isInTrainingField } from '../../world/trainingField.ts';
import {
  absorbConsistent, adultBonus, binomialOk, CITY, EF_AMOUNT, EF_INCUDELAY, ITEM, killCounts, type MountState, MOUNT_SLOT,
  mountEff, NPC, OP_SOUND_EFFECT, PRICE, readMount, SOUND_RACAO,
} from '../../world/quests/18-vida-montaria.ts';
import { newCharName } from '../common.ts';
import type { CaseCtx, CaseResult, QuestCase, QuestSpec } from './runner.ts';

const PR472 = 'https://github.com/Jean1dev/w2pp-OpenWYD/pull/472';
const PR471 = 'https://github.com/Jean1dev/w2pp-OpenWYD/pull/471';
const SRC = 20; // slot do Carry onde vai o item usado
const SRC2 = 21;
const MIN = 60_000;

// ---------------------------------------------------------------- seed

interface Base {
  coin?: number;
  city?: number;
  level?: number;
  con?: number;
  maxHp?: number;
  /** Tira as armas do kit inicial (Equip[6]/[7]) para o golpe do bot não matar o mob. */
  unarmed?: boolean;
}

async function base(db: Db, ch: string, b: Base = {}): Promise<void> {
  await db.setCharacter(ch, { coin: b.coin ?? 1000, last_city: b.city ?? CITY.armia, ...(b.level !== undefined ? { level: b.level } : {}), ...(b.con !== undefined ? { con: b.con } : {}), ...(b.maxHp ? { max_hp: b.maxHp, hp: b.maxHp } : {}) });
}

const mountItem = (index: number, m: Partial<MountState>): SeedItem => ({ index, eff: mountEff(m) });
const stack = (index: number, amount = 1): SeedItem => ({ index, eff: amount > 1 ? [[EF_AMOUNT, amount]] : [] });

/** Montaria no Equip[14] e itens no Carry. */
const seedMount = (mount: SeedItem | undefined, carry: [number, SeedItem][] = [], b: Base = {}) => async (db: Db, ch: string) => {
  await base(db, ch, b);
  if (b.unarmed) for (const slot of [6, 7]) await db.clearItem(ch, 'equip', slot);
  if (mount) await db.putItem(ch, 'equip', MOUNT_SLOT, mount);
  for (const [slot, it] of carry) await db.putItem(ch, 'carry', slot, it);
};

// ---------------------------------------------------------------- leitura

const fmtItem = (it: { index: number; eff: [number, number][] } | undefined) => {
  if (!it?.index) return 'vazio';
  if (it.index >= 2330 && it.index < 2390) { const m = readMount(it.eff); return `${it.index} {hp ${m.hp}, nv ${m.level}, vit ${m.vit}, ração ${m.racao}, abates ${m.kills}}`; }
  return `${it.index}${it.eff.some(([e]) => e) ? ` ${JSON.stringify(it.eff.filter(([e]) => e))}` : ''}`;
};
const liveMount = (c: GameClient) => c.self!.equip[MOUNT_SLOT];
const liveCarry = (c: GameClient, slot: number) => c.self!.carry[slot];

async function dbMount(ctx: CaseCtx): Promise<{ index: number; eff: [number, number][] }> {
  return ctx.query(async (db, ch) => (await db.items(ch, 'equip')).find((x) => x.slot === MOUNT_SLOT) ?? { index: 0, eff: [] });
}
async function dbCarry(ctx: CaseCtx, slot: number): Promise<{ index: number; eff: [number, number][]; expiresAt?: Date }> {
  return ctx.query(async (db, ch) => (await db.items(ch, 'carry')).find((x) => x.slot === slot) ?? { index: 0, eff: [] });
}

interface Reply {
  t: string;
  texts: string[];
  notices: number[];
  sounds: number[];
  srcBack: boolean;
  mountSent: boolean;
}

function replyOf(c: GameClient, since: number, src?: number): Reply {
  const fr = c.framesSince(since);
  const items = fr.filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body));
  return {
    t: new Date().toISOString(),
    texts: fr.filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body)),
    notices: fr.filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body)),
    sounds: fr.filter((f) => f.header.type === OP_SOUND_EFFECT && f.body.length >= 4).map((f) => f.body.readInt32LE(0)),
    srcBack: src !== undefined && items.some((x) => x.place === P.PLACE_CARRY && x.slot === src && x.item.index !== 0),
    mountSent: items.some((x) => x.place === P.PLACE_EQUIP && x.slot === MOUNT_SLOT),
  };
}

/** Usa o item do Carry[src] sobre o Equip[14] (ou outro destino) e espera a resposta. */
async function useOn(c: GameClient, src: number, dest = MOUNT_SLOT, destType = P.PLACE_EQUIP, waitMs = 2500): Promise<Reply> {
  const since = c.mark;
  c.send(Op.UseItem, P.useItemOn(src, dest, destType));
  await sleep(waitMs);
  return replyOf(c, since, src);
}

const txt = (r: Reply) => `${r.texts.length ? `textos [${r.texts.join(' | ')}]` : 'sem texto'}${r.notices.length ? `, notices [${r.notices.join(',')}]` : ''}`;
const has = (r: Reply, re: RegExp) => r.texts.some((t) => re.test(t));

// ---------------------------------------------------------------- sonda dos PRs não deployados

interface Probe {
  r472?: string;
  r471?: string;
}

let probe: Promise<Probe> | undefined;

/**
 * Uma conta descartável em Erion com um Lobo adulto vivo (HP 10000, ração 50) e uma Ração de Lobo: sem SendItem
 * do Equip[14] depois do UseItem, a ração não tem rota (w2pp-OpenWYD#453, corrigido no #472); sem fala do
 * M._de_Montaria ao clicar com a montaria viva, o Merchant 58 não tem rota (#457, corrigido no #471).
 */
async function runProbe(db: Db): Promise<Probe> {
  const log = new Logger('quest').child('sonda-18');
  const acc = await signupAccount();
  const cfg: BotConfig = {
    target: process.env.WYD_TARGET?.trim() || 'reseau.proxy.rlwy.net:56950',
    clientVersion: Number(process.env.WYD_CLIENT_VERSION ?? 12000),
    ...acc,
    charPrefix: process.env.WYD_CHAR_PREFIX?.trim() || 'bot',
    charClass: 0,
  };
  const name = newCharName(cfg.charPrefix);
  const sel = await login(cfg, log);
  await createCharacter(sel, name, 0, log);
  sel.close();
  await seedMount(mountItem(ITEM.lobo, { hp: 10000, racao: 50 }), [[SRC, stack(ITEM.racaoLobo, 5)]], { city: CITY.erion })(db, name);
  const c = await login(cfg, log);
  const out: Probe = {};
  try {
    await enterWorld(c, name, log);
    const r = await useOn(c, SRC, MOUNT_SLOT, P.PLACE_EQUIP, 4000);
    if (!r.mountSent) out.r472 = `servidor sem a rota da ração/Âmago (UseItem da Ração de Lobo no Equip[14] sem resposta, ${txt(r)}): depende do w2pp-OpenWYD#472 (${PR472}), ainda não deployado`;
    try {
      const npc = await approachNpc(c, NPC.mestreMontaria as NpcSpec);
      const since = c.mark;
      c.send(Op.Quest, P.quest(npc.id, 0));
      await sleep(4000);
      const said = c.framesSince(since).filter((f) => f.header.type === Op.MessageChat || f.header.type === Op.MessagePanel);
      if (!said.length) out.r471 = `servidor sem a rota do Mestre de Montaria (Merchant 58 calado com a montaria viva): depende do w2pp-OpenWYD#471 (${PR471}), ainda não deployado`;
    } catch (e) {
      out.r471 = `Mestre de Montaria não alcançado na sonda (${e instanceof Error ? e.message : e}); depende do w2pp-OpenWYD#471 (${PR471})`;
    }
  } finally {
    c.close();
  }
  log.info('sonda', out as Record<string, unknown>);
  return out;
}

const needs = (k: keyof Probe) => async (db: Db) => {
  probe ??= runProbe(db);
  return (await probe)[k];
};

// ---------------------------------------------------------------- casos de UseItem

/** Item usado sobre a montaria e o estado esperado/observado depois. */
async function useCase(ctx: CaseCtx, check: (r: Reply, after: ReturnType<typeof readMount> & { index: number }, src: P.Item) => boolean, src = SRC): Promise<CaseResult> {
  const c = ctx.c;
  const before = fmtItem(liveMount(c));
  const srcBefore = fmtItem(liveCarry(c, src));
  const r = await useOn(c, src);
  const live = liveMount(c);
  await ctx.relog();
  const dbM = await dbMount(ctx);
  const dbS = await dbCarry(ctx, src);
  const after = { index: dbM.index, ...readMount(dbM.eff) };
  const pass = check(r, after, dbS);
  return {
    pass,
    evidence: { reply: r, before, srcBefore, live: fmtItem(live), db: fmtItem(dbM), dbSrc: fmtItem(dbS) },
    note: `${r.t}: Equip[14] ${before}, Carry[${src}] ${srcBefore} → ${txt(r)}${r.sounds.length ? `, som ${r.sounds.join(',')}` : ''}; ao vivo ${fmtItem(live)}; banco depois do relog Equip[14] ${fmtItem(dbM)}, Carry[${src}] ${fmtItem(dbS)}`,
  };
}

const NOT_MATCH = /corresponde|n[ãa]o combina|match/i;

// ---------------------------------------------------------------- cria caçando

/** Ids das crias (face 315–344 no Equip[0] do CreateMob, body@22) vistas desde o login. */
function criaIds(c: GameClient): number[] {
  const ids = new Set<number>();
  for (const f of c.framesSince(0)) {
    if (f.header.type === Op.RemoveMob) { ids.delete(f.header.id); continue; }
    if (f.header.type !== Op.CreateMob || f.body.length < 24) continue;
    const id = f.body.readUInt16LE(4), face = f.body.readUInt16LE(22);
    if (id >= 1000 && face >= 315 && face < 345) ids.add(id);
    else ids.delete(id);
  }
  return [...ids];
}

interface Kill {
  t: string;
  mob: string;
  mobLevel: number;
  killer: number;
  byCria: boolean;
  mount: string;
}

function lastAttackerOn(frames: Received[], mobId: number): number {
  let who = 0;
  for (const f of frames) {
    if ((f.header.type !== Op.Attack && f.header.type !== Op.AttackOne && f.header.type !== Op.AttackTwo) || f.body.length < 48) continue;
    const a = P.parseAttack(f.body);
    if (a.dam.some((d) => d.targetId === mobId && d.damage > 0)) who = a.attackerId;
  }
  return who;
}

/**
 * Estados do Equip[14] na ordem em que o servidor os mandou (SendItem do slot da montaria) desde `since`. Conta as
 * mortes pela cria que o bot não provocou: o setGroupBattle puxa o grupo de spawn inteiro, e a cria mata também esses.
 */
function mountSteps(c: GameClient, since: number): MountState[] {
  return c.framesSince(since)
    .filter((f) => f.header.type === Op.SendItem && f.body.length >= 4)
    .map((f) => P.parseSendItem(f.body))
    .filter((x) => x.place === P.PLACE_EQUIP && x.slot === MOUNT_SLOT)
    .map((x) => readMount(x.item.eff));
}

/**
 * No Campo de Treino, provoca um mob (um golpe do bot) e deixa a cria acabar com ele; registra quem deu o último
 * golpe e o Equip[14] depois de cada morte. Para em `want` abates da cria ou no prazo.
 */
async function criaHunt(ctx: CaseCtx, want: number, maxMs: number, mobOk: (m: Mob) => boolean, stop: (steps: MountState[]) => boolean = () => false): Promise<{ kills: Kill[]; cria: number[]; criaHits: number; petAt: string }> {
  const c = ctx.c;
  const me = c.self!;
  const huntStart = c.mark;
  await enterTrainingField(c);
  await sleep(2000);
  const kills: Kill[] = [];
  const deadline = Date.now() + maxMs;
  const skip = new Set<number>();
  while (kills.filter((k) => k.byCria).length < want && !stop(mountSteps(c, huntStart)) && Date.now() < deadline) {
    const cria = criaIds(c);
    if (me.hp <= 0) break;
    const target = c.liveMobs().filter((m) => !m.isPlayer && !m.merchant && !cria.includes(m.id) && !skip.has(m.id) && isInTrainingField(m.x, m.y) && mobOk(m) && (m.hp || m.maxHp) > 1.5 * Math.max(1, me.damage))
      .sort((a, b) => dist(me.x, me.y, a.x, a.y) - dist(me.x, me.y, b.x, b.y))[0];
    if (!target) { await walkTo(c, 2110 + Math.round(Math.random() * 20), 2030 + Math.round(Math.random() * 10)); await sleep(2000); continue; }
    const since = c.mark;
    let swings = 0;
    const t0 = Date.now();
    while (c.mobs.has(target.id) && Date.now() - t0 < 25_000) {
      const m = c.mobs.get(target.id)!;
      // O golpe do bot só provoca (o alvo aguenta mais de um golpe; os porcos do campo têm 70 de HP): um segundo só se o mob ainda aguentar dois.
      if (swings < 2 && Date.now() - t0 >= swings * 12_000 && (swings === 0 || m.hp > 2 * me.damage)) {
        if (dist(me.x, me.y, m.x, m.y) > 1.5) { stepTo(c, m.x + Math.sign(me.x - m.x), m.y + Math.sign(me.y - m.y)); await sleep(500); }
        c.send(Op.AttackOne, P.attack({ attackerId: me.clientId, posX: me.x, posY: me.y, targetId: m.id, targetX: m.x, targetY: m.y }), { tick: c.tick() });
        swings++;
      }
      await sleep(700);
    }
    if (c.mobs.has(target.id)) { skip.add(target.id); continue; }
    await sleep(800);
    const killer = lastAttackerOn(c.framesSince(since), target.id);
    const k: Kill = { t: new Date().toISOString(), mob: target.name, mobLevel: target.level, killer, byCria: criaIds(c).includes(killer) || (killer >= 1000 && cria.includes(killer)), mount: fmtItem(liveMount(c)) };
    if (killer) kills.push(k);
    ctx.log.info('morte', k as unknown as Record<string, unknown>);
  }
  const ids = [...new Set([...criaIds(c), ...c.framesSince(0).filter((f) => f.header.type === Op.CreateMob && f.body.length >= 24 && f.body.readUInt16LE(22) >= 315 && f.body.readUInt16LE(22) < 345).map((f) => f.body.readUInt16LE(4))])];
  let criaHits = 0;
  for (const f of c.framesSince(huntStart)) {
    if ((f.header.type === Op.Attack || f.header.type === Op.AttackOne || f.header.type === Op.AttackTwo) && f.body.length >= 48 && ids.includes(P.parseAttack(f.body).attackerId)) criaHits++;
  }
  const pet = ids.map((id) => c.mobs.get(id)).find(Boolean);
  ctx.log.info('cria no fim', { ids, criaHits, pet: pet ? { x: pet.x, y: pet.y, hp: pet.hp } : undefined, me: { x: me.x, y: me.y } });
  return { kills, cria: ids, criaHits, petAt: pet ? `(${pet.x},${pet.y})` : 'fora da visão' };
}

async function huntCase(
  ctx: CaseCtx, want: number, mobOk: (m: Mob) => boolean,
  check: (start: MountState, end: MountState, kills: Kill[], texts: string[], steps: MountState[]) => boolean,
  stop?: (steps: MountState[], start: MountState) => boolean,
): Promise<CaseResult> {
  const c = ctx.c;
  const t = new Date().toISOString();
  const start = readMount(liveMount(c)?.eff);
  const startS = fmtItem(liveMount(c));
  const criaAtLogin = criaIds(c);
  const since = c.mark;
  const h = await criaHunt(ctx, want, 6 * MIN, mobOk, stop ? (steps) => stop(steps, start) : undefined);
  const r = replyOf(c, since);
  const end = readMount(liveMount(c)?.eff);
  const steps = mountSteps(c, since);
  const byCria = h.kills.filter((k) => k.byCria);
  const stopped = !!stop && stop(steps, start);
  const pass = criaAtLogin.length > 0 && (byCria.length >= want || stopped) && check(start, end, h.kills, r.texts, steps);
  return {
    pass,
    evidence: { t, start: startS, end: fmtItem(liveMount(c)), steps, criaAtLogin, criaHits: h.criaHits, damage: c.self!.damage, kills: h.kills, texts: r.texts, notices: r.notices },
    note: `${t}: Equip[14] ${startS}; cria invocada no login: ${criaAtLogin.length ? criaAtLogin.join(',') : 'não'} (${h.criaHits} golpes da cria, cria no fim ${h.petAt}; dano do dono ${c.self!.damage}); ${h.kills.length} mortes (${byCria.length} pela cria: ${byCria.map((k) => `${k.mob} nv ${k.mobLevel} → ${k.mount}`).join('; ') || '—'}); Equip[14] pelo servidor: ${steps.map((m) => `nv ${m.level}/abates ${m.kills}`).join(' → ') || '—'}; fim ${fmtItem(liveMount(c))}; ${txt(r)}`,
  };
}

// ---------------------------------------------------------------- score

interface Score {
  damage: number;
  run: number;
  resist: number[];
  magic?: number;
}

function scoreOf(c: GameClient, since: number): Score {
  const me = c.self!;
  const etc = c.framesSince(since).filter((f) => f.header.type === Op.UpdateEtc && f.body.length >= 28).pop();
  return { damage: me.damage, run: (me.attackRun ?? 0) & 15, resist: [...(me.resist ?? [])], magic: etc ? etc.body.readInt16LE(26) : undefined };
}

/** Score antes (montaria no Carry[SRC]) e depois de equipar no slot 14 (MSG_TradingItem). */
async function equipScore(ctx: CaseCtx): Promise<{ before: Score; after: Score; equipped: boolean }> {
  const c = ctx.c;
  await sleep(1000);
  const before = scoreOf(c, 0);
  const since = c.mark;
  c.send(Op.TradingItem, P.tradingItem({ place: P.PLACE_CARRY, slot: SRC }, { place: P.PLACE_EQUIP, slot: MOUNT_SLOT }));
  await sleep(3000);
  return { before, after: scoreOf(c, since), equipped: !!liveMount(c)?.index };
}

function scoreCase(index: number, m: Partial<MountState>) {
  return {
    // Lobo (96) e as demais adultas pedem nível no ItemList: personagem nível 100.
    seed: seedMount(undefined, [[SRC, mountItem(index, m)]], { level: 100 }),
    run: async (ctx: CaseCtx): Promise<CaseResult> => {
      const t = new Date().toISOString();
      const s = await equipScore(ctx);
      const exp = adultBonus(index, readMount(mountEff(m)));
      const dDmg = s.after.damage - s.before.damage;
      const dRes = s.after.resist.map((v, i) => v - (s.before.resist[i] ?? 0));
      const resOk = s.after.resist.length === 4 && dRes.every((d, i) => d === Math.min(exp.resist, 100 - (s.before.resist[i] ?? 0)));
      const runOk = exp.speed ? s.after.run === exp.speed : s.after.run === s.before.run;
      const pass = s.equipped && dDmg === exp.damage && runOk && (s.after.resist.length ? resOk : exp.resist === 0);
      return {
        pass,
        evidence: { t, ...s, expected: exp, dDmg, dRes },
        note: `${t}: ${index} ${JSON.stringify(m)} equipada: ${s.equipped}; dano ${s.before.damage}→${s.after.damage} (Δ ${dDmg}, esperado ${exp.damage}); corrida ${s.before.run}→${s.after.run} (esperado ${exp.speed || 'sem mudança'}); resist. [${s.before.resist}]→[${s.after.resist}] (Δ esperado ${exp.resist}); magia UpdateEtc ${s.before.magic ?? '—'}→${s.after.magic ?? '—'} (bruto esperado ${exp.magicRaw}, (bruto+1)/4 no score); evasão não vem no UpdateScore`,
      };
    },
  };
}

// ---------------------------------------------------------------- absorção

interface Hit {
  t: string;
  seen: number;
  mountBefore: number;
  mountAfter: number;
}

/** Provoca mobs no campo e registra cada dano recebido com o HP da montaria antes/depois. */
async function takeHits(ctx: CaseCtx, want: number, maxMs: number): Promise<Hit[]> {
  const c = ctx.c;
  const me = c.self!;
  await enterTrainingField(c);
  const hits: Hit[] = [];
  const deadline = Date.now() + maxMs;
  let seenSeq = c.mark;
  let mountHp = readMount(liveMount(c)?.eff).hp;
  const paired = new Set<Hit>();
  const drain = (hp: number, onlyItems: boolean): number => {
    for (const f of c.framesSince(seenSeq)) {
      seenSeq = f.seq;
      if (!onlyItems && (f.header.type === Op.Attack || f.header.type === Op.AttackOne || f.header.type === Op.AttackTwo) && f.body.length >= 48) {
        const a = P.parseAttack(f.body);
        const d = a.dam.find((x) => x.targetId === me.clientId && x.damage > 0);
        if (d && a.attackerId >= 1000) hits.push({ t: new Date(f.at).toISOString(), seen: d.damage, mountBefore: hp, mountAfter: hp });
      }
      if (f.header.type === Op.SendItem) {
        const it = P.parseSendItem(f.body);
        if (it.place === P.PLACE_EQUIP && it.slot === MOUNT_SLOT) {
          // Cada golpe absorvido gera um SendItem do Equip[14], na ordem dos golpes: casa com o 1º golpe pendente.
          const next = readMount(it.item.eff).hp;
          const h = hits.find((x) => !paired.has(x));
          if (h) { paired.add(h); h.mountBefore = hp; h.mountAfter = next; }
          hp = next;
        }
      }
    }
    return hp;
  };
  while (hits.length < want && Date.now() < deadline && me.hp > me.maxHp * 0.3) {
    const target = c.liveMobs().filter((m) => !m.isPlayer && !m.merchant && isInTrainingField(m.x, m.y) && m.level >= 2 && m.level <= 15)
      .sort((a, b) => dist(me.x, me.y, a.x, a.y) - dist(me.x, me.y, b.x, b.y))[0];
    if (!target) { await walkTo(c, 2110 + Math.round(Math.random() * 20), 2030); await sleep(2000); continue; }
    if (dist(me.x, me.y, target.x, target.y) > 1.5) { stepTo(c, target.x + Math.sign(me.x - target.x), target.y + Math.sign(me.y - target.y)); await sleep(500); }
    c.send(Op.AttackOne, P.attack({ attackerId: me.clientId, posX: me.x, posY: me.y, targetId: target.id, targetX: target.x, targetY: target.y }), { tick: c.tick() });
    await sleep(1500);
    mountHp = drain(mountHp, false);
  }
  // O SendItem da montaria do último golpe pode chegar depois que a contagem fecha: espera e lê o resto.
  await sleep(1500);
  drain(mountHp, true);
  return hits;
}

// ---------------------------------------------------------------- NPCs

async function talk(c: GameClient, npc: NpcSpec, confirm: number): Promise<Reply & { npcId: number; npcName: string; npcSaid: string[]; sent: string[] }> {
  const ent = await approachNpc(c, npc);
  await sleep(500);
  const since = c.mark;
  c.send(Op.Quest, P.quest(ent.id, confirm));
  await sleep(3000);
  const r = replyOf(c, since);
  const npcSaid = c.framesSince(since).filter((f) => f.header.type === Op.MessageChat && f.header.id === ent.id).map((f) => P.parseText(f.body));
  const sent = c.framesSince(since).filter((f) => f.header.type === Op.SendItem).map((f) => { const x = P.parseSendItem(f.body); return `${x.place}:${x.slot}=${x.item.index}`; });
  return { ...r, npcId: ent.id, npcName: `${ent.name}#${ent.id}@(${ent.x},${ent.y})`, npcSaid, sent };
}

/** Dono da cria na caça: nível 31 sem arma (dano baixo, a cria termina o mob), Con e HP altos para aguentar os mobs. */
const HUNTER: Base = { level: 30, con: 200, maxHp: 3000, unarmed: true };

const mestreSeed = (mount: SeedItem, coin: number) => seedMount(mount, [], { coin, city: CITY.erion });

// ---------------------------------------------------------------- casos

const cases: QuestCase[] = [
  {
    id: 'MT-01',
    title: 'PO choca o Ovo de Porco no slot 14',
    type: 'feliz',
    seed: seedMount({ index: ITEM.ovoPorco }, [[SRC, stack(ITEM.po)]]),
    run: (ctx) => useCase(ctx, (r, a, s) => a.index === ITEM.criaPorco && a.hp === 20000 && a.level === 1 && a.vit >= 10 && a.vit <= 29 && a.racao === 30 && a.kills === 1 && !s.index && r.texts.length > 0),
  },
  {
    id: 'MT-02',
    title: 'Ovo com INCUDELAY > 0 recusa o PO',
    type: 'controle',
    seed: seedMount({ index: ITEM.ovoLobo, eff: [[0, 0], [0, 0], [EF_INCUDELAY, 3]] }, [[SRC, stack(ITEM.po)]]),
    run: (ctx) => useCase(ctx, (r, a, s) => a.index === ITEM.ovoLobo && s.index === ITEM.po && r.srcBack && r.texts.length > 0),
  },
  {
    id: 'MT-03',
    title: 'Ovo de Javali (INCUBATE 1) choca no 1º sucesso',
    type: 'borda',
    seed: seedMount({ index: ITEM.ovoJavali }, [[SRC, stack(ITEM.po)]]),
    run: (ctx) => useCase(ctx, (_r, a, s) => a.index === ITEM.criaJavali && a.hp === 20000 && a.level === 1 && !s.index),
  },
  {
    id: 'MT-05',
    title: 'Cria de Porco sobe de nível no limiar de abates (nível+25)',
    type: 'feliz',
    timeoutMs: 10 * MIN,
    seed: seedMount(mountItem(ITEM.criaPorco, { level: 1, vit: 20, racao: 30, kills: 24 }), [], HUNTER),
    // Decide pelo SendItem em que o nível subiu (a cria pode matar outros porcos do grupo depois; MobKilled.cpp:303-311).
    run: (ctx) => huntCase(ctx, 2, (m) => m.level > 1 && m.level <= 8,
      (s, _e, _k, texts, steps) => { const up = steps.find((m) => m.level > s.level); return s.level === 1 && !!up && up.level === 2 && up.kills === 1 && texts.length > 0; },
      (steps, s) => steps.some((m) => m.level > s.level)),
  },
  {
    id: 'MT-06',
    title: 'Cria nível 10 não conta abate de mob de nível ≤ 10',
    type: 'controle',
    timeoutMs: 10 * MIN,
    seed: seedMount(mountItem(ITEM.criaPorco, { level: 10, vit: 20, racao: 30, kills: 5 }), [], HUNTER),
    run: (ctx) => huntCase(ctx, 1, (m) => m.level <= 10 && !killCounts(10, m.level), (s, e) => e.level === s.level && e.kills === s.kills),
  },
  {
    id: 'MT-07',
    title: 'Cria nível 99 sem ganho com mobs do campo',
    type: 'borda',
    timeoutMs: 10 * MIN,
    // A Cria de Lobo 2332 não foi invocada no login (2026-12-06 01:06 UTC); a guarda é a mesma para qualquer cria.
    seed: seedMount(mountItem(ITEM.criaPorco, { level: 99, vit: 20, racao: 30, kills: 123 }), [], HUNTER),
    run: (ctx) => huntCase(ctx, 1, (m) => m.level <= 15, (s, e) => e.level === s.level && e.kills === s.kills),
  },
  {
    id: 'MT-08',
    title: 'Âmago evolui a Cria de Lobo nível 99 para o Lobo 2362',
    type: 'feliz',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.criaLobo, { level: 99, vit: 20, racao: 30, kills: 3 }), [[SRC, stack(ITEM.amagoLobo)]]),
    run: (ctx) => useCase(ctx, (_r, a, s) => a.index === ITEM.lobo && a.level === 0 && a.vit >= 100 && a.vit <= 119 && a.kills === 0 && !s.index),
  },
  {
    id: 'MT-09',
    title: 'Âmago na Cria de Porco nível 24 (limiar 25)',
    type: 'borda',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.criaPorco, { level: 24, vit: 20, racao: 30, kills: 3 }), [[SRC, stack(ITEM.amagoPorco)]]),
    run: (ctx) => useCase(ctx, (_r, a, s) => a.index === ITEM.porco && a.level === 0 && a.vit >= 25 && a.vit <= 44 && !s.index),
  },
  {
    id: 'MT-10',
    title: 'Âmago de outra espécie é recusado',
    type: 'controle',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.lobo, { hp: 10000, level: 5, racao: 50 }), [[SRC, stack(ITEM.amagoPorco)]]),
    run: (ctx) => useCase(ctx, (r, a, s) => a.index === ITEM.lobo && a.hp === 10000 && a.level === 5 && s.index === ITEM.amagoPorco && has(r, NOT_MATCH)),
  },
  {
    id: 'MT-11',
    title: 'Svadilfari: Âmago 2417 recusado, Andaluz N 2400 aceito (27→10)',
    type: 'borda',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.svadilfari, { hp: 10000, level: 5, racao: 50 }), [[SRC, stack(ITEM.amagoSvadilfari)], [SRC2, stack(ITEM.amagoAndaluzN)]]),
    run: async (ctx) => {
      const c = ctx.c;
      const r1 = await useOn(c, SRC);
      const m1 = fmtItem(liveMount(c));
      const r2 = await useOn(c, SRC2);
      await ctx.relog();
      const dbM = await dbMount(ctx);
      const a = readMount(dbM.eff);
      const s1 = await dbCarry(ctx, SRC), s2 = await dbCarry(ctx, SRC2);
      // Nível 5 → taxa g_pSancRate[2][0] = 100: o 2400 sobe sempre um nível e cura HP 20000 / ração 100.
      const pass = has(r1, NOT_MATCH) && s1.index === ITEM.amagoSvadilfari && !s2.index && dbM.index === ITEM.svadilfari && a.level === 6 && a.hp === 20000 && a.racao === 100;
      return { pass, evidence: { r1, m1, r2, db: fmtItem(dbM), s1: fmtItem(s1), s2: fmtItem(s2) }, note: `${r1.t}: 2417 → ${txt(r1)}, Equip[14] ${m1}; 2400 → ${txt(r2)}; banco depois do relog Equip[14] ${fmtItem(dbM)}, Carry[${SRC}] ${fmtItem(s1)}, Carry[${SRC2}] ${fmtItem(s2)}` };
    },
  },
  {
    id: 'MT-12',
    title: 'Adulta nível 120: Âmago devolvido, mas cura HP/ração (exploit herdado)',
    type: 'borda',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.lobo, { hp: 100, level: 120, racao: 10 }), [[SRC, stack(ITEM.amagoLobo)]]),
    run: (ctx) => useCase(ctx, (r, a, s) => a.level === 120 && a.hp > 100 && a.hp <= 20000 && a.racao === 100 && s.index === ITEM.amagoLobo && r.texts.length > 0),
  },
  {
    id: 'MT-13',
    title: 'Adulta nível 105: 50 Âmagos (~80% de sucesso)',
    type: 'borda',
    timeoutMs: 15 * MIN,
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.lobo, { hp: 20000, level: 105, racao: 50 }), Array.from({ length: 25 }, (_, i) => [i, stack(ITEM.amagoLobo)] as [number, SeedItem])),
    run: async (ctx) => {
      const t = new Date().toISOString();
      const steps: { level: number; delta: number; fail: boolean }[] = [];
      for (let round = 0; round < 2; round++) {
        if (round) await ctx.reseed(async (db, ch) => { for (let i = 0; i < 25; i++) await db.putItem(ch, 'carry', i, stack(ITEM.amagoLobo)); });
        for (let i = 0; i < 25; i++) {
          const before = readMount(liveMount(ctx.c)?.eff).level;
          if (before >= 120) break;
          const r = await useOn(ctx.c, i, MOUNT_SLOT, P.PLACE_EQUIP, 1500);
          const after = readMount(liveMount(ctx.c)?.eff).level;
          steps.push({ level: before, delta: after - before, fail: after <= before || has(r, /falh|fail/i) });
        }
      }
      const n = steps.length;
      const ok = steps.filter((s) => s.delta === 1).length;
      const lost = steps.filter((s) => s.delta === -1).length;
      const coherent = steps.every((s) => s.delta === 1 || ((s.delta === 0 || s.delta === -1) && s.fail));
      const maxLv = Math.max(...steps.map((s) => s.level + s.delta));
      const fails = n - ok;
      const pass = n >= 40 && coherent && maxLv <= 120 && binomialOk(ok, n, 0.8) && (fails === 0 || binomialOk(lost, fails, 0.2));
      return { pass, evidence: { t, n, ok, lost, maxLv, steps }, note: `${t}: ${n} Âmagos na adulta nível 105: ${ok} sucessos (${Math.round((100 * ok) / Math.max(1, n))}%, esperado ~80%), ${fails} falhas, ${lost} perderam 1 nível (esperado ~1/5 das falhas); maior nível ${maxLv} (teto 120); passos coerentes: ${coherent}` };
    },
  },
  {
    id: 'MT-14',
    title: 'Âmago na montaria com HP 0 é devolvido',
    type: 'controle',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.lobo, { hp: 0, level: 5, racao: 0 }), [[SRC, stack(ITEM.amagoLobo)]]),
    run: (ctx) => useCase(ctx, (_r, a, s) => a.hp === 0 && a.level === 5 && s.index === ITEM.amagoLobo),
  },
  {
    id: 'MT-15',
    title: 'Ração de Lobo: +5000 HP, +2 ração, pacote 5→4, som 270',
    type: 'feliz',
    precheck: needs('r472'),
    // HP 1000 → 6000: abaixo do MaxHp do molde do Lobo (7000), que o ProcessAdultMount aplica logo depois
    // (_MSG_UseItem.cpp:1522-1537, Server.cpp:4724). Com HP 10000 o legado também cortaria em 7000.
    seed: seedMount(mountItem(ITEM.lobo, { hp: 1000, level: 5, racao: 50 }), [[SRC, stack(ITEM.racaoLobo, 5)]]),
    run: (ctx) => useCase(ctx, (r, a, s) => a.hp === 6000 && a.racao === 52 && s.index === ITEM.racaoLobo && P.itemAmount(s as P.Item) === 4 && r.sounds.includes(SOUND_RACAO)),
  },
  {
    id: 'MT-16',
    title: 'Ração de Javali no Lobo é recusada',
    type: 'controle',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.lobo, { hp: 10000, level: 5, racao: 50 }), [[SRC, stack(ITEM.racaoJavali, 5)]]),
    run: (ctx) => useCase(ctx, (r, a, s) => a.hp === 10000 && a.racao === 50 && P.itemAmount(s as P.Item) === 5 && has(r, NOT_MATCH)),
  },
  {
    id: 'MT-17',
    title: 'Sleipnir: Ração 2432 recusada, Ração de Unicórnio 2429 aceita (28→9)',
    type: 'borda',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.sleipnir, { hp: 10000, level: 5, racao: 50 }), [[SRC, stack(ITEM.racaoSleipnir, 5)], [SRC2, stack(ITEM.racaoUnicornio, 5)]]),
    run: async (ctx) => {
      const c = ctx.c;
      const r1 = await useOn(c, SRC);
      const r2 = await useOn(c, SRC2);
      await ctx.relog();
      const dbM = await dbMount(ctx);
      const a = readMount(dbM.eff);
      const s1 = await dbCarry(ctx, SRC), s2 = await dbCarry(ctx, SRC2);
      const pass = has(r1, NOT_MATCH) && P.itemAmount(s1 as P.Item) === 5 && P.itemAmount(s2 as P.Item) === 4 && a.hp === 15000 && a.racao === 52;
      return { pass, evidence: { r1, r2, db: fmtItem(dbM), s1: fmtItem(s1), s2: fmtItem(s2) }, note: `${r1.t}: 2432 → ${txt(r1)}; 2429 → ${txt(r2)}; banco depois do relog Equip[14] ${fmtItem(dbM)}, Carry[${SRC}] ${fmtItem(s1)}, Carry[${SRC2}] ${fmtItem(s2)}` };
    },
  },
  {
    id: 'MT-18',
    title: 'Ração com alvo fora do slot 14 é devolvida',
    type: 'controle',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.lobo, { hp: 10000, level: 5, racao: 50 }), [[SRC, stack(ITEM.racaoLobo, 5)]]),
    run: async (ctx) => {
      const c = ctx.c;
      const r = await useOn(c, SRC, SRC2, P.PLACE_CARRY);
      await ctx.relog();
      const dbM = await dbMount(ctx);
      const a = readMount(dbM.eff);
      const s = await dbCarry(ctx, SRC);
      const pass = a.hp === 10000 && a.racao === 50 && P.itemAmount(s as P.Item) === 5;
      return { pass, evidence: { r, db: fmtItem(dbM), s: fmtItem(s) }, note: `${r.t}: Ração de Lobo com DestType 1/DestPos ${SRC2} → ${txt(r)}, devolvida no Carry: ${r.srcBack}; banco depois do relog Equip[14] ${fmtItem(dbM)}, Carry[${SRC}] ${fmtItem(s)}` };
    },
  },
  {
    id: 'MT-19',
    title: 'Ração na montaria com HP 0 é devolvida sem consumo',
    type: 'borda',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.lobo, { hp: 0, level: 5, racao: 0 }), [[SRC, stack(ITEM.racaoLobo, 5)]]),
    run: (ctx) => useCase(ctx, (_r, a, s) => a.hp === 0 && P.itemAmount(s as P.Item) === 5),
  },
  {
    id: 'MT-22',
    title: 'Mestre de Montaria: preço (confirm 0) e cura (confirm 1)',
    type: 'feliz',
    precheck: needs('r471'),
    seed: mestreSeed(mountItem(ITEM.lobo, { hp: 0, level: 5, vit: 20, racao: 0 }), 300_000),
    run: async (ctx) => {
      const c = ctx.c;
      const coin0 = c.self!.coin;
      const r0 = await talk(c, NPC.mestreMontaria as NpcSpec, 0);
      const r1 = await talk(c, NPC.mestreMontaria as NpcSpec, 1);
      const coin1 = c.self!.coin;
      await ctx.relog();
      const dbM = await dbMount(ctx);
      const a = readMount(dbM.eff);
      const price = PRICE[ITEM.lobo];
      const pass = r0.npcSaid.some((t) => t.includes(String(price))) && coin0 - coin1 === price && a.hp === 20 && a.racao === 5 && a.vit >= 18 && a.vit <= 20 && r1.npcSaid.length > 0;
      return { pass, evidence: { r0, r1, coin0, coin1, db: fmtItem(dbM) }, note: `${r0.t}: confirm 0 → NPC [${r0.npcSaid.join(' | ')}] ${txt(r0)}; confirm 1 → NPC [${r1.npcSaid.join(' | ')}] ${txt(r1)}; gold ${coin0}→${coin1} (preço ${price}); banco depois do relog Equip[14] ${fmtItem(dbM)}` };
    },
  },
  {
    id: 'MT-23',
    title: 'Mestre de Montaria com a montaria viva',
    type: 'controle',
    precheck: needs('r471'),
    seed: mestreSeed(mountItem(ITEM.lobo, { hp: 10000, level: 5, vit: 20, racao: 50 }), 300_000),
    run: async (ctx) => {
      const c = ctx.c;
      const coin0 = c.self!.coin;
      const r = await talk(c, NPC.mestreMontaria as NpcSpec, 1);
      const pass = c.self!.coin === coin0 && r.npcSaid.length > 0 && readMount(liveMount(c)?.eff).hp === 10000;
      return { pass, evidence: { r, coin0, coin1: c.self!.coin }, note: `${r.t}: montaria viva, confirm 1 → NPC [${r.npcSaid.join(' | ')}] ${txt(r)}; gold ${coin0}→${c.self!.coin}` };
    },
  },
  {
    id: 'MT-24',
    title: 'Mestre de Montaria sem gold suficiente',
    type: 'controle',
    precheck: needs('r471'),
    seed: mestreSeed(mountItem(ITEM.lobo, { hp: 0, level: 5, vit: 20, racao: 0 }), 1000),
    run: async (ctx) => {
      const c = ctx.c;
      const r = await talk(c, NPC.mestreMontaria as NpcSpec, 1);
      await ctx.relog();
      const dbM = await dbMount(ctx);
      const coin = (await ctx.query((db, ch) => db.character(ch))).coin;
      const pass = has(r, /gold|dinheiro|suficiente/i) && readMount(dbM.eff).hp === 0 && coin === 1000;
      return { pass, evidence: { r, db: fmtItem(dbM), coin }, note: `${r.t}: gold 1000, confirm 1 → NPC [${r.npcSaid.join(' | ')}] ${txt(r)}; banco depois do relog Equip[14] ${fmtItem(dbM)}, gold ${coin}` };
    },
  },
  {
    id: 'MT-25',
    title: 'Mestre de Montaria: vitalidade chega a ≤ 0 e a montaria some',
    type: 'borda',
    timeoutMs: 15 * MIN,
    precheck: needs('r471'),
    seed: mestreSeed(mountItem(ITEM.criaPorco, { hp: 0, level: 5, vit: 1, racao: 0 }), 500_000),
    run: async (ctx) => {
      const tries: { t: string; coin: [number, number]; npc: string[]; mount: string }[] = [];
      let gone = false;
      for (let i = 0; i < 8 && !gone; i++) {
        const c = ctx.c;
        const coin0 = c.self!.coin;
        const r = await talk(c, NPC.mestreMontaria as NpcSpec, 1);
        tries.push({ t: r.t, coin: [coin0, c.self!.coin], npc: r.npcSaid, mount: fmtItem(liveMount(c)) });
        gone = !liveMount(c)?.index;
        if (!gone) {
          const vit = readMount(liveMount(c)?.eff).vit;
          await ctx.reseed(async (db, ch) => db.putItem(ch, 'equip', MOUNT_SLOT, mountItem(ITEM.criaPorco, { hp: 0, level: 5, vit, racao: 0 })));
        }
      }
      await ctx.relog();
      const dbM = await dbMount(ctx);
      const last = tries[tries.length - 1];
      const pass = gone && !dbM.index && last.coin[0] - last.coin[1] === PRICE[ITEM.criaPorco] && last.npc.length > 0;
      return { pass, evidence: { tries, db: fmtItem(dbM) }, note: `${tries.map((x) => `${x.t}: gold ${x.coin[0]}→${x.coin[1]}, NPC [${x.npc.join(' | ')}], Equip[14] ${x.mount}`).join('; ')}; banco depois do relog Equip[14] ${fmtItem(dbM)}` };
    },
  },
  ...perzenCases(),
  {
    id: 'MT-31',
    title: 'Lobo adulto vivo: velocidade 6 e bônus de combate',
    type: 'feliz',
    ...scoreCase(ITEM.lobo, { hp: 20000, level: 10, racao: 50 }),
  },
  {
    id: 'MT-32',
    title: 'Porco adulto: velocidade 6 sem bônus de combate',
    type: 'borda',
    ...scoreCase(ITEM.porco, { hp: 20000, level: 10, racao: 50 }),
  },
  {
    id: 'MT-33',
    title: 'Adulta absorve 1/4 do dano de mob',
    type: 'feliz',
    timeoutMs: 10 * MIN,
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.lobo, { hp: 20000, level: 0, racao: 100 })),
    run: async (ctx) => {
      const t = new Date().toISOString();
      const hits = await takeHits(ctx, 4, 5 * MIN);
      const judged = hits.map((h) => ({ ...h, ok: absorbConsistent(h.seen, h.mountBefore - h.mountAfter) }));
      const pass = hits.length >= 2 && judged.every((h) => h.ok);
      return { pass, evidence: { t, hits: judged }, note: `${t}: ${hits.length} golpes de mob recebidos: ${judged.map((h) => `${h.t} D' ${h.seen}, montaria ${h.mountBefore}→${h.mountAfter} ${h.ok ? 'ok' : 'incoerente'}`).join('; ') || '—'}` };
    },
  },
  {
    id: 'MT-34',
    title: 'Adulta com HP 0: sem absorção, bônus nem velocidade',
    type: 'controle',
    timeoutMs: 10 * MIN,
    precheck: needs('r472'),
    // Semeado direto no Equip[14] (personagem nível 1, para poder apanhar no Campo de Treino); o score com e sem a
    // montaria sai de tirá-la do slot no fim (MSG_TradingItem Equip[14] → Carry[20]).
    seed: seedMount(mountItem(ITEM.lobo, { hp: 0, level: 10, racao: 0 })),
    run: async (ctx) => {
      const c = ctx.c;
      const t = new Date().toISOString();
      const hits = await takeHits(ctx, 2, 4 * MIN);
      const absorbed = hits.some((h) => h.mountAfter !== h.mountBefore);
      await sleep(1000);
      const withMount = scoreOf(c, 0);
      const since = c.mark;
      c.send(Op.TradingItem, P.tradingItem({ place: P.PLACE_EQUIP, slot: MOUNT_SLOT }, { place: P.PLACE_CARRY, slot: SRC }));
      await sleep(3000);
      const without = scoreOf(c, since);
      const unequipped = !liveMount(c)?.index;
      const pass = unequipped && withMount.damage === without.damage && withMount.run === without.run && !absorbed && hits.length >= 1;
      return { pass, evidence: { t, withMount, without, hits }, note: `${t}: Lobo HP 0 no Equip[14]: ${hits.length} golpes recebidos (${hits.map((h) => h.seen).join(',')}), montaria mudou: ${absorbed}; com a montaria dano ${withMount.damage}, corrida ${withMount.run}, resist. [${withMount.resist}]; sem ela (tirada: ${unequipped}) dano ${without.damage}, corrida ${without.run}, resist. [${without.resist}]` };
    },
  },
  {
    id: 'MT-35',
    title: 'Tirar a cria do slot 14 remove o pet invocado',
    type: 'borda',
    seed: seedMount(mountItem(ITEM.criaPorco, { level: 1, vit: 20, racao: 30, kills: 1 })),
    run: async (ctx) => {
      const c = ctx.c;
      const t = new Date().toISOString();
      await sleep(1500);
      const cria = criaIds(c);
      const since = c.mark;
      c.send(Op.TradingItem, P.tradingItem({ place: P.PLACE_EQUIP, slot: MOUNT_SLOT }, { place: P.PLACE_CARRY, slot: SRC }));
      await sleep(3000);
      const removed = c.framesSince(since).filter((f) => f.header.type === Op.RemoveMob && cria.includes(f.header.id)).map((f) => f.header.id);
      const moved = !liveMount(c)?.index && liveCarry(c, SRC)?.index === ITEM.criaPorco;
      const pass = cria.length > 0 && moved && removed.length > 0;
      return { pass, evidence: { t, cria, removed, moved }, note: `${t}: cria invocada no login: ${cria.join(',') || 'nenhuma'}; Equip[14]→Carry[${SRC}]: ${moved}; RemoveMob da cria: ${removed.join(',') || 'nenhum'}` };
    },
  },
  {
    id: 'MT-36',
    title: 'Catalisador/Restaurador de outra espécie é recusado',
    type: 'controle',
    precheck: needs('r472'),
    seed: seedMount(mountItem(ITEM.criaDragaoMenor, { hp: 20000, level: 5, vit: 20, racao: 50 }), [[SRC, stack(ITEM.catalisadorAcuban)], [SRC2, stack(ITEM.restauradorAcuban)]]),
    run: async (ctx) => {
      const c = ctx.c;
      // Catalisador 3345 (grupo 1) na Cria de Dragão Menor 2333 (grupo 0): _MSG_UseItem.cpp:5027-5061.
      const r1 = await useOn(c, SRC);
      const m1 = fmtItem(liveMount(c));
      // Restaurador 3352 (grupo 1) no Dragão Menor adulto 2363 (grupo 0): :5114-5148.
      const c2 = await ctx.reseed(async (db, ch) => db.putItem(ch, 'equip', MOUNT_SLOT, mountItem(ITEM.dragaoMenor, { hp: 20000, level: 5, vit: 20, racao: 50 })));
      const r2 = await useOn(c2, SRC2);
      await ctx.relog();
      const dbM = await dbMount(ctx);
      const s1 = await dbCarry(ctx, SRC), s2 = await dbCarry(ctx, SRC2);
      const pass = has(r1, NOT_MATCH) && has(r2, NOT_MATCH) && s1.index === ITEM.catalisadorAcuban && s2.index === ITEM.restauradorAcuban && dbM.index === ITEM.dragaoMenor;
      return { pass, evidence: { r1, m1, r2, db: fmtItem(dbM) }, note: `${r1.t}: Catalisador 3345 na cria 2333 → ${txt(r1)}, Equip[14] ${m1}; Restaurador 3352 no 2363 → ${txt(r2)}; banco depois do relog Equip[14] ${fmtItem(dbM)}, Carry[${SRC}] ${fmtItem(s1)}, Carry[${SRC2}] ${fmtItem(s2)}` };
    },
  },
];

// ---------------------------------------------------------------- Perzen

function perzenCases(): QuestCase[] {
  const trade = (npc: NpcSpec, sphere: number, reward: number, city: number, travel?: (ctx: CaseCtx) => Promise<void>) => async (ctx: CaseCtx): Promise<CaseResult> => {
    if (travel) await travel(ctx);
    const c = ctx.c;
    const t0 = new Date();
    const r = await talk(c, npc, 0);
    const live = fmtItem(liveCarry(c, SRC));
    const spheresBefore = (await ctx.query(async (db, ch) => (await db.items(ch, 'carry')).filter((x) => x.index === sphere).length));
    await ctx.relog();
    // O Perzen troca a PRIMEIRA esfera do inventário (o kit inicial pode ter uma no Carry[2]): procura a recompensa em qualquer slot.
    const carry = await ctx.query(async (db, ch) => db.items(ch, 'carry'));
    const s = carry.find((x) => reward && x.index === reward) ?? carry.find((x) => x.slot === SRC) ?? { index: 0, eff: [], slot: SRC };
    const spheresAfter = carry.filter((x) => x.index === sphere).length;
    const days = s.expiresAt ? (s.expiresAt.getTime() - t0.getTime()) / 86_400_000 : undefined;
    void spheresBefore;
    const pass = reward ? s.index === reward && days !== undefined && Math.abs(days - 30) <= 1 && !carry.some((x) => x.index === ITEM.gullfaxi) : (await dbCarry(ctx, SRC)).index === sphere && !carry.some((x) => x.expiresAt);
    void city;
    return { pass, evidence: { r, live, db: fmtItem(s), expiresAt: s.expiresAt?.toISOString(), days }, note: `${r.t}: ${r.npcName} com ${sphere} no Carry[${SRC}] → NPC [${r.npcSaid.join(' | ')}] ${txt(r)}, SendItem [${r.sent.join(' ')}]; ao vivo Carry[${SRC}] ${live}; banco depois do relog (esferas ${sphere}: ${spheresAfter}) Carry[${'slot' in s ? s.slot : SRC}] ${fmtItem(s)}${s.expiresAt ? ` vence ${s.expiresAt.toISOString()} (${days?.toFixed(2)} dias)` : ' sem validade'}` };
  };
  return [
    {
      id: 'MT-27',
      title: 'Perzen_Normal troca a Esfera N pelo Thoroughbred de 30 dias',
      type: 'feliz',
      seed: seedMount(undefined, [[SRC, stack(ITEM.esferaN)]], { city: CITY.erion }),
      run: trade(NPC.perzenNormal as NpcSpec, ITEM.esferaN, ITEM.thoroughbred, CITY.erion),
    },
    {
      id: 'MT-28',
      title: 'Perzen sem a Esfera fala _SN_BRINGITEM',
      type: 'controle',
      seed: seedMount(undefined, [], { city: CITY.armia }),
      run: async (ctx) => {
        const c = ctx.c;
        const before = P.BASE_CARRY_SLOTS && JSON.stringify(c.self!.carry.slice(0, P.BASE_CARRY_SLOTS));
        const r = await talk(c, NPC.perzenMistico as NpcSpec, 0);
        const same = JSON.stringify(c.self!.carry.slice(0, P.BASE_CARRY_SLOTS)) === before;
        const pass = same && r.npcSaid.some((t) => /esfera/i.test(t));
        return { pass, evidence: { r, same }, note: `${r.t}: Perzen_Mistico (grade 8, Armia) sem a Esfera (M) → NPC [${r.npcSaid.join(' | ')}] ${txt(r)}; inventário inalterado: ${same}` };
      },
    },
    {
      id: 'MT-29',
      title: 'Perzen_Arcano dá o Thoroughbred 3987 (não o Gullfaxi) pela Esfera A',
      type: 'borda',
      seed: seedMount(undefined, [[SRC, stack(ITEM.esferaA)]], { city: CITY.azran }),
      run: trade(NPC.perzenArcano as NpcSpec, ITEM.esferaA, ITEM.thoroughbred, CITY.azran),
    },
    {
      id: 'MT-30',
      title: 'Perzen grade 10 (Noatum) não troca nada',
      type: 'controle',
      timeoutMs: 10 * MIN,
      seed: seedMount(undefined, [[SRC, stack(ITEM.esferaN)]], { coin: 5000 }),
      run: trade(NPC.perzen as NpcSpec, ITEM.esferaN, 0, CITY.armia, async (ctx) => {
        await teleportTile(ctx.c, ctx.log, TELEPORT.armiaToNoatum, 'Armia → Noatum');
      }),
    },
  ];
}

const quest: QuestSpec = { id: '18', name: 'Vida da montaria', cases };

export default quest;
