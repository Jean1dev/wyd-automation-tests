// Quest 16 — Combinações do NPC Ehre (docs/quests/16-ehre.md): Pacote Oriharucon, Pedra Misteriosa,
// Traje de montaria, Restauração do traje de montaria e Troca de alma.
//
// Cada caso é um personagem novo com os ingredientes semeados pelo banco em slots altos do inventário
// (o 1º login põe os itens iniciais nos primeiros vazios), o gold em `coin` e a alma em `soul`. O bot
// manda MSG_CombineItemEhre (0x2D3) com os slots nas posições 0..n (sem andar até o NPC: nem o legado
// nem o Go conferem a distância), espera o CombineComplete, reconecta e confere o banco.
import type { GameClient } from '../../client/GameClient.ts';
import { sleep } from '../../bot/util.ts';
import type { Db, SeedItem } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { EF_AMOUNT, EF_SANC, ITEM, MOUNT_COST, mountCostume, soulOf } from '../../world/quests/16-ehre.ts';
import type { CaseCtx, CaseResult, QuestSpec } from './runner.ts';

/** Primeiro slot dos ingredientes. */
const BASE = 20;

interface Seed {
  coin?: number;
  soul?: number;
  /** Ingredientes nas posições 0..n da janela, semeados nos slots BASE + i. */
  grid: SeedItem[];
}

async function seedChar(db: Db, name: string, s: Seed): Promise<void> {
  await db.setCharacter(name, { coin: s.coin ?? 0, soul: s.soul ?? 0 });
  for (const [i, it] of s.grid.entries()) await db.putItem(name, 'carry', BASE + i, it);
}

// ---------------------------------------------------------------- estado no banco

interface Saved {
  coin: number;
  soul: number;
  /** Slots BASE.. da janela: índice e efeitos. */
  grid: { slot: number; index: number; eff: [number, number][] }[];
}

async function saved(ctx: CaseCtx, n: number): Promise<Saved> {
  return ctx.query(async (db, ch) => {
    const r = await db.character(ch);
    const carry = await db.items(ch, 'carry');
    const grid = Array.from({ length: n }, (_, i) => {
      const it = carry.find((x) => x.slot === BASE + i);
      return { slot: BASE + i, index: it?.index ?? 0, eff: (it?.eff ?? []) as [number, number][] };
    });
    return { coin: Number(r.coin), soul: Number(r.soul), grid };
  });
}

const fmtItem = (g: Saved['grid'][number]) => (g.index ? `${g.index}${g.eff.some(([e, v]) => e || v) ? `[${g.eff.map(([e, v]) => `${e}:${v}`).join(',')}]` : ''}` : 'vazio');
const fmtS = (s: Saved) => `gold ${s.coin} alma ${s.soul} janela [${s.grid.map((g) => `${g.slot}:${fmtItem(g)}`).join(' ')}]`;
const sig = (s: Saved) => fmtS(s);

// ---------------------------------------------------------------- combinação

interface Answer {
  t: string;
  combine?: number;
  texts: string[];
  carrySlots: string[];
}

function answerOf(c: GameClient, since: number): Answer {
  const frames = c.framesSince(since);
  const cc = frames.find((f) => f.header.type === Op.CombineComplete);
  return {
    t: new Date().toISOString(),
    combine: cc ? P.parseNotice(cc.body) : undefined,
    texts: frames.filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body)),
    carrySlots: frames.filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body))
      .filter((x) => x.place === P.PLACE_CARRY).map((x) => `${x.slot}:${x.item.index}`),
  };
}

const fmtA = (a: Answer) => [a.combine !== undefined ? `CombineComplete ${a.combine}` : 'sem CombineComplete', ...a.texts.map((t) => `"${t}"`), a.carrySlots.length ? `SendItem [${a.carrySlots.join(' ')}]` : 'sem SendItem'].join(', ');

interface Step {
  answer: Answer;
  before: Saved;
  after: Saved;
}

const noteStep = (s: Step) => `${s.answer.t}: ${fmtA(s.answer)}; banco ${fmtS(s.before)} → ${fmtS(s.after)}`;

