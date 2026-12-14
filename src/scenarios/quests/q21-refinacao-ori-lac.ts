// Quest 21 — Refinação Ori/Lac e bloqueios (docs/quests/21-refinacao-ori-lac.md).
//
// Cada caso é um personagem novo com o destino (equipado, no inventário ou no baú) e as poeiras semeados pelo
// banco. O bot manda MSG_UseItem com a poeira (ou a pedra) sobre o destino (DestType/DestPos) e confere:
// - o texto do legado (Language.txt) num MessagePanel com HEADER.ID 0, como o SendClientMessage
//   (SendFunc.cpp:27-43): é o único que o cliente 7662 mostra (tmserver handler/notice.go:105-108);
// - o destino depois da resposta (SendItem) e no banco depois do relog;
// - a pilha da poeira no banco (o cliente não recebe o slot da poeira quando ela é gasta).
// Os casos estatísticos (RF-11 a RF-14 e RF-17) repetem o uso e ressemeiam quando o item sai do degrau.
import { killPlayer, placePair, setPkMode } from '../../bot/pvp.ts';
import { sleep } from '../../bot/util.ts';
import type { Db, SeedItem } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import {
  amountOf, EF_AMOUNT, EF_SANC, EQUIP, foldedChance, CELESTIAL_RATE, ITEM, PITY_CHANCE, plainChance, REF10_RATE, sancGem, sancLevel, sancPity,
  sancValue, TEXT, withinBinomial,
} from '../../world/quests/21-refinacao-ori-lac.ts';
import { PATH, PK_NEUTRAL, SEED, SPOT } from '../../world/quests/15-pvp-duelo.ts';
import { secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestCase, QuestSpec } from './runner.ts';

const PLACE_CARGO = 2;
type Kind = 'equip' | 'carry' | 'cargo';
const PLACE: Record<Kind, number> = { equip: P.PLACE_EQUIP, carry: P.PLACE_CARRY, cargo: PLACE_CARGO };

interface Put {
  kind: Kind;
  slot: number;
  item: SeedItem;
}

const sanc = (level: number, aux = 0): [number, number] => [EF_SANC, sancValue(level, aux)];
const stack = (n: number): [number, number][] => [[EF_AMOUNT, n]];
const espada = (level: number, aux = 0): SeedItem => ({ index: ITEM.espadaCurta, eff: level || aux ? [sanc(level, aux)] : [] });

/** Slot do inventário da poeira (ou da pedra) e do destino no inventário. */
const SRC = 0;
const DEST_CARRY = 1;

async function putAll(db: Db, ch: string, puts: Put[]): Promise<void> {
  for (const p of puts) {
    if (p.kind === 'cargo') await db.putCargoItem(ch, p.slot, p.item);
    else await db.putItem(ch, p.kind, p.slot, p.item);
  }
}

const seedOf = (puts: Put[], extra?: (db: Db, ch: string) => Promise<void>) => async (db: Db, ch: string) => {
  await putAll(db, ch, puts);
  if (extra) await extra(db, ch);
};

interface Item {
  index: number;
  eff: [number, number][];
}

const empty: Item = { index: 0, eff: [] };
const fmt = (it: Item | undefined) => {
  if (!it || !it.index) return 'vazio';
  const n = amountOf(it);
  const lv = it.eff.some(([e]) => e === EF_SANC || (e >= 116 && e <= 125)) ? ` +${sancLevel(it.eff)}` : '';
  const p = sancPity(it.eff) ? ` (sucesso ${sancPity(it.eff)})` : '';
  const g = sancGem(it.eff) >= 0 ? ` (jóia ${sancGem(it.eff)})` : '';
  return `${it.index}${lv}${p}${g}${n > 1 ? ` ×${n}` : ''} [${it.eff.filter(([e]) => e).map(([e, v]) => `${e}:${v}`).join(' ')}]`;
};
const sameItem = (a: Item | undefined, b: Item | undefined) =>
  (a?.index ?? 0) === (b?.index ?? 0) && JSON.stringify((a?.eff ?? []).filter(([e]) => e)) === JSON.stringify((b?.eff ?? []).filter(([e]) => e));

