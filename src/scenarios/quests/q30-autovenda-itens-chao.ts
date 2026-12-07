// Quest 30 — Autovenda e itens no chão (docs/quests/30-autovenda-itens-chao.md; caso de teste #33).
//
// Autovenda: o vendedor tem o item no baú (account_cargo semeado pelo banco) e manda MSG_SendAutoTrade (0x0397)
// com o item, o slot do baú e o preço. A loja aberta volta para o dono como a lista 0x0397 S→C (com o Tax da
// vila). O comprador (segunda conta nova) pede a lista (0x039A) e compra com MSG_ReqBuy (0x0398); confere-se o
// SendItem e o gold do comprador, o UpdateCargoCoin (0x0339) do vendedor e o banco depois do logout dos dois.
//
// Itens no chão: o dono decidiu que o jogo não terá itens largados no chão (comentário na #33), como o legado de
// referência com DropItem 0 (Server.cpp:686, gameconfig). Por isso o esperado do DropItem é "nada acontece"
// (CH-01, CH-05) e os casos que dependem de item no chão (CH-02..CH-04) ficam bloqueados.
//
// As recusas do legado são SendClientMessage (MessagePanel com o texto do Language.txt); o Go manda
// MessageBoxOk com o código do notice.go. O caso exige o texto do legado e registra o código do Go.
import type { GameClient, Received } from '../../client/GameClient.ts';
import { walkTo } from '../../bot/movement.ts';
import { sleep } from '../../bot/util.ts';
import type { Db, SeedItem } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import {
  CITY_TAX, EF_NOTRADE, GO_NOTICE, ITEM, PRICE_MAX, saleSplit, SPOT, TEXT, village,
} from '../../world/quests/30-autovenda-itens-chao.ts';
import { secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestSpec } from './runner.ts';

const T = P.OP_AUTOTRADE;
const WAIT_MS = 3000;
const SAVE_GRACE_MS = 6000;
const BUYER_COIN = 1_000_000;
const PLAIN: P.Item = { index: ITEM.elmo, eff: [[0, 0], [0, 0], [0, 0]] };
const NOTRADE: P.Item = { index: ITEM.elmo, eff: [[EF_NOTRADE, 1], [0, 0], [0, 0]] };

const asSeed = (it: P.Item): SeedItem => ({ index: it.index, eff: it.eff.filter(([e]) => e !== 0) });

// ---------------------------------------------------------------- leitura dos frames

interface Seen {
  t: string;
  /** Textos (MessagePanel/MessageChat). */
  texts: string[];
  /** Códigos do MessageBoxOk (Go). */
  notices: number[];
  types: string[];
}

function seen(c: GameClient, since: number, t: string): Seen {
  const fr = c.framesSince(since);
  return {
    t,
    texts: fr.filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body)),
    notices: fr.filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body)),
    types: [...new Set(fr.map((f) => `0x${f.header.type.toString(16)}`))],
  };
}

const fmtSeen = (s: Seen) => `textos ${JSON.stringify(s.texts)}${s.notices.length ? `, MessageBoxOk [${s.notices.join(' ')}]` : ', sem MessageBoxOk'}`;

/** O texto do legado chegou? (a nota diz se o Go mandou só o código). */
const hasText = (s: Seen, text: string) => s.texts.some((x) => x.trim() === text);

// ---------------------------------------------------------------- abrir a loja

interface Open {
  t: string;
  /** Lista 0x0397 S→C que o dono recebe quando a loja abre. */
  list?: P.AutoTradeShop;
  /** CreateMobTrade (pose de loja) recebido. */
  pose: boolean;
  seen: Seen;
  pos: { x: number; y: number };
}

async function openShop(c: GameClient, slots: (P.AutoTradeSlot | undefined)[], title = 'bot'): Promise<Open> {
  const t = new Date().toISOString();
  const since = c.mark;
  c.send(T.SendAutoTrade, P.sendAutoTrade({ title, slots }));
  const f = await c.waitFor((x) => x.header.type === T.SendAutoTrade, { timeoutMs: WAIT_MS, since, what: 'lista da loja' }).catch(() => undefined);
  await sleep(f ? 500 : 0);
  return {
    t,
    list: f ? P.parseAutoTrade(f.body) : undefined,
    pose: c.framesSince(since).some((x) => x.header.type === Op.CreateMobTrade),
    seen: seen(c, since, t),
    pos: { x: c.self!.x, y: c.self!.y },
  };
}

