// Quest 29 — Composições (docs/quests/29-composicoes.md). Rodada atual: Alquimista Odin, receitas fixas de 7 itens.
//
// Cada caso é um personagem novo com os ingredientes semeados nos slots BASE.. do inventário; o bot manda
// MSG_CombineItemOdin (0x02D2) com os slots nas posições 0..6 (sem andar até o NPC, como no Ehre), espera o
// MSG_CombineComplete (0 inválida, 1 sucesso, 2 falhou por sorteio) e confere o inventário. Receita aceita = CombineComplete 1 ou 2
// e os 7 ingredientes consumidos; no 1 o resultado cai em InvenPos[0]. O Odin não tem recusa de receita: fora das fixas cai na
// composição de sets (a issue #32 esperava "inválida"; o legado consome a janela).
import type { GameClient } from '../../client/GameClient.ts';
import { sleep } from '../../bot/util.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { ALQ, INVALID_ITEM, OUT, RUNES } from '../../world/quests/29-composicoes.ts';
import { sancValue } from '../../world/quests/21-refinacao-ori-lac.ts';
import { carryOf } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestCase, QuestSpec } from './runner.ts';

const BASE = 20;

interface Answer { combine?: number; texts: string[] }

async function combineWith(ctx: CaseCtx, op: number, n: number) {
  const c: GameClient = ctx.c;
  const grid = Array.from({ length: n }, (_, i) => c.self!.carry[BASE + i]);
  const before = carryOf(c).filter((x) => x.slot >= BASE && x.slot < BASE + n);
  const since = c.mark;
  c.send(op, P.combineItem(grid.map((item, i) => (item?.index ? { slot: BASE + i, item } : undefined))));
  try { await c.waitType(Op.CombineComplete, { timeoutMs: 6000, since, what: 'CombineComplete' }); } catch { /* o legado sai calado */ }
  await sleep(1500);
  const frames = c.framesSince(since);
  const cc = frames.find((f) => f.header.type === Op.CombineComplete);
  const a: Answer = {
    combine: cc ? P.parseNotice(cc.body) : undefined,
    texts: frames.filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body)),
  };
  const after = carryOf(c).filter((x) => x.slot >= BASE && x.slot < BASE + n);
  return { a, before: before.map((x) => `${x.slot}:${x.index}`), after: after.map((x) => `${x.slot}:${x.index}`) };
}

const seedGrid = (items: readonly (number | { index: number; sanc?: number; amount?: number })[], special2 = 0) => async (db: Parameters<NonNullable<QuestCase['seed']>>[0], ch: string) => {
  await db.setCharacter(ch, { level: 99, hp: 3000, max_hp: 3000 });
  if (special2) await db.setSpecial(ch, [0, 0, special2, 0]);
  for (const [i, it] of items.entries()) {
    const index = typeof it === 'number' ? it : it.index;
    await db.putItem(ch, 'carry', BASE + i, typeof it === 'number' ? { index } : { index, eff: [...(it.sanc != null ? [[43, it.sanc]] : []), ...(it.amount != null ? [[61, it.amount]] : [])] as [number, number][] });
  }
};

/**
 * Alquimia do Hunter (_MSG_CombineItemAlquimia.cpp): só a classe 3; receita aceita consome a janela e dá 3200+combine em
 * InvenPos[0] com chance (Special[2]+1)/6 num sorteio 0..99 (CombineComplete 1) ou falha (2). Fora das 10 receitas: 0 e nada muda.
 */
const alquimia = (id: string, title: string, recipe: readonly (number | { index: number; sanc: number })[], combine: number): QuestCase => ({
  id, title, type: 'feliz', charClass: 3,
  seed: seedGrid(recipe, 100),
  run: async (ctx): Promise<CaseResult> => {
    const r = await combineWith(ctx, Op.CombineItemAlquimia, recipe.length);
    const ok = r.a.combine === 1;
    const failed = r.a.combine === 2;
    const pass = (ok && r.after.length === 1 && r.after[0] === `${BASE}:${3200 + combine}`) || (failed && r.after.length === 0);
    return { pass, evidence: r, note: `CombineComplete ${r.a.combine ?? 'nenhum'} ${ok ? '(sucesso)' : failed ? '(falhou no sorteio; receita aceita)' : '(RECUSADA)'}; janela ${r.before.join(' ')} → ${r.after.join(' ') || 'vazia'}` };
  },
});