/** O item do slot no banco (personagem deslogado). */
async function dbSlot(db: Db, ch: string, kind: Kind, slot: number): Promise<Item> {
  const rows = kind === 'cargo' ? await db.cargoItems(ch) : await db.items(ch, kind);
  const r = rows.find((x) => x.slot === slot && x.index);
  return r ? { index: r.index, eff: r.eff } : empty;
}

/** O item do slot visto pelo cliente (o baú não vem no login). */
function liveSlot(ctx: CaseCtx, kind: Kind, slot: number): Item | undefined {
  const s = ctx.c.self;
  if (!s) return undefined;
  if (kind === 'equip') return s.equip[slot] ?? empty;
  if (kind === 'carry') return s.carry[slot] ?? empty;
  return undefined;
}

interface Text {
  text: string;
  id: number;
}

interface Use {
  t: string;
  texts: Text[];
  sendItems: string[];
  /** O SendItem do destino, se veio. */
  destSent?: Item;
  /** O SendItem da fonte (o legado devolve a poeira nas recusas). */
  srcSent?: Item;
  types: string[];
}

/** Manda MSG_UseItem da poeira do Carry[src] sobre o destino e junta as respostas. */
async function useOn(ctx: CaseCtx, src: number, kind: Kind, slot: number): Promise<Use> {
  const c = ctx.c;
  const since = c.mark;
  const t = new Date().toISOString();
  c.send(Op.UseItem, P.useItemOn(src, slot, PLACE[kind]));
  await c.waitFor((f) => f.header.type === Op.MessagePanel || f.header.type === Op.SendItem || f.header.type === Op.MessageBoxOk, { timeoutMs: 4000, since, what: 'resposta ao UseItem' })
    .catch(() => undefined);
  await sleep(700);
  const fr = c.framesSince(since);
  const items = fr.filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body));
  const dest = items.filter((x) => x.place === PLACE[kind] && x.slot === slot).at(-1);
  const srcIt = items.filter((x) => x.place === P.PLACE_CARRY && x.slot === src).at(-1);
  return {
    t,
    texts: fr.filter((f) => f.header.type === Op.MessagePanel).map((f) => ({ text: P.parseText(f.body), id: f.header.id })),
    sendItems: items.map((x) => `${x.place}:${x.slot}=${x.item.index}`),
    destSent: dest ? { index: dest.item.index, eff: dest.item.eff } : undefined,
    srcSent: srcIt ? { index: srcIt.item.index, eff: srcIt.item.eff } : undefined,
    types: [...new Set(fr.map((f) => `0x${f.header.type.toString(16)}`))],
  };
}

/** O texto do legado chegou num MessagePanel com HEADER.ID 0? */
const panel0 = (u: Use, text: string) => u.texts.some((x) => x.text === text && x.id === 0);
const saidText = (u: Use, text: string) => u.texts.some((x) => x.text === text);
const fmtTexts = (u: Use) => (u.texts.length ? u.texts.map((x) => `"${x.text}" (ID ${x.id})`).join(', ') : 'nenhum texto');

// ---------------------------------------------------------------- caso de um uso só

interface Single {
  puts: Put[];
  extra?: (db: Db, ch: string) => Promise<void>;
  /** Fonte (poeira/pedra) no Carry[SRC]; destino. */
  dest: { kind: Kind; slot: number };
  /** Texto esperado do legado. */
  text: string;
  /** O destino esperado no banco depois do relog, a partir do de antes. */
  expectDest: (before: Item) => Item | 'igual';
  /** A fonte é gasta (1 da pilha)? */
  spent: boolean;
  /** O legado devolve a fonte com SendItem (recusa)? */
  srcResent?: boolean;
}