const offer = (item: P.Item, price: number, cargoPos = 0): P.AutoTradeSlot => ({ item, cargoPos, price });

const fmtOpen = (o: Open) => `${o.t}: SendAutoTrade em (${o.pos.x},${o.pos.y}) vila ${village(o.pos.x, o.pos.y)} → `
  + `${o.list ? `loja aberta (Tax ${o.list.tax}, slot 0 ${JSON.stringify(o.list.slots[0])})` : 'sem lista da loja'}${o.pose ? ', com pose de loja' : ''}; ${fmtSeen(o.seen)}`;

/** Controle de abertura recusada: sem loja e com o texto do legado (ou nenhum texto, se `text` vazio). */
function refusedOpen(o: Open, text: string | undefined, goCode: number | undefined, legacy: string): CaseResult {
  const silent = !o.seen.texts.length && !o.seen.notices.length;
  const pass = !o.list && !o.pose && (text ? hasText(o.seen, text) : silent);
  return {
    pass,
    evidence: { ...o },
    note: `esperado (legado, ${legacy}): sem loja${text ? ` e "${text}"` : ', sem mensagem'}. Visto: ${fmtOpen(o)}`
      + `${text && !hasText(o.seen, text) && goCode !== undefined && o.seen.notices.includes(goCode) ? ` (o Go mandou só o MessageBoxOk ${goCode}, sem o texto)` : ''}`,
  };
}

/** Anda até o ponto e confere que chegou (falha do bot, não do jogo, se não chegar). */
async function goTo(c: GameClient, p: { x: number; y: number }): Promise<void> {
  await walkTo(c, p.x, p.y);
  await sleep(1500);
  const me = c.self!;
  if (me.x !== p.x || me.y !== p.y) throw new Error(`bot não chegou em (${p.x},${p.y}): está em (${me.x},${me.y})`);
}

// ---------------------------------------------------------------- compra

interface Pair {
  seller: GameClient;
  buyer: GameClient;
  buyerName: string;
}

/** Vendedor no mundo (ctx.c) com o baú semeado; comprador numa conta nova, ao lado do vendedor. */
async function withBuyer<R>(ctx: CaseCtx, buyerSeed: (db: Db, name: string) => Promise<void>, fn: (p: Pair) => Promise<R>): Promise<R> {
  const b = await secondChar(ctx, buyerSeed);
  try {
    const s = ctx.c.self!;
    await walkTo(b.c, s.x + 1, s.y);
    await sleep(1500);
    return await fn({ seller: ctx.c, buyer: b.c, buyerName: b.name });
  } finally {
    b.c.close();
  }
}

interface Buy {
  t: string;
  /** Lista que o comprador recebeu do 0x039A. */
  list?: P.AutoTradeShop;
  sent: { pos: number; price: number; tax: number; item: number }[];
  /** SendItem no Carry do comprador. */
  gotItem?: { slot: number; index: number };
  buyerCoin: { before: number; after: number };
  /** UpdateCargoCoin do vendedor. */
  cargoCoin?: number;
  itemSold: boolean;
  buyerSeen: Seen;
  sellerSeen: Seen;
}

async function buy(p: Pair, tamper: (l: P.AutoTradeSlot, tax: number) => { price: number; tax: number }[] = (l, tax) => [{ price: l.price, tax }]): Promise<Buy> {
  const t = new Date().toISOString();
  const sellerId = p.seller.self!.clientId;
  const before = p.buyer.self!.coin;
  const sinceL = p.buyer.mark;
  p.buyer.send(T.ReqTradeList, P.standardParm(sellerId));
  const lf = await p.buyer.waitFor((x) => x.header.type === T.SendAutoTrade, { timeoutMs: WAIT_MS, since: sinceL, what: 'lista da loja do vendedor' }).catch(() => undefined);
  const list = lf ? P.parseAutoTrade(lf.body) : undefined;
  const slot = list?.slots[0];
  const sinceB = p.buyer.mark;
  const sinceS = p.seller.mark;
  const sent: Buy['sent'] = [];
  if (slot && list) {
    for (const x of tamper(slot, list.tax)) {
      p.buyer.send(T.ReqBuy, P.reqBuy({ pos: 0, sellerId, price: x.price, tax: x.tax, item: slot.item }));
      sent.push({ pos: 0, price: x.price, tax: x.tax, item: slot.item.index });
      await sleep(800);
    }
  }
  await sleep(WAIT_MS);
  const bf = p.buyer.framesSince(sinceB);
  const si = bf.filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body)).find((x) => x.place === P.PLACE_CARRY && x.item.index);
  const sf = p.seller.framesSince(sinceS);
  const cc = sf.filter((f) => f.header.type === T.UpdateCargoCoin).map((f) => P.parseCargoCoin(f.body));
  return {
    t,
    list,
    sent,
    gotItem: si ? { slot: si.slot, index: si.item.index } : undefined,
    buyerCoin: { before, after: p.buyer.self!.coin },
    cargoCoin: cc.length ? cc[cc.length - 1] : undefined,
    itemSold: [...bf, ...sf].some((f: Received) => f.header.type === T.ItemSold),
    buyerSeen: seen(p.buyer, sinceB, t),
    sellerSeen: seen(p.seller, sinceS, t),
  };
}