/** Receita fixa aceita: 1 (sucesso, com o resultado em InvenPos[0]) ou 2 (falhou no sorteio), com os 7 ingredientes consumidos. */
const accepted = (id: string, title: string, items: readonly number[], out: number): QuestCase => ({
  id, title, type: 'feliz',
  seed: seedGrid(items),
  run: async (ctx): Promise<CaseResult> => {
    const r = await combineWith(ctx, Op.CombineItemOdin, 7);
    const ok = r.a.combine === 1;
    const failed = r.a.combine === 2;
    const consumed = r.after.filter((s) => !s.endsWith(`:${out}`)).length === 0;
    const pass = (ok && r.after.length === 1 && r.after[0] === `${BASE}:${out}`) || (failed && r.after.length === 0);
    return { pass: pass && consumed, evidence: r,
      note: `CombineComplete ${r.a.combine ?? 'nenhum'} ${ok ? '(sucesso)' : failed ? '(falhou no sorteio; receita aceita)' : '(RECUSADA)'}; janela ${r.before.join(' ')} → ${r.after.join(' ') || 'vazia'}; textos ${JSON.stringify(r.a.texts)}` };
  },
});

/**
 * Receita fora das fixas: no legado GetMatchCombineOdin devolve 0 e o fluxo cai na "composição de sets"
 * (_MSG_CombineItemOdin.cpp:132-): a janela é consumida e, no sucesso, o Item[1] volta em InvenPos[1] com
 * sIndex = g_pItemList[Item[0]].Extra. Não é recusa: o item 747 e a ordem errada dos cristais passam por aqui.
 */
const asSetComposition = (id: string, title: string, items: readonly number[]): QuestCase => ({
  id, title, type: 'controle',
  seed: seedGrid(items),
  run: async (ctx): Promise<CaseResult> => {
    const r = await combineWith(ctx, Op.CombineItemOdin, items.length);
    const ok = r.a.combine === 1;
    const pass = (ok && r.after.length === 1 && r.after[0].startsWith(`${BASE + 1}:`)) || (r.a.combine === 2 && r.after.length === 0);
    return { pass, evidence: r, note: `CombineComplete ${r.a.combine ?? 'nenhum'}; janela ${r.before.join(' ')} → ${r.after.join(' ') || 'vazia'} (legado: composição de sets, resultado em InvenPos[1])` };
  },
});

const alqControl = (id: string, title: string, recipe: readonly number[], charClass: number): QuestCase => ({
  id, title, type: 'controle', charClass,
  seed: seedGrid(recipe, 100),
  run: async (ctx): Promise<CaseResult> => {
    const r = await combineWith(ctx, Op.CombineItemAlquimia, recipe.length);
    const pass = (r.a.combine === 0 || r.a.combine === undefined) && r.after.join() === r.before.join();
    return { pass, evidence: r, note: `CombineComplete ${r.a.combine ?? 'nenhum'}; janela ${r.before.join(' ')} → ${r.after.join(' ')}` };
  },
});

/**
 * Ailyn (_MSG_CombineItemAilyn.cpp, 0x03B5): o custo de 50M vem ANTES do teste da receita. Gold curto → "Você precisa de 50000000 Gold."
 * e CombineComplete 0; receita inválida com gold → "Há algo de errado na combinação." e CombineComplete 0. Nos dois nada é consumido.
 */
const ailyn = (id: string, title: string, coin: number, say: RegExp, op: number = Op.CombineItemAilyn, grid: number[] = [413, 412, 2441, 2442, 2443, 2444, 4127]): QuestCase => ({
  id, title, type: 'controle',
  seed: async (db, ch) => { await seedGrid(grid)(db, ch); await db.setCharacter(ch, { coin }); },
  run: async (ctx): Promise<CaseResult> => {
    const coinBefore = ctx.c.self!.coin;
    const r = await combineWith(ctx, op, 7);
    const coinAfter = ctx.c.self!.coin;
    const pass = r.a.combine === 0 && r.a.texts.some((t) => say.test(t)) && r.after.join() === r.before.join() && coinAfter === coinBefore;
    return { pass, evidence: { ...r, coinBefore, coinAfter }, note: `CombineComplete ${r.a.combine ?? 'nenhum'}; textos ${JSON.stringify(r.a.texts)}; gold ${coinBefore}→${coinAfter}; janela ${r.before.join(' ')} → ${r.after.join(' ')}` };
  },
});