/** MSG_CombineItemEhre com os slots BASE..BASE+n−1 nas posições 0..n−1; reconecta e lê o banco. */
async function combine(ctx: CaseCtx, n: number): Promise<Step> {
  const before = await saved(ctx, n);
  const c = ctx.c;
  const since = c.mark;
  const inputs = Array.from({ length: n }, (_, i) => {
    const slot = BASE + i;
    const item = c.self!.carry[slot];
    return item?.index ? { slot, item } : undefined;
  });
  c.send(Op.CombineItemEhre, P.combineItem(inputs));
  try {
    await c.waitType(Op.CombineComplete, { timeoutMs: 6000, since, what: 'CombineComplete' });
  } catch {
    // o legado sai calado em alguns ramos
  }
  await sleep(1500);
  const answer = answerOf(c, since);
  await ctx.relog();
  const r: Step = { answer, before, after: await saved(ctx, n) };
  ctx.log.info('combinação do Ehre', r as unknown as Record<string, unknown>);
  return r;
}

/** Controle: recusa (CombineComplete 0), nada some, gold e alma iguais. */
function refused(s: Step): CaseResult {
  const pass = s.answer.combine === 0 && sig(s.after) === sig(s.before);
  return { pass, evidence: { ...s }, note: noteStep(s) };
}

const effOf = (g: Saved['grid'][number], ef: number) => g.eff.find(([e]) => e === ef)?.[1] ?? 0;
const sanc = (lvl: number): SeedItem => ({ index: ITEM.lancaCurva, eff: [[EF_SANC, lvl]] });
const amount = (index: number, n: number): SeedItem => ({ index, eff: [[EF_AMOUNT, n]] });

// ---------------------------------------------------------------- receitas

const ORI = (lvl: number): SeedItem[] => [{ index: ITEM.safira }, { index: ITEM.safira }, sanc(lvl)];
const MIST = (lac: number): SeedItem[] => [{ index: ITEM.ansuz }, { index: ITEM.uruz }, amount(ITEM.poeiraLac, lac)];
const MOUNT = (costume = 0): SeedItem => ({ index: ITEM.porco, eff: costume ? [[0, 0], [0, 0], [0, costume]] : [] });

/** Feliz das receitas 1/2: posições 0 e 1 somem, a 2 vira `index` com EF_AMOUNT 10. */
function product(s: Step, index: number): CaseResult {
  const [a, b, out] = s.after.grid;
  const pass = s.answer.combine === 1 && !a.index && !b.index && out.index === index && effOf(out, EF_AMOUNT) === 10;
  return { pass, evidence: { ...s }, note: noteStep(s) };
}

/** Feliz das receitas 6/7: o traje/restaurador some, o gold cai 1kk e a montaria fica com o stEffect[2] = `value`. */
function mountResult(s: Step, value: number): CaseResult {
  const [mount, used] = s.after.grid;
  const pass = s.answer.combine === 1 && !used.index && mount.index === ITEM.porco && mount.eff[2]?.[1] === value
    && s.after.coin === s.before.coin - MOUNT_COST;
  return { pass, evidence: { ...s }, note: noteStep(s) };
}

/** Troca de alma: as três pedras somem e a alma vira `soul`. */
function soulResult(s: Step, soul: number): CaseResult {
  const pass = s.answer.combine === 1 && s.after.grid.every((g) => !g.index) && s.after.soul === soul;
  return { pass, evidence: { ...s }, note: noteStep(s) };
}

const stones = (l: readonly number[]): SeedItem[] => l.map((index) => ({ index }));
const INVALID_ORDER = [ITEM.diamante, ITEM.diamante, ITEM.esmeralda] as const;