function single(s: Single): Pick<QuestCase, 'seed' | 'run'> {
  return {
    seed: seedOf(s.puts, s.extra),
    run: async (ctx) => {
      const before = await ctx.query((db, ch) => dbSlot(db, ch, s.dest.kind, s.dest.slot));
      const srcBefore = await ctx.query((db, ch) => dbSlot(db, ch, 'carry', SRC));
      const live = liveSlot(ctx, s.dest.kind, s.dest.slot);
      const hp = ctx.c.self?.hp;
      const u = await useOn(ctx, SRC, s.dest.kind, s.dest.slot);
      await ctx.relog();
      const after = await ctx.query((db, ch) => dbSlot(db, ch, s.dest.kind, s.dest.slot));
      const srcAfter = await ctx.query((db, ch) => dbSlot(db, ch, 'carry', SRC));
      const base = before.index ? before : (live ?? before);
      const want = s.expectDest(base);
      const destOk = want === 'igual' ? sameItem(after, base) : sameItem(after, want);
      const srcWant = s.spent ? amountOf(srcBefore) - 1 : amountOf(srcBefore);
      const srcOk = amountOf(srcAfter) === srcWant && (srcWant === 0 || srcAfter.index === srcBefore.index);
      const textOk = s.text ? panel0(u, s.text) : u.texts.length === 0;
      const resentOk = s.srcResent === undefined || !!u.srcSent === s.srcResent;
      const pass = destOk && srcOk && textOk && resentOk;
      const parts = [
        `${u.t}: ${fmt(srcBefore)} do Carry[${SRC}] sobre ${s.dest.kind}[${s.dest.slot}] ${fmt(base)}${hp !== undefined ? ` (HP ${hp})` : ''}`,
        `textos: ${fmtTexts(u)}${textOk ? '' : ` (esperado "${s.text || 'nenhum'}" com ID 0)`}`,
        `SendItem [${u.sendItems.join(' ')}]`,
        `banco depois do relog: destino ${fmt(after)}${destOk ? '' : ` (esperado ${want === 'igual' ? 'igual' : fmt(want)})`}, fonte ${fmt(srcAfter)}${srcOk ? '' : ` (esperado ×${srcWant})`}`,
      ];
      if (!resentOk) parts.push(`fonte ${s.srcResent ? 'não foi devolvida' : 'devolvida'} por SendItem`);
      return { pass, evidence: { before, live, srcBefore, use: u, after, srcAfter, hp }, note: parts.join('; ') };
    },
  };
}

/** Recusa: o destino e a fonte ficam, e o legado devolve a fonte com SendItem. */
const refusal = (puts: Put[], dest: Single['dest'], text: string, extra?: Single['extra']) =>
  single({ puts, dest, text, expectDest: () => 'igual', spent: false, srcResent: true, extra });

// ---------------------------------------------------------------- casos repetidos

interface Attempt {
  n: number;
  t: string;
  slot: number;
  before: string;
  after: string;
  outcome: 'sucesso' | 'falha' | 'recusa' | 'sem resposta';
  texts: string;
}

interface Loop {
  attempts: Attempt[];
  rounds: number;
  ids: number[];
}

/**
 * Usa uma Lac por vez sobre os destinos de `targets` até `stop` dizer chega. `fresh` diz se o destino ainda
 * está no degrau do caso; quando nenhum está, ressemeia (`reseed`) até `maxRounds`.
 */