const fmtBuy = (b: Buy) => `${b.t}: lista ${b.list ? `Tax ${b.list.tax}, slot 0 ${JSON.stringify(b.list.slots[0])}` : 'não veio'}; ReqBuy ${JSON.stringify(b.sent)} → `
  + `${b.gotItem ? `comprador recebeu ${b.gotItem.index} no Carry[${b.gotItem.slot}]` : 'comprador sem item'}, gold ${b.buyerCoin.before} → ${b.buyerCoin.after}; `
  + `vendedor ${b.cargoCoin !== undefined ? `UpdateCargoCoin ${b.cargoCoin}` : 'sem UpdateCargoCoin'}${b.itemSold ? ', ItemSold' : ''}; `
  + `comprador ${fmtSeen(b.buyerSeen)}; vendedor ${fmtSeen(b.sellerSeen)}`;

/** Sem transferência: o comprador não recebeu nada, o gold dele não mudou e o vendedor não recebeu gold. */
const noTransfer = (b: Buy) => !b.gotItem && b.buyerCoin.after === b.buyerCoin.before && b.cargoCoin === undefined && !b.itemSold;

const sellerSeed = (it: P.Item = PLAIN, cargoCoin = 0) => async (db: Db, ch: string) => {
  await db.putCargoItem(ch, 0, asSeed(it));
  await db.setCargoCoin(ch, cargoCoin);
};

const buyerSeed = (fullCarry = false) => async (db: Db, name: string) => {
  await db.setCharacter(name, { coin: BUYER_COIN });
  if (fullCarry) for (let i = 0; i < P.BASE_CARRY_SLOTS; i++) await db.putItem(name, 'carry', i, { index: ITEM.elmoM });
};

/** Casos de compra recusada: loja aberta, compra, e o banco do vendedor intacto. */
async function refusedBuy(ctx: CaseCtx, o: { price: number; cargoCoin: number; fullCarry?: boolean; text?: string; goCode?: number; legacy: string; tamper?: Parameters<typeof buy>[1] }): Promise<CaseResult> {
  const op = await openShop(ctx.c, [offer(PLAIN, o.price)]);
  if (!op.list) throw new Error(`a loja não abriu (pré-condição do caso): ${fmtOpen(op)}`);
  const b = await withBuyer(ctx, buyerSeed(o.fullCarry), (p) => buy(p, o.tamper));
  if (!b.list) throw new Error(`o comprador não recebeu a lista da loja (falha do bot): ${fmtBuy(b)}`);
  await ctx.relog();
  const db = await ctx.query(async (d, ch) => ({ cargo: (await d.cargoItems(ch)).filter((x) => x.index).map((x) => `${x.slot}:${x.index}`), cargoCoin: await d.cargoCoin(ch) }));
  const kept = db.cargo.includes(`0:${ITEM.elmo}`) && db.cargoCoin === o.cargoCoin;
  const textOk = o.text ? hasText(b.buyerSeen, o.text) : true;
  return {
    pass: noTransfer(b) && kept && textOk,
    evidence: { open: op, buy: b, db },
    note: `esperado (legado, ${o.legacy}): sem transferência${o.text ? ` e "${o.text}" ao comprador` : ''}. Visto: ${fmtBuy(b)}; `
      + `banco do vendedor depois do relog: baú [${db.cargo.join(' ')}], gold do baú ${db.cargoCoin}`
      + `${o.text && !textOk && o.goCode !== undefined && b.buyerSeen.notices.includes(o.goCode) ? ` (o Go mandou só o MessageBoxOk ${o.goCode}, sem o texto)` : ''}`,
  };
}

