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
import { CLASS_MASTER } from '../../db/seed.ts';
import { carryOf } from './helpers.ts';
import { combineLindy, lac, lac10, refused, seedChar } from './q10-arch-destravas.ts';
import type { CaseCtx, CaseResult, QuestCase, QuestSpec } from './runner.ts';

const BASE = 20;

interface Answer { combine?: number; texts: string[] }

async function combineWith(ctx: CaseCtx, op: number, n: number, base = BASE) {
  const c: GameClient = ctx.c;
  const BASE = base;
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

type GridItem = number | { index: number; sanc?: number; amount?: number; eff?: [number, number][] };
const toSeed = (it: GridItem) => {
  if (typeof it === 'number') return { index: it };
  return { index: it.index, eff: [...(it.sanc != null ? [[43, it.sanc]] : []), ...(it.amount != null ? [[61, it.amount]] : []), ...(it.eff ?? [])] as [number, number][] };
};
const seedGrid = (items: readonly GridItem[], special2 = 0, base = BASE) => async (db: Parameters<NonNullable<QuestCase['seed']>>[0], ch: string) => {
  await db.setCharacter(ch, { level: 99, hp: 3000, max_hp: 3000 });
  if (special2) await db.setSpecial(ch, [0, 0, special2, 0]);
  for (const [i, it] of items.entries()) await db.putItem(ch, 'carry', base + i, toSeed(it));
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
 * (_MSG_CombineItemOdin.cpp:132-202): a janela é consumida e, no sucesso (g_pOdinRate[0] = 100 + rand()%5 contra um
 * sorteio 0..100: sucesso certo), o Item[1] volta em InvenPos[1] com sIndex = g_pItemList[Item[0]].Extra. Quando o
 * Extra do Item[0] é 0 (cristais, Lac, o 747), o sIndex vira 0: o slot fica vazio e nada volta. Não é recusa.
 */
const asSetComposition = (id: string, title: string, items: readonly GridItem[], type: QuestCase['type'] = 'controle'): QuestCase => ({
  id, title, type,
  seed: seedGrid(items),
  run: async (ctx): Promise<CaseResult> => {
    const r = await combineWith(ctx, Op.CombineItemOdin, items.length);
    const pass = r.a.combine === 1 && r.after.length === 0;
    return { pass, evidence: r, note: `CombineComplete ${r.a.combine ?? 'nenhum'}; janela ${r.before.join(' ')} → ${r.after.join(' ') || 'vazia'}; textos ${JSON.stringify(r.a.texts)} (legado: composição de sets com Extra(Item[0]) = 0 → CombineComplete 1 e InvenPos[1] com sIndex 0, ou seja, a janela inteira some)` };
  },
});


/** Resposta e estado depois de uma combinação qualquer (slots `slots` do inventário, gold). */
interface Try { n: number; combine?: number; texts: string[]; before: string[]; after: string[]; coin: [number, number]; ok: boolean; why: string }

/** Recusa: CombineComplete 0, a fala `say`, nada consumido e o gold igual. */
const refusal = (id: string, title: string, op: number, grid: readonly GridItem[], say: RegExp, coin = 0, why = ''): QuestCase => ({
  id, title, type: 'controle',
  seed: async (db, ch) => { await seedGrid(grid)(db, ch); await db.setCharacter(ch, { coin }); },
  run: async (ctx): Promise<CaseResult> => {
    const coinBefore = ctx.c.self!.coin;
    const r = await combineWith(ctx, op, grid.length);
    const coinAfter = ctx.c.self!.coin;
    const pass = r.a.combine === 0 && r.a.texts.some((t) => say.test(t)) && r.after.join() === r.before.join() && coinAfter === coinBefore;
    return { pass, evidence: { ...r, coinBefore, coinAfter }, note: `CombineComplete ${r.a.combine ?? 'nenhum'}; textos ${JSON.stringify(r.a.texts)}; gold ${coinBefore}→${coinAfter}; janela ${r.before.join(' ')} → ${r.after.join(' ')}${why ? ` (legado: ${why})` : ''}` };
  },
});

/**
 * Receita com chance real: o personagem leva `sets` cópias da receita (uma a cada `stride` slots a partir do 0) e
 * combina uma por vez até ver o resultado `want` (1 sucesso, 2 falha). Cada tentativa é conferida por `judge`
 * (o estado que o legado deixa naquele resultado); passa se todas as tentativas batem e o `want` apareceu.
 */
const tries = (id: string, title: string, type: QuestCase['type'], op: number, recipe: readonly GridItem[], o: { sets: number; coin?: number; want: 1 | 2; judge: (t: Try, base: number) => string | undefined }): QuestCase => ({
  id, title, type, timeoutMs: 15 * 60_000,
  seed: async (db, ch) => {
    await db.setCharacter(ch, { level: 99, hp: 3000, max_hp: 3000, coin: o.coin ?? 0 });
    for (let k = 0; k < o.sets; k++) for (const [i, it] of recipe.entries()) await db.putItem(ch, 'carry', k * recipe.length + i, toSeed(it));
  },
  run: async (ctx): Promise<CaseResult> => {
    const out: Try[] = [];
    for (let k = 0; k < o.sets; k++) {
      const base = k * recipe.length;
      const c0 = ctx.c.self!.coin;
      const r = await combineWith(ctx, op, recipe.length, base);
      const t: Try = { n: k + 1, combine: r.a.combine, texts: r.a.texts, before: r.before, after: r.after, coin: [c0, ctx.c.self!.coin], ok: false, why: '' };
      const bad = o.judge(t, base);
      t.ok = !bad;
      t.why = bad ?? 'ok';
      out.push(t);
      if (r.a.combine === o.want || bad) break;
    }
    const seen = out.some((t) => t.combine === o.want);
    const pass = seen && out.every((t) => t.ok);
    return { pass, evidence: { tries: out },
      note: out.map((t) => `#${t.n} CC ${t.combine ?? '—'} ${JSON.stringify(t.texts)} gold ${t.coin[0]}→${t.coin[1]} [${t.before.join(' ')}] → [${t.after.join(' ') || 'vazia'}] ${t.ok ? '' : `✗ ${t.why}`}`).join(' | ') + (seen ? '' : ` | resultado ${o.want} não apareceu em ${out.length} tentativas`) };
  },
});

const at = (t: Try, slot: number) => t.after.find((x) => x.startsWith(`${slot}:`));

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

// Receitas com itens do ItemList.csv (colunas: nUnique 4, nPos 6, Extra 7, Grade 8).
const AGATHA_ARCH = 1221; // Armadura_Flamejante: EF_MOBTYPE 1 (Arch), nPos 4
const AGATHA_MORTAL = 1209; // Armadura_Embutida(N): ITEMLEVEL 4, Grade 1, nPos 4
const AGATHA: GridItem[] = [{ index: AGATHA_ARCH, sanc: 9 }, { index: AGATHA_MORTAL, sanc: 9, eff: [[2, 5]] }, 3140, 3140, 3140, 3140];
const AILYN_ITEM = 2511; // Arco_Curto(Anct): Grade 5, nPos 64
const AILYN: GridItem[] = [{ index: AILYN_ITEM, sanc: 9 }, { index: AILYN_ITEM, sanc: 9, eff: [[2, 5]] }, 1774, 2441, 2441, 2441, 2441];
const COMPOSITOR: GridItem[] = [807, 2441, { index: 1161, sanc: 9 }];
const CAPA_CEL: GridItem[] = [4127, 4127, 5135, 413, 413, 413, 413];

function judgeAilyn(t: Try, b: number): string | undefined {
  const gems = [2, 3, 4, 5, 6].every((i) => !at(t, b + i));
  const paid = t.coin[0] - t.coin[1] === 50_000_000;
  if (t.combine === 1) return at(t, b) === `${b}:${AILYN_ITEM}` && !at(t, b + 1) && gems && paid ? undefined : 'sucesso sem o item em InvenPos[0], com o Item[1], sem consumir as jóias ou sem cobrar 50M';
  if (t.combine === 2) return at(t, b) === `${b}:${AILYN_ITEM}` && at(t, b + 1) === `${b + 1}:${AILYN_ITEM}` && gems && paid ? undefined : 'falha sem os dois +9 intactos, sem consumir as jóias ou sem cobrar 50M';
  return `CombineComplete ${t.combine ?? 'nenhum'}`;
}

const quest: QuestSpec = {
  id: '29',
  name: 'Composições (Odin, Alquimia, Ailyn, Agatha, Tiny, Shany, Compositor, Lindy)',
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
    // ---- Agatha (_MSG_CombineItemAgatha.cpp, GetMatchCombineAgatha GetFunc.cpp:458): Arch +9 + mortal +9 de ITEMLEVEL ≥ 4 na mesma nPos
    // + 4× Pedra da Luz 3140. Taxa g_pAgathaBase (15, CompRate.txt) + Grade·5 + (ITEMLEVEL 5 ? 30 : 1). Consome tudo menos o Item[1];
    // sucesso: InvenPos[0] = Item[0] com os efeitos do Item[1] e sanc 7, Item[1] apagado; falha: só o Item[1] fica.
    tries('AGT-01', 'Agatha: Arch +9 + mortal +9 (ITEMLEVEL 4) + 4 Pedras da Luz', 'feliz', Op.CombineItemAgatha, AGATHA, {
      sets: 4, want: 1,
      judge: (t, b) => {
        const stones = [2, 3, 4, 5].every((i) => !at(t, b + i));
        if (t.combine === 1) return at(t, b) === `${b}:${AGATHA_ARCH}` && !at(t, b + 1) && stones && t.texts.some((x) => /combina..o foi conclu/i.test(x)) ? undefined : 'sucesso sem o Arch em InvenPos[0], com o Item[1] ou sem a fala';
        if (t.combine === 2) return !at(t, b) && at(t, b + 1) === `${b + 1}:${AGATHA_MORTAL}` && stones && t.texts.some((x) => /falhou/i.test(x)) ? undefined : 'falha sem consumir o Arch ou sem devolver o mortal';
        return `CombineComplete ${t.combine ?? 'nenhum'}`;
      },
    }),
    refusal('AGT-02b', 'Agatha: mortal de ITEMLEVEL 3', Op.CombineItemAgatha, [{ index: AGATHA_ARCH, sanc: 9 }, { index: 1164, sanc: 9 }, 3140, 3140, 3140, 3140], /algo de errado na combina/, 0, 'GetFunc.cpp:489: EF_ITEMLEVEL < 4 → 0'),

    // ---- Ailyn (_MSG_CombineItemAilyn.cpp, GetMatchCombineAilyn GetFunc.cpp:342): 2 itens iguais (aqui o Arco_Curto(Anct) 2511, grade 5)
    // + Pedra do Sábio 1774 + gemas do grade (2441 no 5). Taxa 1 + g_pAilynBase (10, CompRate.txt) por gema = 41. Cobra 50M e apaga os
    // slots 2..6 nos dois resultados; sucesso: InvenPos[0] com os efeitos do Item[1] e sanc +10 (230), Item[1] apagado; falha: os dois +9 ficam.
    tries('AY-02', 'Ailyn: 2× Arco_Curto(Anct) +9 + Pedra do Sábio + 4 Diamantes, 50M (até o sucesso)', 'feliz', Op.CombineItemAilyn, AILYN, { sets: 4, coin: 200_000_000, want: 1, judge: judgeAilyn }),
    tries('AY-05', 'Ailyn: a mesma receita até uma falha: gold e jóias perdidos, os dois +9 intactos', 'borda', Op.CombineItemAilyn, AILYN, { sets: 4, coin: 200_000_000, want: 2, judge: judgeAilyn }),
    refusal('AY-04', 'Ailyn: Esmeralda 2442 num item de grade 5 (pede 2441)', Op.CombineItemAilyn, [...AILYN.slice(0, 6), 2442], /algo de errado na combina/, 50_000_000, 'GetFunc.cpp:385-396: no grade 5 qualquer gema ≠ 2441 devolve 0 → "Há algo de errado na combinação.", nada consumido; a #32 esperava taxa extra por gema errada'),

    // ---- Compositor (_MSG_CombineItem.cpp, GetMatchCombine GetFunc.cpp:76): alvo de nUnique 41–49 com Extra (Maça_Gótica 807, ITEMLEVEL 3,
    // Extra 2475) + jóia 2441 + sacrifícios +7/+8/+9 com EF_POS e ITEMLEVEL ≥ o do alvo. Taxa 1 + g_pAnctChance (Compositor Item_+9 = 10).
    // A janela inteira some nos dois resultados; sucesso: InvenPos[0] = Extra + jóia (2475) com sanc 7.
    tries('CP-01', 'Compositor: Maça_Gótica + Diamante + 1 sacrifício +9 (chance 11%; até 8 tentativas)', 'feliz', Op.CombineItem, COMPOSITOR, {
      sets: 8, want: 1,
      judge: (t, b) => {
        if (t.combine === 1) return at(t, b) === `${b}:${2475}` && !at(t, b + 1) && !at(t, b + 2) ? undefined : 'sucesso sem o 2475 em InvenPos[0]';
        if (t.combine === 2) return t.after.length === 0 ? undefined : 'falha sem apagar a janela';
        return `CombineComplete ${t.combine ?? 'nenhum'}`;
      },
    }),
    refusal('CP-02', 'Compositor: sacrifício +6', Op.CombineItem, [807, 2441, { index: 1161, sanc: 6 }], /algo de errado na combina/, 0, 'GetFunc.cpp:122-145: sacrifício fora de +7/+8/+9 → 0, nada consumido'),
    refusal('CP-04', 'Compositor: sacrifício com ITEMLEVEL menor que o do alvo', Op.CombineItem, [807, 2441, { index: 1101, sanc: 9 }], /algo de errado na combina/, 0, 'GetFunc.cpp:116-120: ITEMLEVEL do alvo (3) > o do sacrifício (1) → 0'),

    // ---- Odin
    {
      // combine 1 (GetFunc.cpp:584-586): Item[0] = Extra do Item[1] com sanc ≥ 9, Item[1] REF_15, Pedra Lunar 542 e as 4 Secretas.
      // No ItemList.csv nenhum item tem Extra que aponte para um item cujo Extra também exista: o par usado é a Armadura_Mortal 1226
      // (+15, Extra 3802) e a Armadura_Mortal(Le) 3802 (+9, Extra 0). Legado (:204-250): janela consumida; sucesso (g_pOdinRate[1] 35)
      // → InvenPos[1] = Item[1] com sIndex = Extra(Item[0]) = 0 (some) e "Sucesso ao combinar."; falha → o Item[1] volta e "Falha ao combinar.".
      id: 'OD-01', title: 'Odin: composição celestial (mortal +15 + item do Extra +9 + Pedra Lunar + 4 Secretas)', type: 'feliz',
      seed: seedGrid([{ index: 3802, sanc: 9 }, { index: 1226, sanc: sancValue(15) }, 542, 5334, 5335, 5336, 5337]),
      run: async (ctx): Promise<CaseResult> => {
        const r = await combineWith(ctx, Op.CombineItemOdin, 7);
        const s1 = r.after.find((x) => x.startsWith(`${BASE + 1}:`));
        const ok = r.a.combine === 1 && r.after.length === 0 && r.a.texts.some((t) => /Sucesso ao combinar/i.test(t));
        const failed = r.a.combine === 2 && r.after.length === 1 && s1 === `${BASE + 1}:1226` && r.a.texts.some((t) => /Falha ao combinar/i.test(t));
        return { pass: ok || failed, evidence: r,
          note: `CombineComplete ${r.a.combine ?? 'nenhum'}; textos ${JSON.stringify(r.a.texts)}; janela ${r.before.join(' ')} → ${r.after.join(' ') || 'vazia'} (legado: sucesso → janela vazia, pois Extra(3802) = 0, e "Sucesso ao combinar. r/c"; falha → só o 1226 volta em InvenPos[1] e "Falha ao combinar. r/c")` };
      },
    },
    asSetComposition('OD-02', 'Odin: item +10 (não > REF_10) com 2 Lac e 4 Secretas cai na composição de sets', [{ index: 413, amount: 10 }, { index: 413, amount: 10 }, { index: 1101, sanc: sancValue(10) }, 5334, 5335, 5336, 5337], 'borda'),
    {
      // combine 11 (Capa celestial, GetFunc.cpp:614): 4127, 4127, 5135, 413×4; exige Celestial e capa < +9 (:86-90). Taxa 100: capa +N+1.
      id: 'OD-11', title: 'Odin: Capa celestial sobe a capa +3 para +4', type: 'feliz',
      seed: async (db, ch) => { await seedGrid(CAPA_CEL)(db, ch); await db.setCharacter(ch, { class_master: CLASS_MASTER.CELESTIAL }); await db.putItem(ch, 'equip', 15, { index: 4006, eff: [[43, 3]] }); },
      run: async (ctx): Promise<CaseResult> => {
        const r = await combineWith(ctx, Op.CombineItemOdin, 7);
        const cape = ctx.c.self!.equip[15];
        const sanc = cape?.eff.find(([e]) => e === 43)?.[1];
        const pass = r.a.combine === 1 && r.after.length === 0 && sanc === 4;
        return { pass, evidence: { ...r, cape }, note: `CombineComplete ${r.a.combine ?? 'nenhum'}; textos ${JSON.stringify(r.a.texts)}; capa ${cape?.index} sanc ${sanc ?? '—'}; janela ${r.before.join(' ')} → ${r.after.join(' ') || 'vazia'} (legado :653-695: capa +3 → +4, janela consumida)` };
      },
    },
    {
      id: 'OD-11b', title: 'Odin: Capa celestial com a capa já +9 é recusada', type: 'controle',
      seed: async (db, ch) => { await seedGrid(CAPA_CEL)(db, ch); await db.setCharacter(ch, { class_master: CLASS_MASTER.CELESTIAL }); await db.putItem(ch, 'equip', 15, { index: 4006, eff: [[43, 9]] }); },
      run: async (ctx): Promise<CaseResult> => {
        const r = await combineWith(ctx, Op.CombineItemOdin, 7);
        const sanc = ctx.c.self!.equip[15]?.eff.find(([e]) => e === 43)?.[1];
        const pass = r.a.combine === 0 && r.after.join() === r.before.join() && sanc === 9;
        return { pass, evidence: { ...r, sanc }, note: `CombineComplete ${r.a.combine ?? 'nenhum'}; capa sanc ${sanc ?? '—'}; janela ${r.before.join(' ')} → ${r.after.join(' ')} (legado :86-90: capa ≥ +9 → CombineComplete 0, nada consumido)` };
      },
    },
    {
      // Lindy com o 1º Lac em pilha de 9 (o legado exige EF_AMOUNT == 10, _MSG_CombineItemLindy.cpp:79): nenhum ramo casa e o legado sai calado.
      id: 'ALQ-04', title: 'Lindy: receita da 355 com o 1º Lac em pilha de 9', type: 'borda',
      seed: (db, ch) => seedChar(db, ch, { level: 354, clan: 8, carry: [{ index: 413, eff: [[61, 9]] }, lac10, { index: 4127 }, lac, lac, lac, lac] }),
      run: async (ctx) => refused(await combineLindy(ctx)),
    },
  ],
};

export default quest;