async function lacLoop(
  ctx: CaseCtx,
  o: {
    kind: Kind;
    targets: number[];
    seed: (db: Db, ch: string) => Promise<void>;
    dustSlots: number[];
    perSlot: number;
    max: number;
    maxRounds: number;
    fresh: (it: Item) => boolean;
    stop: (a: Attempt, all: Attempt[]) => boolean;
  },
): Promise<Loop> {
  const attempts: Attempt[] = [];
  const ids: number[] = [];
  let rounds = 1;
  let used = o.dustSlots.map(() => 0);
  for (let n = 1; n <= o.max; n++) {
    let slot = o.targets.find((s) => o.fresh(liveSlot(ctx, o.kind, s) ?? empty));
    if (slot === undefined) {
      if (rounds >= o.maxRounds) break;
      await ctx.reseed(o.seed);
      rounds++;
      used = o.dustSlots.map(() => 0);
      slot = o.targets.find((s) => o.fresh(liveSlot(ctx, o.kind, s) ?? empty));
      if (slot === undefined) break;
    }
    const di = used.findIndex((u) => u < o.perSlot);
    if (di < 0) {
      if (rounds >= o.maxRounds) break;
      await ctx.reseed(o.seed);
      rounds++;
      used = o.dustSlots.map(() => 0);
      n--;
      continue;
    }
    const before = liveSlot(ctx, o.kind, slot) ?? empty;
    const u = await useOn(ctx, o.dustSlots[di], o.kind, slot);
    used[di]++;
    const after = liveSlot(ctx, o.kind, slot) ?? empty;
    for (const x of u.texts) ids.push(x.id);
    const outcome: Attempt['outcome'] = saidText(u, TEXT.refineSuccess) ? 'sucesso'
      : saidText(u, TEXT.failToRefine) ? 'falha'
        : u.texts.length || u.srcSent ? 'recusa' : 'sem resposta';
    if (outcome === 'recusa' || outcome === 'sem resposta') used[di]--;
    const a: Attempt = { n, t: u.t, slot, before: fmt(before), after: fmt(after), outcome, texts: fmtTexts(u) };
    attempts.push(a);
    ctx.log.info('tentativa', a as unknown as Record<string, unknown>);
    if (o.stop(a, attempts)) break;
  }
  return { attempts, rounds, ids };
}

const count = (l: Loop, o: Attempt['outcome']) => l.attempts.filter((a) => a.outcome === o).length;
const summary = (l: Loop) =>
  `${l.attempts.length} tentativas em ${l.rounds} semeadura(s): ${count(l, 'sucesso')} sucesso, ${count(l, 'falha')} falha, ${count(l, 'recusa')} recusa, ${count(l, 'sem resposta')} sem resposta`
  + `; HEADER.ID dos textos: ${[...new Set(l.ids)].join(', ') || '—'}`;
const fmtAttempt = (a: Attempt) => `#${a.n} ${a.t.slice(11, 19)} [${a.slot}] ${a.before} → ${a.after} (${a.outcome}: ${a.texts})`;
const ids0 = (l: Loop) => l.ids.every((id) => id === 0);

const lacStacks = (slots: number[], n: number): Put[] => slots.map((s) => ({ kind: 'carry' as const, slot: s, item: { index: ITEM.lac, eff: stack(n) } }));

// ---------------------------------------------------------------- casos

/** Atributos de luta (como a quest 15): HP 900 abaixo do 200, 8000 acima. */
async function fighter(db: Db, n: string, f: { level: number; exp?: number; str: number; dex: number; con: number; int: number }): Promise<void> {
  const hp = f.level >= 200 ? 8000 : 900;
  await db.setCharacter(n, { level: f.level, exp: f.exp ?? 0, str: f.str, dex: f.dex, con: f.con, int: f.int, max_hp: hp, hp, max_mp: 500, mp: 500, pk_point: PK_NEUTRAL, guilty: 0 });
}

const W = { kind: 'equip' as const, slot: EQUIP.arma };
const oriAt = (n = 1): Put => ({ kind: 'carry', slot: SRC, item: { index: ITEM.ori, eff: n > 1 ? stack(n) : [] } });
const lacAt = (n = 1): Put => ({ kind: 'carry', slot: SRC, item: { index: ITEM.lac, eff: n > 1 ? stack(n) : [] } });
const weapon = (level: number, aux = 0): Put => ({ kind: 'equip', slot: EQUIP.arma, item: espada(level, aux) });
const refined = (level: number) => (b: Item): Item => ({ index: b.index, eff: b.eff.map(([e, v]) => (e === EF_SANC ? [e, sancValue(level)] : [e, v])) as [number, number][] });