// ---------------------------------------------------------------- chão

interface Drop {
  t: string;
  cnf: boolean;
  liveAfter: number;
  dbAfter: number;
  seen: Seen;
}

async function dropAndCheck(ctx: CaseCtx, slot: number): Promise<Drop> {
  const c = ctx.c;
  const t = new Date().toISOString();
  const since = c.mark;
  c.send(Op.DropItem, P.dropItem(slot, c.self!.x, c.self!.y));
  await sleep(WAIT_MS);
  const cnf = c.framesSince(since).some((f) => f.header.type === Op.CNFDropItem);
  const s = seen(c, since, t);
  const liveAfter = cnf ? 0 : c.self!.carry[slot]?.index ?? 0;
  await ctx.relog();
  const dbAfter = await ctx.query(async (d, ch) => (await d.items(ch, 'carry')).find((x) => x.slot === slot)?.index ?? 0);
  return { t, cnf, liveAfter, dbAfter, seen: s };
}

const fmtDrop = (d: Drop, slot: number) => `${d.t}: DropItem do Carry[${slot}] → ${d.cnf ? 'CNFDropItem (o item foi para o chão)' : 'sem CNFDropItem'}; `
  + `${fmtSeen(d.seen)}; banco depois do relog Carry[${slot}] = ${d.dbAfter || 'vazio'}`;

const NO_GROUND = 'descartado: o jogo não terá itens largados no chão (decisão do dono no comentário da #33; o legado de referência roda com DropItem 0, '
  + 'Server.cpp:686/1460). Sem item no chão não há GetItem a testar; o CH-01 cobre a regra.';

// ---------------------------------------------------------------- casos