const quest: QuestSpec = {
  id: '16',
  name: 'Combinações do Ehre: Pacote Oriharucon, Pedra Misteriosa, Traje de montaria, Restauração e Troca de alma',
  cases: [
    // ---- Pacote Oriharucon (wyd-automation-tests#11)
    {
      id: 'EH-01',
      title: 'Pacote Oriharucon',
      type: 'feliz',
      seed: (db, ch) => seedChar(db, ch, { grid: ORI(9) }),
      run: async (ctx) => product(await combine(ctx, 3), ITEM.poeiraOri),
    },
    {
      id: 'EH-02',
      title: 'Pacote Oriharucon com item +8',
      type: 'controle',
      seed: (db, ch) => seedChar(db, ch, { grid: ORI(8) }),
      run: async (ctx) => refused(await combine(ctx, 3)),
    },
    {
      id: 'EH-03',
      title: 'Coroa de Atilla (747) na janela',
      type: 'controle',
      seed: (db, ch) => seedChar(db, ch, { grid: [...ORI(9), { index: ITEM.coroaAtilla }] }),
      run: async (ctx) => refused(await combine(ctx, 4)),
    },
    // ---- Pedra Misteriosa (wyd-automation-tests#12)
    {
      id: 'EH-04',
      title: 'Pedra Misteriosa',
      type: 'feliz',
      seed: (db, ch) => seedChar(db, ch, { grid: MIST(10) }),
      run: async (ctx) => product(await combine(ctx, 3), ITEM.pedraMisteriosa),
    },
    {
      id: 'EH-05',
      title: 'Pedra Misteriosa com 9 Lactolerium',
      type: 'borda',
      seed: (db, ch) => seedChar(db, ch, { grid: MIST(9) }),
      run: async (ctx) => refused(await combine(ctx, 3)),
    },
    // ---- Traje de montaria (wyd-automation-tests#13)
    {
      id: 'EH-06',
      title: 'Traje de montaria (Tigre Branco)',
      type: 'feliz',
      seed: (db, ch) => seedChar(db, ch, { coin: MOUNT_COST, grid: [MOUNT(), { index: ITEM.trajeTigre }] }),
      run: async (ctx) => mountResult(await combine(ctx, 2), mountCostume(ITEM.trajeTigre)),
    },
    {
      id: 'EH-07',
      title: 'Traje de montaria sem 1.000.000 de gold',
      type: 'controle',
      seed: (db, ch) => seedChar(db, ch, { coin: MOUNT_COST - 1, grid: [MOUNT(), { index: ITEM.trajeTigre }] }),
      run: async (ctx) => refused(await combine(ctx, 2)),
    },
    {
      id: 'EH-08',
      title: 'Traje de montaria, último traje (Galinha Fofinha)',
      type: 'borda',
      seed: (db, ch) => seedChar(db, ch, { coin: MOUNT_COST, grid: [MOUNT(), { index: ITEM.trajeGalinha }] }),
      run: async (ctx) => mountResult(await combine(ctx, 2), mountCostume(ITEM.trajeGalinha)),
    },
    // ---- Restauração do traje de montaria (wyd-automation-tests#14)
    {
      id: 'EH-09',
      title: 'Restauração do traje de montaria',
      type: 'feliz',
      seed: (db, ch) => seedChar(db, ch, { coin: MOUNT_COST, grid: [MOUNT(mountCostume(ITEM.trajeTigre)), { index: ITEM.restaurador }] }),
      run: async (ctx) => mountResult(await combine(ctx, 2), 0),
    },
    {
      id: 'EH-10',
      title: 'Restauração sem 1.000.000 de gold',
      type: 'controle',
      seed: (db, ch) => seedChar(db, ch, { coin: MOUNT_COST - 1, grid: [MOUNT(mountCostume(ITEM.trajeTigre)), { index: ITEM.restaurador }] }),
      run: async (ctx) => refused(await combine(ctx, 2)),
    },
    // ---- Troca de alma (wyd-automation-tests#15)
    {
      id: 'EH-11',
      title: 'Troca de alma: 3 Diamantes',
      type: 'feliz',
      seed: (db, ch) => seedChar(db, ch, { grid: stones([ITEM.diamante, ITEM.diamante, ITEM.diamante]) }),
      run: async (ctx) => soulResult(await combine(ctx, 3), soulOf([ITEM.diamante, ITEM.diamante, ITEM.diamante])!),
    },
    {
      id: 'EH-12',
      title: 'Troca de alma: Diamante, Esmeralda, Coral',
      type: 'feliz',
      seed: (db, ch) => seedChar(db, ch, { soul: soulOf([ITEM.diamante, ITEM.diamante, ITEM.diamante]), grid: stones([ITEM.diamante, ITEM.esmeralda, ITEM.coral]) }),
      run: async (ctx) => soulResult(await combine(ctx, 3), soulOf([ITEM.diamante, ITEM.esmeralda, ITEM.coral])!),
    },
    {
      id: 'EH-13',
      title: 'Troca de alma em ordem não reconhecida',
      type: 'borda',
      seed: (db, ch) => seedChar(db, ch, { soul: soulOf([ITEM.diamante, ITEM.diamante, ITEM.diamante]), grid: stones(INVALID_ORDER) }),
      run: async (ctx) => {
        // Legado (_MSG_CombineItemEhre.cpp:321-349): as pedras somem e a alma fica como estava.
        const s = await combine(ctx, 3);
        const pass = s.after.grid.every((g) => !g.index) && s.after.soul === s.before.soul;
        return { pass, evidence: { ...s }, note: noteStep(s) };
      },
    },
  ],
};

export default quest;