const quest: QuestSpec = {
  id: '21',
  name: 'Refinação Ori/Lac e bloqueios',
  cases: [
    {
      id: 'RF-01',
      title: 'Ori na arma +0 equipada',
      type: 'feliz',
      ...single({
        puts: [weapon(0), oriAt()], dest: W, text: TEXT.refineSuccess, spent: true,
        expectDest: (b) => ({ index: b.index, eff: [[EF_SANC, 1]] }),
      }),
    },
    {
      id: 'RF-02',
      title: 'Ori na arma +5 com pilha de 2',
      type: 'feliz',
      ...single({ puts: [weapon(5), oriAt(2)], dest: W, text: TEXT.refineSuccess, spent: true, expectDest: refined(6) }),
    },
    {
      id: 'RF-03',
      title: 'Ori na arma +6',
      type: 'controle',
      ...refusal([weapon(6), oriAt()], W, TEXT.cantRefineMore),
    },
    {
      id: 'RF-04',
      title: 'Lac na arma +6',
      type: 'feliz',
      // +6 com Lac é 70% no SancRate.txt (PL 7); o sucesso acumulado 10 soma 3 × 10 e leva a 100%.
      ...single({ puts: [weapon(6, 10), lacAt()], dest: W, text: TEXT.refineSuccess, spent: true, expectDest: refined(7) }),
    },
    {
      id: 'RF-05',
      title: 'Lac na arma +9',
      type: 'controle',
      ...refusal([weapon(9), lacAt()], W, TEXT.cantRefineMore),
    },
    {
      id: 'RF-06',
      title: 'Item +0 com 3 adicionais',
      type: 'borda',
      ...refusal([{ kind: 'equip', slot: EQUIP.arma, item: { index: ITEM.espadaCurta, eff: [[2, 5], [3, 5], [4, 5]] } }, oriAt()], W, TEXT.cantRefineMore),
    },
    {
      id: 'RF-07',
      title: 'Destino é uma poção',
      type: 'controle',
      ...refusal([{ kind: 'carry', slot: DEST_CARRY, item: { index: ITEM.pocao } }, oriAt()], { kind: 'carry', slot: DEST_CARRY }, TEXT.onlyToEquips),
    },
    {
      id: 'RF-08',
      title: 'Destino com EF_NOSANC',
      type: 'controle',
      ...refusal([{ kind: 'equip', slot: EQUIP.pedra10, item: { index: ITEM.pedraImortalidade } }, oriAt()], { kind: 'equip', slot: EQUIP.pedra10 }, TEXT.cantRefineMore),
    },
    {
      id: 'RF-09',
      title: 'Destino no baú',
      type: 'borda',
      ...refusal([{ kind: 'cargo', slot: 0, item: espada(0) }, oriAt()], { kind: 'cargo', slot: 0 }, TEXT.onlyToEquips),
    },
    {
      id: 'RF-10',
      title: 'Destino é o rosto (Equip[0])',
      type: 'borda',
      ...refusal([oriAt()], { kind: 'equip', slot: EQUIP.rosto }, TEXT.onlyToEquips),
    },
    {
      id: 'RF-11',
      title: 'Lac na arma +10 (15%)',
      type: 'feliz',
      timeoutMs: 15 * 60_000,
      seed: seedOf([
        { kind: 'equip', slot: EQUIP.arma, item: espada(10, 1) },
        { kind: 'equip', slot: EQUIP.escudo, item: espada(10, 1) },
        ...lacStacks([0, 1, 2], 20),
      ]),
      run: async (ctx) => {
        const N = 60;
        const seed = seedOf([
          { kind: 'equip', slot: EQUIP.arma, item: espada(10, 1) },
          { kind: 'equip', slot: EQUIP.escudo, item: espada(10, 1) },
          ...lacStacks([0, 1, 2], 20),
        ]);
        const l = await lacLoop(ctx, {
          kind: 'equip', targets: [EQUIP.arma, EQUIP.escudo], seed, dustSlots: [0, 1, 2], perSlot: 20, max: N, maxRounds: 25,
          fresh: (it) => it.index === ITEM.espadaCurta && sancLevel(it.eff) === 10,
          stop: (a) => a.outcome === 'recusa' || a.outcome === 'sem resposta',
        });
        const ok = l.attempts.filter((a) => a.outcome === 'sucesso' || a.outcome === 'falha');
        const succ = count(l, 'sucesso');
        // Sucesso: +11 com a jóia 1; falha: o item não muda.
        const shapes = l.attempts.every((a) => (a.outcome === 'sucesso' ? a.after.includes('+11') && a.after.includes('jóia 1')
          : a.outcome === 'falha' ? a.after === a.before : false));
        const p = plainChance(REF10_RATE);
        const stat = withinBinomial(succ, ok.length, p);
        const pass = ok.length === l.attempts.length && l.attempts.length >= N && shapes && stat && ids0(l);
        return {
          pass,
          evidence: { attempts: l.attempts, rounds: l.rounds, ids: [...new Set(l.ids)], p },
          note: `${summary(l)}; esperado ~${Math.round(p * 100)}% (${(p * ok.length).toFixed(1)} de ${ok.length})${stat ? '' : ' FORA da faixa de 3 desvios'}`
            + `${shapes ? '' : '; formato do item errado: ' + l.attempts.filter((a) => a.outcome !== 'falha' || a.after !== a.before).slice(0, 3).map(fmtAttempt).join(' | ')}`
            + `; primeiras: ${l.attempts.slice(0, 3).map(fmtAttempt).join(' | ')}`,
        };
      },
    },
    {
      id: 'RF-12',
      title: 'Lac no Celestial +8 até falhar',
      type: 'borda',
      timeoutMs: 15 * 60_000,
      seed: seedOf([{ kind: 'equip', slot: EQUIP.arma, item: { index: ITEM.celestial, eff: [sanc(8)] } }, ...lacStacks([0], 20)]),
      run: async (ctx) => {
        const seed = seedOf([{ kind: 'equip', slot: EQUIP.arma, item: { index: ITEM.celestial, eff: [sanc(8)] } }, ...lacStacks([0], 20)]);
        const l = await lacLoop(ctx, {
          kind: 'equip', targets: [EQUIP.arma], seed, dustSlots: [0], perSlot: 20, max: 20, maxRounds: 3,
          fresh: (it) => it.index === ITEM.celestial && sancLevel(it.eff) >= 8,
          stop: (a) => a.outcome !== 'sucesso',
        });
        const last = l.attempts.at(-1);
        // Legado: na falha o Celestial volta a +0 (BASE_SetItemSanc(dest, 0, 0), _MSG_UseItem.cpp:499).
        const pass = !!last && last.outcome === 'falha' && last.after.startsWith(`${ITEM.celestial} +0`) && ids0(l);
        return {
          pass,
          evidence: { attempts: l.attempts, rounds: l.rounds, ids: [...new Set(l.ids)], chance8: foldedChance(CELESTIAL_RATE[8]) },
          note: `${summary(l)}; ${l.attempts.map(fmtAttempt).join(' | ')}; esperado na falha ${ITEM.celestial} +0`,
        };
      },
    },
    {
      id: 'RF-13',
      title: 'Lac no selado 1234 +8 (inventário) até falhar',
      type: 'borda',
      timeoutMs: 15 * 60_000,
      seed: seedOf([{ kind: 'carry', slot: DEST_CARRY, item: { index: ITEM.selado, eff: [sanc(8)] } }, ...lacStacks([0], 20)]),
      run: async (ctx) => {
        const seed = seedOf([{ kind: 'carry', slot: DEST_CARRY, item: { index: ITEM.selado, eff: [sanc(8)] } }, ...lacStacks([0], 20)]);
        const l = await lacLoop(ctx, {
          kind: 'carry', targets: [DEST_CARRY], seed, dustSlots: [0], perSlot: 20, max: 20, maxRounds: 4,
          // No +9 o selado trava (_MSG_UseItem.cpp:227): ressemeia em +8.
          fresh: (it) => it.index === ITEM.selado && sancLevel(it.eff) === 8,
          stop: (a) => a.outcome === 'falha' || a.outcome === 'sem resposta' || (a.outcome === 'recusa' && !a.before.includes('+9')),
        });
        const last = l.attempts.at(-1);
        await ctx.relog();
        const db = await ctx.query((d, ch) => dbSlot(d, ch, 'carry', DEST_CARRY));
        // Legado: na falha o selado some (BASE_ClearItem, _MSG_UseItem.cpp:318).
        const pass = !!last && last.outcome === 'falha' && last.after === 'vazio' && !db.index && ids0(l);
        return {
          pass,
          evidence: { attempts: l.attempts, rounds: l.rounds, ids: [...new Set(l.ids)], db },
          note: `${summary(l)}; ${l.attempts.map(fmtAttempt).join(' | ')}; banco depois do relog Carry[${DEST_CARRY}] ${fmt(db)}; esperado na falha o selado destruído`,
        };
      },
    },
    {
      id: 'RF-14',
      title: 'Lac no brinco +9 (Equip[8]) até falhar',
      type: 'borda',
      timeoutMs: 15 * 60_000,
      seed: seedOf([{ kind: 'equip', slot: EQUIP.brinco, item: { index: ITEM.brinco, eff: [sanc(9)] } }, ...lacStacks([0], 20)]),
      run: async (ctx) => {
        const seed = seedOf([{ kind: 'equip', slot: EQUIP.brinco, item: { index: ITEM.brinco, eff: [sanc(9)] } }, ...lacStacks([0], 20)]);
        const l = await lacLoop(ctx, {
          kind: 'equip', targets: [EQUIP.brinco], seed, dustSlots: [0], perSlot: 20, max: 20, maxRounds: 3,
          fresh: (it) => it.index === ITEM.brinco && sancLevel(it.eff) >= 9,
          stop: (a) => a.outcome !== 'sucesso',
        });
        const last = l.attempts.at(-1);
        await ctx.relog();
        const db = await ctx.query((d, ch) => dbSlot(d, ch, 'equip', EQUIP.brinco));
        // Legado: brinco +9..+14 com Lac no Equip[8], 15% (rand()%100 <= 15); a falha destrói (_MSG_UseItem.cpp:787).
        const pass = !!last && last.outcome === 'falha' && last.after === 'vazio' && !db.index && ids0(l);
        return {
          pass,
          evidence: { attempts: l.attempts, rounds: l.rounds, ids: [...new Set(l.ids)], db },
          note: `${summary(l)}; ${l.attempts.map(fmtAttempt).join(' | ')}; banco depois do relog Equip[8] ${fmt(db)}; esperado na falha o brinco destruído`,
        };
      },
    },
    {
      id: 'RF-15',
      title: 'Poeira na Pedra do Lorde Orc 1752',
      type: 'feliz',
      // O ramo das pedras de boss (:515) é inalcançável: a 1752 tem EF_NOSANC 1 e o teste de :365 vem antes.
      ...refusal([{ kind: 'equip', slot: EQUIP.pedra11, item: { index: ITEM.pedraLordeOrc } }, oriAt()], { kind: 'equip', slot: EQUIP.pedra11 }, TEXT.cantRefineMore),
    },
    {
      id: 'RF-16',
      title: 'Pedra de Spinner 575 sobre armadura de outro UniqueType',
      type: 'controle',
      ...single({
        puts: [{ kind: 'carry', slot: SRC, item: { index: ITEM.spinner } }, { kind: 'carry', slot: DEST_CARRY, item: { index: ITEM.armaduraDourada } }],
        dest: { kind: 'carry', slot: DEST_CARRY }, text: TEXT.onlyLevel1Armor, expectDest: () => 'igual', spent: false, srcResent: true,
      }),
    },
    {
      id: 'RF-17',
      title: 'Falha de Lac acumula sucesso (75%)',
      type: 'borda',
      timeoutMs: 15 * 60_000,
      // +3 com Lac é 100% (PL 4): não falha. O caso usa +8 (PL 9 = 10%), onde a falha é a regra.
      seed: seedOf([weapon(8, 0), ...lacStacks([0, 1], 20)]),
      run: async (ctx) => {
        const seed = seedOf([weapon(8, 0), ...lacStacks([0, 1], 20)]);
        const l = await lacLoop(ctx, {
          kind: 'equip', targets: [EQUIP.arma], seed, dustSlots: [0, 1], perSlot: 20, max: 30, maxRounds: 10,
          fresh: (it) => it.index === ITEM.espadaCurta && sancLevel(it.eff) === 8,
          stop: (a) => a.outcome === 'recusa' || a.outcome === 'sem resposta',
        });
        const fails = l.attempts.filter((a) => a.outcome === 'falha');
        const pity = (s: string) => Number(/sucesso (\d+)/.exec(s)?.[1] ?? 0);
        const lvlKept = fails.every((a) => a.after.startsWith(`${ITEM.espadaCurta} +8`));
        const deltas = fails.map((a) => pity(a.after) - pity(a.before));
        const deltaOk = deltas.every((d) => d === 0 || d === 1);
        const up = deltas.filter((d) => d === 1).length;
        const stat = withinBinomial(up, fails.length, PITY_CHANCE);
        const pass = fails.length >= 15 && lvlKept && deltaOk && stat && ids0(l);
        return {
          pass,
          evidence: { attempts: l.attempts, rounds: l.rounds, ids: [...new Set(l.ids)], deltas },
          note: `${summary(l)}; nas ${fails.length} falhas o nível ${lvlKept ? 'ficou +8' : 'MUDOU'}, o sucesso acumulado subiu em ${up}`
            + ` (esperado ~75% = ${(fails.length * PITY_CHANCE).toFixed(1)})${stat ? '' : ' FORA da faixa'}${deltaOk ? '' : `, deltas ${deltas.join(',')}`}`
            + `; primeiras: ${l.attempts.slice(0, 4).map(fmtAttempt).join(' | ')}`,
        };
      },
    },
    {
      id: 'RF-18',
      title: 'Bot com HP 0',
      type: 'controle',
      timeoutMs: 8 * 60_000,
      // O login restaura o HP semeado 0 (entrou com 100): a morte vem de um segundo personagem na arena de Armia.
      seed: seedOf([weapon(0), oriAt()], async (db, ch) => fighter(db, ch, SEED.victim)),
      run: async (ctx) => {
        const b = await secondChar(ctx, async (db, n) => fighter(db, n, SEED.attacker));
        try {
          const ok = await placePair(b.c, ctx.c, SPOT.armiaArena, PATH.armiaArena);
          if (!ok) throw new Error('os dois personagens não se viram na arena de Armia');
          await setPkMode(b.c, true);
          await setPkMode(ctx.c, true);
          const k = await killPlayer(b.c, ctx.c);
          if (!k.killed) throw new Error(`a vítima não morreu (HP ${ctx.c.self?.hp})`);
          await sleep(1500);
          const hp = ctx.c.self!.hp;
          const before = liveSlot(ctx, 'equip', EQUIP.arma) ?? empty;
          const u = await useOn(ctx, SRC, 'equip', EQUIP.arma);
          const live = liveSlot(ctx, 'equip', EQUIP.arma) ?? empty;
          b.c.close();
          await ctx.relog();
          const after = await ctx.query((db, ch) => dbSlot(db, ch, 'equip', EQUIP.arma));
          const src = await ctx.query((db, ch) => dbSlot(db, ch, 'carry', SRC));
          const pass = hp <= 0 && u.texts.length === 0 && !u.destSent && sameItem(after, before) && src.index === ITEM.ori;
          return {
            pass,
            evidence: { hp, before, use: u, live, after, src, swings: k.swings.length },
            note: `${u.t}: morto por ${b.name} (HP ${hp}), Ori do Carry[${SRC}] sobre a arma ${fmt(before)}; textos: ${fmtTexts(u)}; SendItem [${u.sendItems.join(' ')}]; `
              + `banco depois do relog: arma ${fmt(after)}, fonte ${fmt(src)}`,
          };
        } finally {
          b.c.close();
        }
      },
    },
    {
      id: 'RF-19',
      title: 'Ori na arma +0 no inventário',
      type: 'controle',
      // Fora do equipamento só o selado refina (_MSG_UseItem.cpp:169-334); o resto recebe _NN_Only_To_Equips.
      ...refusal([{ kind: 'carry', slot: DEST_CARRY, item: espada(0) }, oriAt()], { kind: 'carry', slot: DEST_CARRY }, TEXT.onlyToEquips),
    },
  ],
};

export default quest;