const quest: QuestSpec = {
  id: '30',
  name: 'Autovenda e itens no chão',
  cases: [
    {
      id: 'AT-01',
      title: 'Loja aberta em Armia com o Tax da vila',
      type: 'feliz',
      seed: sellerSeed(),
      run: async (ctx) => {
        const o = await openShop(ctx.c, [offer(PLAIN, 1000)]);
        const s0 = o.list?.slots[0];
        const pass = !!o.list && o.list.tax === CITY_TAX && !!s0 && s0.item.index === ITEM.elmo && s0.price === 1000 && s0.cargoPos === 0;
        return {
          pass,
          evidence: { ...o },
          note: `esperado (legado, _MSG_SendAutoTrade.cpp:99-120): loja com Tax = CityTax ${CITY_TAX}. Visto: ${fmtOpen(o)}. `
            + `Obs.: o legado com NewbieEventServer 0 recusaria com "${TEXT.newbieEventServer}" (:46-50); o port abre sempre (divergência documentada no w2pp-OpenWYD#469).`,
        };
      },
    },
    {
      id: 'AT-02',
      title: 'Vendedor fora da cidade',
      type: 'controle',
      seed: sellerSeed(),
      run: async (ctx) => {
        await goTo(ctx.c, SPOT.outside);
        return refusedOpen(await openShop(ctx.c, [offer(PLAIN, 1000)]), TEXT.onlyVillage, GO_NOTICE.onlyVillage, '_MSG_SendAutoTrade.cpp:64-69');
      },
    },
    {
      id: 'AT-03',
      title: 'Item EF_NOTRADE não vai à loja',
      type: 'controle',
      seed: sellerSeed(NOTRADE),
      run: async (ctx) => refusedOpen(await openShop(ctx.c, [offer(NOTRADE, 1000)]), TEXT.cantMoveItem, undefined, '_MSG_SendAutoTrade.cpp:85-89'),
    },
    {
      id: 'AT-04',
      title: 'Preço acima do teto (2.000.000.000)',
      type: 'borda',
      seed: sellerSeed(),
      run: async (ctx) => refusedOpen(await openShop(ctx.c, [offer(PLAIN, PRICE_MAX + 1)]), undefined, undefined, '_MSG_SendAutoTrade.cpp:76-77'),
    },
    {
      id: 'AT-05',
      title: 'Item declarado diferente do baú',
      type: 'borda',
      seed: sellerSeed(),
      run: async (ctx) => refusedOpen(await openShop(ctx.c, [offer({ index: ITEM.elmoM, eff: PLAIN.eff }, 1000)]), undefined, undefined, '_MSG_SendAutoTrade.cpp:91-95'),
    },
    {
      id: 'AT-06',
      title: 'Compra: item ao comprador, gold ao baú menos o imposto',
      type: 'feliz',
      seed: sellerSeed(),
      run: async (ctx) => {
        const price = 200_000;
        const split = saleSplit(price);
        const op = await openShop(ctx.c, [offer(PLAIN, price)]);
        if (!op.list) throw new Error(`a loja não abriu (pré-condição do caso): ${fmtOpen(op)}`);
        let buyerName = '';
        const b = await withBuyer(ctx, buyerSeed(), async (p) => { buyerName = p.buyerName; return buy(p); });
        await ctx.relog();
        await sleep(SAVE_GRACE_MS);
        const db = await ctx.query(async (d, ch) => ({
          sellerCargo: (await d.cargoItems(ch)).filter((x) => x.index).map((x) => `${x.slot}:${x.index}`),
          sellerCargoCoin: await d.cargoCoin(ch),
          buyerCoin: (await d.character(buyerName)).coin,
          buyerCarry: (await d.items(buyerName, 'carry')).filter((x) => x.index).map((x) => `${x.slot}:${x.index}`),
        }));
        const live = b.gotItem?.index === ITEM.elmo && b.buyerCoin.after === BUYER_COIN - price && b.cargoCoin === split.net;
        const saved = !db.sellerCargo.includes(`0:${ITEM.elmo}`) && db.sellerCargoCoin === split.net && db.buyerCoin === BUYER_COIN - price && db.buyerCarry.some((x) => x.endsWith(`:${ITEM.elmo}`));
        return {
          pass: live && saved,
          evidence: { open: op, buy: b, db },
          note: `esperado (legado, _MSG_ReqBuy.cpp:129-163): comprador com ${ITEM.elmo} e gold ${BUYER_COIN} − ${price}; baú do vendedor + ${split.net} (imposto ${split.tax}). `
            + `Visto: ${fmtBuy(b)}; banco depois do logout: baú do vendedor [${db.sellerCargo.join(' ')}] gold ${db.sellerCargoCoin}, comprador gold ${db.buyerCoin} Carry [${db.buyerCarry.join(' ')}]`
            + `${hasText(b.sellerSeen, TEXT.itemSold) ? '' : `. Obs.: o vendedor não recebeu o texto "${TEXT.itemSold}" (_MSG_ReqBuy.cpp:193)${b.sellerSeen.notices.includes(GO_NOTICE.itemSold) ? `, só o MessageBoxOk ${GO_NOTICE.itemSold}` : ''}`}`,
        };
      },
    },
    {
      id: 'AT-07',
      title: 'Compra com Price ou Tax adulterados',
      type: 'controle',
      seed: sellerSeed(),
      run: (ctx) => refusedBuy(ctx, {
        price: 200_000, cargoCoin: 0, legacy: '_MSG_ReqBuy.cpp:72-76',
        tamper: (l, tax) => [{ price: l.price - 1, tax }, { price: l.price, tax: tax === 0 ? 1 : 0 }],
      }),
    },
    {
      id: 'AT-08',
      title: 'Baú do vendedor passaria de 2 bilhões',
      type: 'borda',
      seed: sellerSeed(PLAIN, 1_999_999_500),
      run: (ctx) => refusedBuy(ctx, { price: 1000, cargoCoin: 1_999_999_500, text: TEXT.cantGetMore2G, goCode: GO_NOTICE.cantGetMore2G, legacy: '_MSG_ReqBuy.cpp:97-103' }),
    },
    {
      id: 'AT-09',
      title: 'Inventário do comprador cheio',
      type: 'borda',
      seed: sellerSeed(),
      run: (ctx) => refusedBuy(ctx, { price: 1000, cargoCoin: 0, fullCarry: true, text: TEXT.noSpaceToTrade, goCode: GO_NOTICE.noSpaceToTrade, legacy: '_MSG_ReqBuy.cpp:105-119' }),
    },
    {
      id: 'AT-10',
      title: 'Em autovenda não larga nem vende do baú',
      type: 'controle',
      seed: async (db, ch) => {
        await sellerSeed()(db, ch);
        await db.putItem(ch, 'carry', 0, { index: ITEM.elmoM });
      },
      run: async (ctx) => {
        const c = ctx.c;
        const op = await openShop(c, [offer(PLAIN, 1000)]);
        if (!op.list) throw new Error(`a loja não abriu (pré-condição do caso): ${fmtOpen(op)}`);
        const t1 = new Date().toISOString();
        let since = c.mark;
        c.send(Op.DropItem, P.dropItem(0, c.self!.x, c.self!.y));
        await sleep(WAIT_MS);
        const drop = { cnf: c.framesSince(since).some((f) => f.header.type === Op.CNFDropItem), seen: seen(c, since, t1) };
        const t2 = new Date().toISOString();
        since = c.mark;
        c.send(Op.Sell, P.sellFrom(0, 2, 0));
        await sleep(WAIT_MS);
        const sellSeen = seen(c, since, t2);
        await ctx.relog();
        const db = await ctx.query(async (d, ch) => ({
          carry0: (await d.items(ch, 'carry')).find((x) => x.slot === 0)?.index ?? 0,
          cargo0: (await d.cargoItems(ch)).find((x) => x.slot === 0)?.index ?? 0,
        }));
        const kept = !drop.cnf && db.carry0 === ITEM.elmoM && db.cargo0 === ITEM.elmo;
        const text = hasText(drop.seen, TEXT.cantWhenAutoTrade) || hasText(sellSeen, TEXT.cantWhenAutoTrade);
        return {
          pass: kept && text,
          evidence: { open: op, drop, sell: sellSeen, db },
          note: `esperado (legado, _MSG_DropItem.cpp:39-43 e _MSG_Sell.cpp:38-42): "${TEXT.cantWhenAutoTrade}" e nada sai do lugar. Visto: loja aberta às ${op.t}; `
            + `${t1}: DropItem do Carry[0] → ${drop.cnf ? 'CNFDropItem' : 'sem CNFDropItem'}, ${fmtSeen(drop.seen)}; ${t2}: Sell do baú[0] → ${fmtSeen(sellSeen)}; `
            + `banco depois do relog Carry[0] = ${db.carry0 || 'vazio'}, baú[0] = ${db.cargo0 || 'vazio'}`,
        };
      },
    },
    {
      id: 'AT-11',
      title: 'Retângulo sem loja dentro de Armia',
      type: 'borda',
      seed: sellerSeed(),
      run: async (ctx) => {
        await goTo(ctx.c, SPOT.forbidden);
        return refusedOpen(await openShop(ctx.c, [offer(PLAIN, 1000)]), TEXT.onlyVillage, GO_NOTICE.onlyVillage, '_MSG_SendAutoTrade.cpp:57-62');
      },
    },
    {
      id: 'CH-01',
      title: 'DropItem não faz nada (isDropItem 0)',
      type: 'controle',
      seed: async (db, ch) => db.putItem(ch, 'carry', 0, { index: ITEM.elmo }),
      run: async (ctx) => {
        const d = await dropAndCheck(ctx, 0);
        return {
          pass: !d.cnf && d.dbAfter === ITEM.elmo,
          evidence: { ...d },
          note: `esperado (legado de referência, DropItem 0: _MSG_DropItem.cpp:52-53; decisão do dono na #33): nada acontece, o item fica no inventário. Visto: ${fmtDrop(d, 0)}`,
        };
      },
    },
    { id: 'CH-02', title: 'Outro jogador pega o item largado a ≤ 3 células', type: 'feliz', blocked: NO_GROUND },
    { id: 'CH-03', title: 'GetItem a 4 células é recusado', type: 'borda', blocked: NO_GROUND },
    { id: 'CH-04', title: 'Gold no chão com o bot perto de 2 bilhões', type: 'borda', blocked: NO_GROUND },
    {
      id: 'CH-05',
      title: 'Medalha da Guilda não sai do inventário',
      type: 'controle',
      seed: async (db, ch) => db.putItem(ch, 'carry', 0, { index: ITEM.medalha }),
      run: async (ctx) => {
        const d = await dropAndCheck(ctx, 0);
        return {
          pass: !d.cnf && d.dbAfter === ITEM.medalha,
          evidence: { ...d },
          note: `esperado (legado): a medalha fica no inventário; com DropItem 0 o legado sai em silêncio antes da checagem da medalha (_MSG_DropItem.cpp:52-53), `
            + `com DropItem 1 mandaria "${TEXT.medalCantDrop}" (:142-145). Visto: ${fmtDrop(d, 0)}`,
        };
      },
    },
  ],
};

export default quest;