/** Refino +11→+12 do Odin (GetMatchCombineOdin combine 2): 2× Lac(413, qtd ≥ 10), item +11 (valor empacotado, sancValue(11)), 4 Pedras Secretas distintas. */
const REFINO = (stones: number[], level = 11) => [{ index: 413, amount: 10 }, { index: 413, amount: 10 }, { index: 1101, sanc: sancValue(level) }, ...stones];
const odinRefino = (id: string, title: string, stones: number[], ok: boolean, level = 11, why = 'falta uma secreta distinta → CombineComplete 0, nada consumido'): QuestCase => ({
  id, title, type: ok ? 'feliz' : 'controle',
  seed: seedGrid(REFINO(stones, level)),
  run: async (ctx): Promise<CaseResult> => {
    const r = await combineWith(ctx, Op.CombineItemOdin, 7);
    const item = ctx.c.self!.carry[BASE + 2];
    const sancNow = item?.eff?.find((e) => e[0] === 43)?.[1];
    const pass = ok
      ? r.a.combine === 1 && item?.index === 1101 && sancNow === sancValue(level + 1) && r.after.length === 1
      : r.a.combine === 0 && r.after.join() === r.before.join();
    return { pass, evidence: { ...r, sancNow },
      note: `CombineComplete ${r.a.combine ?? 'nenhum'}; janela depois: ${r.after.join(' ') || 'vazia'}; item sanc ${sancNow ?? '—'} (legado: ${ok ? 'sucesso certo (taxa 100), item +11 → +12 (sancValue 234 → 238), resto consumido' : why})` };
  },
});

const quest: QuestSpec = {
  id: '29',
  name: 'Composições (Odin)',
  cases: [
    accepted('OD-06', 'Sete Lac 413 viram a Pista de Runas', [413, 413, 413, 413, 413, 413, 413], OUT.pistaDeRunas),
    accepted('OD-07', 'Pedra da Fúria', RUNES.furia, OUT.furia),
    accepted('OD-08a', 'Secreta da Água', RUNES.agua, OUT.agua),
    accepted('OD-08b', 'Secreta da Terra', RUNES.terra, OUT.terra),
    accepted('OD-08c', 'Secreta do Sol', RUNES.sol, OUT.sol),
    accepted('OD-08d', 'Secreta do Vento', RUNES.vento, OUT.vento),
    accepted('OD-09', 'Cristais 421–427 em ordem viram a Semente de Cristal', RUNES.cristais, OUT.semente),
    asSetComposition('OD-10', 'Cristais fora de ordem caem na composição de sets', [422, 421, 423, 424, 425, 426, 427]),
    asSetComposition('OD-12', 'Receita com o 747 num slot cai na composição de sets', [421, 422, 423, 424, 425, 426, INVALID_ITEM]),
    ...ALQ.map((a, i) => alquimia(`ALQ-01${'abcdefghij'[i]}`, `Alquimia: ${a.name}`, a.recipe, i)),
    alqControl('ALQ-01k', 'Alquimia: receita inexistente', [413, 2441, 2441], 3),
    alqControl('ALQ-01l', 'Alquimia: receita válida com classe que não é Hunter', [413, 2441, 2442], 0),
    ailyn('AY-01', 'Ailyn: 49.999.999 de gold', 49_999_999, /precisa de 50000000 Gold/),
    // Tiny (_MSG_CombineItemTiny.cpp, 0x03C0): gold abaixo de 100M → "Há algo de errado na combinação." e CombineComplete 0.
    ailyn('TN-02', 'Tiny: 99.999.999 de gold', 99_999_999, /algo de errado na combina/, Op.CombineItemTiny),
    // Agatha (_MSG_CombineItemAgatha.cpp, 0x03BA): receita inválida → "Há algo de errado na combinação." e CombineComplete 0.
    ailyn('AGT-02', 'Agatha: receita inválida (Item[0] não é Arch)', 50_000_000, /algo de errado na combina/, Op.CombineItemAgatha),
    // Shany (_MSG_CombineItemShany.cpp, 0x02C4): Mortal é recusado → "Há algo de errado na combinação." e CombineComplete 0.
    ailyn('ALQ-02', 'Shany: personagem Mortal é recusado', 0, /algo de errado na combina/, Op.CombineItemShany),
    // Compositor (CombineItem comum): item 747 no grid → inválida (GetMatchCombine*: Item[i].sIndex == 747 → 0).
    ailyn('CP-03', 'Compositor: grid com o item 747', 0, /algo de errado na combina/, Op.CombineItem, [2441, 747, 413, 412, 2442, 2443, 2444]),
    odinRefino('OD-03', 'Refino +11→+12 com as 4 Secretas distintas', [5334, 5335, 5336, 5337], true),
    odinRefino('OD-04', 'Refino com só 3 Secretas distintas (5334 repetida)', [5334, 5335, 5336, 5334], false),
    odinRefino('OD-05', 'Refino de item já +15 é recusado', [5334, 5335, 5336, 5337], false, 15, 'item já +15 (Sanc ≥ REF_15) → CombineComplete 0, nada consumido (_MSG_CombineItemOdin.cpp:74-78)'),
    ailyn('AY-03', 'Ailyn: receita inválida com 50M', 50_000_000, /algo de errado na combina/),
  ],
};

export default quest;
