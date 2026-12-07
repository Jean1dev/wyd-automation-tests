// Quest 22 — loja, venda e guarda-volumes (docs/quests/22-loja-venda-guarda-volumes.md).
//
// Cada caso é um personagem novo em Armia com o gold, o baú (account.cargo_coin, item account_cargo)
// e os itens semeados pelo banco. O bot fala o protocolo do cliente: MSG_Deposit/MSG_Withdraw
// (MSG_STANDARDPARM), MSG_TradingItem com o WarpID do Guarda_Carga, MSG_Buy/MSG_Sell na Aki
// (Merchant 1). O resultado esperado vem do legado (_MSG_Buy.cpp, _MSG_Sell.cpp, _MSG_Deposit.cpp,
// _MSG_Withdraw.cpp, _MSG_TradingItem.cpp); o imposto da cidade é lido de guild_zone.
import type { GameClient, Mob, Received } from '../../client/GameClient.ts';
import { createCharacter, enterWorld, login } from '../../bot/session.ts';
import { approachNpc } from '../../bot/npc.ts';
import { walkTo } from '../../bot/movement.ts';
import { sleep } from '../../bot/util.ts';
import type { Db } from '../../db/seed.ts';
import { Op, opName } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { newCharName } from '../common.ts';
import {
  EQUIP_ELMO, FAR_FROM_NPCS, ITEM, legacyBuyPrice, legacyCoinAfterSell, legacySellPrice, MAX_CARGO, MAX_COIN, NPC, OP, PLACE_CARGO,
  PRICE, TEXT, ZONE_ARMIA,
} from '../../world/quests/22-loja-venda-guarda-volumes.ts';
import { secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestCase, QuestSpec } from './runner.ts';

/** Espera depois de cada pedido: o tmServer responde no mesmo tick do loop. */
const REPLY_MS = 2500;
/** O save do logout da criação (seleção) grava o baú vazio por cima: semeia o baú depois dele. */
const CARGO_SEED_GRACE_MS = 6000;

const now = () => new Date().toISOString();

// ---------------------------------------------------------------- leitura dos frames

interface Seen {
  types: string[];
  texts: string[];
  notices: number[];
  cargoCoin: number[];
  sendItem: string[];
  signal412: boolean;
  quitTrade: boolean;
  echo: boolean;
}

function seen(frames: Received[], echoType?: number): Seen {
  return {
    types: [...new Set(frames.map((f) => opName(f.header.type)))],
    texts: frames.filter((f) => f.header.type === Op.MessagePanel).map((f) => P.parseText(f.body)),
    notices: frames.filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body)),
    cargoCoin: frames.filter((f) => f.header.type === OP.updateCargoCoin).map((f) => P.parseCargoCoin(f.body)),
    sendItem: frames.filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body)).map((s) => `${s.place}:${s.slot}=${s.item.index}`),
    signal412: frames.some((f) => f.header.type === OP.cargoDenied),
    quitTrade: frames.some((f) => f.header.type === Op.QuitTrade),
    echo: echoType !== undefined && frames.some((f) => f.header.type === echoType),
  };
}

/** Manda um pacote e devolve o que chegou em REPLY_MS. */
async function sendAndSee(c: GameClient, type: number, body: Buffer, echoType = type): Promise<Seen> {
  const since = c.mark;
  c.send(type, body);
  await sleep(REPLY_MS);
  return seen(c.framesSince(since), echoType);
}

const hasText = (s: Seen, t: string) => s.texts.includes(t);
const fmtSeen = (s: Seen) => `textos [${s.texts.join(' | ')}]; notices [${s.notices.join(',')}]; frames [${s.types.join(',')}]`;

// ---------------------------------------------------------------- banco

interface DbView {
  coin: number;
  cargoCoin: number;
  carry: string[];
  equip: string[];
  cargo: string[];
}

async function dbView(ctx: CaseCtx): Promise<DbView> {
  return ctx.query(async (db, ch) => {
    const row = await db.character(ch);
    const list = (xs: { slot: number; index: number }[]) => xs.filter((x) => x.index).map((x) => `${x.slot}=${x.index}`);
    return {
      coin: Number(row.coin),
      cargoCoin: await db.cargoCoin(ch),
      carry: list(await db.items(ch, 'carry')),
      equip: list(await db.items(ch, 'equip')),
      cargo: list(await db.cargoItems(ch)),
    };
  });
}

/** Semeia gold (e o baú, depois do save da criação). */
const seedGold = (coin: number, cargo?: number, extra?: (db: Db, ch: string) => Promise<void>) => async (db: Db, ch: string) => {
  await db.setCharacter(ch, { coin });
  if (cargo !== undefined) {
    await sleep(CARGO_SEED_GRACE_MS);
    await db.setCargoCoin(ch, cargo);
  }
  if (extra) await extra(db, ch);
};

const cityTax = (ctx: CaseCtx) => ctx.query((db) => db.guildZoneTax(ZONE_ARMIA));

// ---------------------------------------------------------------- baú: gold

/** Deposita/retira em qualquer lugar e confere a recusa esperada pelo texto do legado. */
async function cargoRefusal(ctx: CaseCtx, op: 'deposit' | 'withdraw', amount: number, text: string): Promise<CaseResult> {
  const c = ctx.c;
  const t = now();
  const coin0 = c.self!.coin;
  const type = op === 'deposit' ? OP.deposit : OP.withdraw;
  const s = await sendAndSee(c, type, P.standardParm(amount));
  const coin1 = c.self!.coin;
  await ctx.relog();
  const db = await dbView(ctx);
  const pass = hasText(s, text) && coin1 === coin0 && !s.echo && !s.cargoCoin.length;
  return {
    pass,
    evidence: { t, amount, coin0, coin1, seen: s, db },
    note: `${t}: ${op === 'deposit' ? 'Deposit' : 'Withdraw'} ${amount} com gold ${coin0}: gold ${coin1}, `
      + `${s.echo ? 'com eco' : 'sem eco'}, UpdateCargoCoin [${s.cargoCoin.join(',')}]; ${fmtSeen(s)}; esperado o texto "${text}"; `
      + `banco depois do relog: gold ${db.coin}, baú ${db.cargoCoin}`,
  };
}

// ---------------------------------------------------------------- baú: itens

/** Põe o item no Carry[0] (o slot que os casos de baú arrastam). */
const seedCarry0 = (index: number) => async (db: Db, ch: string) => db.putItem(ch, 'carry', 0, { index });

function moveToCargo(c: GameClient, carrySlot: number, cargoSlot: number, warpId: number): Promise<Seen> {
  return sendAndSee(c, Op.TradingItem, P.tradingItem({ place: P.PLACE_CARRY, slot: carrySlot }, { place: PLACE_CARGO, slot: cargoSlot }, warpId));
}

/** Arrasta Carry[0] para o baú com o WarpID dado, de onde o bot estiver, e confere que nada mudou (com o sinal 412). */
async function cargoDenied(ctx: CaseCtx, warp: Mob, where: string, cargoSlot = 0, expect412 = true): Promise<CaseResult> {
  const c = ctx.c;
  const t = now();
  const pos = { x: c.self!.x, y: c.self!.y };
  const s = await moveToCargo(c, 0, cargoSlot, warp.id);
  const live = c.self!.carry[0]?.index ?? 0;
  await ctx.relog();
  const db = await dbView(ctx);
  const kept = live === ITEM.lacto && db.carry.includes(`0=${ITEM.lacto}`) && !db.cargo.length;
  const pass = kept && !s.echo && (!expect412 || s.signal412);
  return {
    pass,
    evidence: { t, pos, warp: { id: warp.id, name: warp.name, merchant: warp.merchant, x: warp.x, y: warp.y }, cargoSlot, seen: s, live, db },
    note: `${t}: em (${pos.x},${pos.y}) ${where}, TradingItem Carry[0] → baú[${cargoSlot}] com WarpID ${warp.id} (${warp.name}, Merchant ${warp.merchant}): `
      + `${s.echo ? 'ecoado' : 'sem eco'}, sinal 412 ${s.signal412 ? 'recebido' : 'NÃO recebido'}, SendItem [${s.sendItem.join(' ')}]; `
      + `Carry[0] = ${live || 'vazio'}; banco depois do relog: carry [${db.carry.join(' ')}], baú [${db.cargo.join(' ')}]`
      + `${expect412 ? '; esperado: nada move e sinal 412' : '; esperado: nada move'}`,
  };
}

// ---------------------------------------------------------------- loja

async function openShop(c: GameClient, npc = NPC.aki): Promise<{ ent: Mob; items: (P.Item & { npcSlot: number })[]; tax: number }> {
  const ent = await approachNpc(c, npc);
  await sleep(500);
  const since = c.mark;
  c.send(Op.ReqShopList, P.reqShopList(ent.id));
  const list = P.parseShopList((await c.waitType(Op.ShopList, { timeoutMs: 5000, since })).body);
  return { ent, ...list };
}

async function buyAt(c: GameClient, index: number, myPos: number, npcId?: number, npcSlot?: number): Promise<{ seen: Seen; npcId: number; npcSlot: number; shopTax?: number }> {
  let shopTax: number | undefined;
  if (npcId === undefined || npcSlot === undefined) {
    const shop = await openShop(c);
    const offer = shop.items.find((it) => it.index === index);
    if (!offer) throw new Error(`a Aki não vende o item ${index} (loja: ${shop.items.map((it) => it.index).join(',')})`);
    npcId = shop.ent.id;
    npcSlot = offer.npcSlot;
    shopTax = shop.tax;
  }
  const s = await sendAndSee(c, Op.Buy, P.buy(npcId, npcSlot, myPos));
  return { seen: s, npcId, npcSlot, shopTax };
}

/** Compra o Pergaminho do Retorno na Aki e compara o gold pago com o preço do legado. */
async function buyPaid(ctx: CaseCtx, expected: number, what: string): Promise<CaseResult> {
  const c = ctx.c;
  const t = now();
  const coin0 = c.self!.coin;
  const slot = c.freeCarrySlot();
  const r = await buyAt(c, ITEM.pergaminhoRetorno, slot);
  const coin1 = c.self!.coin;
  const got = c.self!.carry[slot]?.index ?? 0;
  const paid = coin0 - coin1;
  const pass = got === ITEM.pergaminhoRetorno && paid === expected;
  return {
    pass,
    evidence: { t, coin0, coin1, paid, expected, slot, got, shopTax: r.shopTax, seen: r.seen },
    note: `${t}: ${what}; comprou o ${ITEM.pergaminhoRetorno} (Price ${PRICE[ITEM.pergaminhoRetorno]}) na Aki: pagou ${paid} (gold ${coin0} → ${coin1}), `
      + `esperado ${expected}; Carry[${slot}] = ${got || 'vazio'}; Tax da lista ${r.shopTax}`,
  };
}

/** Vende o item do lugar/slot na Aki e compara com o legado. */
async function sell(ctx: CaseCtx, place: number, slot: number): Promise<{ t: string; coin0: number; coin1: number; seen: Seen; db: DbView; ent: Mob; liveAfter: number }> {
  const c = ctx.c;
  const ent = await approachNpc(c, NPC.aki);
  await sleep(500);
  const t = now();
  const coin0 = c.self!.coin;
  const s = await sendAndSee(c, Op.Sell, P.sellFrom(ent.id, place, slot));
  const coin1 = c.self!.coin;
  const liveAfter = (place === P.PLACE_EQUIP ? c.self!.equip[slot] : c.self!.carry[slot])?.index ?? 0;
  await ctx.relog();
  return { t, coin0, coin1, seen: s, db: await dbView(ctx), ent, liveAfter };
}

async function sellPrice(ctx: CaseCtx, index: number): Promise<CaseResult> {
  const { cityTax: tax } = await cityTax(ctx);
  const r = await sell(ctx, P.PLACE_CARRY, 0);
  const gain = r.coin1 - r.coin0;
  const expected = legacySellPrice(PRICE[index], tax);
  const pass = gain === expected && !r.liveAfter && !r.db.carry.includes(`0=${index}`) && r.db.coin === r.coin1;
  return {
    pass,
    evidence: { ...r, gain, expected, cityTax: tax, legacyAtTax10: legacySellPrice(PRICE[index], 10) },
    note: `${r.t}: vendeu o ${index} (Price ${PRICE[index]}) na Aki com CityTax ${tax} em guild_zone: ganhou ${gain} (gold ${r.coin0} → ${r.coin1}), `
      + `esperado ${expected}; Carry[0] ${r.liveAfter || 'vazio'}; banco depois do relog gold ${r.db.coin}, carry [${r.db.carry.join(' ')}]. `
      + `Com a taxa 10 do roteiro o legado pagaria ${legacySellPrice(PRICE[index], 10)}; a taxa não é semeável (guild_zone só é lida no boot) e o port não aplica imposto na loja (w2pp-OpenWYD#469)`,
  };
}

// ---------------------------------------------------------------- troca aberta (SH-06)

/** A abre a troca com B (oferta vazia) e espera o repasse chegar a B. */
async function openTrade(a: GameClient, b: GameClient): Promise<boolean> {
  const since = b.mark;
  a.send(Op.Trade, P.trade({ items: [], money: 0, check: false, opponentId: b.self!.clientId }));
  try {
    await b.waitType(Op.Trade, { timeoutMs: 5000, since });
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- casos

const precheckTax = (ok: (z: { chargeGuild: number; cityTax: number }) => string | undefined) => async (db: Db) => ok(await db.guildZoneTax(ZONE_ARMIA));

const cases: QuestCase[] = [
  {
    id: 'CG-01',
    title: 'Depositar 1.000 de 1.000',
    type: 'feliz',
    seed: seedGold(1000, 0),
    run: async (ctx) => {
      const c = ctx.c;
      const t = now();
      const s = await sendAndSee(c, OP.deposit, P.standardParm(1000));
      const coin1 = c.self!.coin;
      await ctx.relog();
      const db = await dbView(ctx);
      const pass = coin1 === 0 && s.echo && s.cargoCoin.includes(1000) && db.coin === 0 && db.cargoCoin === 1000;
      return {
        pass,
        evidence: { t, coin1, seen: s, db },
        note: `${t}: Deposit 1000 com gold 1000: gold ${coin1}, ${s.echo ? 'eco' : 'sem eco'}, UpdateCargoCoin (SendCargoCoin) [${s.cargoCoin.join(',')}]; `
          + `banco depois do relog: gold ${db.coin}, baú ${db.cargoCoin}`,
      };
    },
  },
  {
    id: 'CG-02',
    title: 'Depositar mais que o gold',
    type: 'controle',
    seed: seedGold(100, 0),
    run: (ctx) => cargoRefusal(ctx, 'deposit', 101, TEXT.cantDepositThatMuch),
  },
  {
    id: 'CG-03',
    title: 'Depósito que passa de 2G no baú',
    type: 'borda',
    seed: seedGold(10, 1_999_999_999),
    run: (ctx) => cargoRefusal(ctx, 'deposit', 2, TEXT.cantGetMore2G),
  },
  {
    id: 'CG-04',
    title: 'Depositar −1',
    type: 'borda',
    seed: seedGold(100, 0),
    run: (ctx) => cargoRefusal(ctx, 'deposit', -1, TEXT.cantDepositThatMuch),
  },
  {
    id: 'CG-05',
    title: 'Retirada que passa de 2G no inventário',
    type: 'borda',
    seed: seedGold(MAX_COIN, 1),
    run: (ctx) => cargoRefusal(ctx, 'withdraw', 1, TEXT.cantGetMore2G),
  },
  {
    id: 'CG-06',
    title: 'Item do inventário para o baú perto do Guarda_Carga',
    type: 'feliz',
    seed: seedCarry0(ITEM.lacto),
    run: async (ctx) => {
      const c = ctx.c;
      const guard = await approachNpc(c, NPC.guardaCarga);
      const t = now();
      const s = await moveToCargo(c, 0, 0, guard.id);
      const live = c.self!.carry[0]?.index ?? 0;
      await ctx.relog();
      const db = await dbView(ctx);
      const pass = !live && s.echo && !db.carry.includes(`0=${ITEM.lacto}`) && db.cargo.includes(`0=${ITEM.lacto}`);
      return {
        pass,
        evidence: { t, guard: { id: guard.id, x: guard.x, y: guard.y }, seen: s, live, db },
        note: `${t}: ao lado do Guarda_Carga ${guard.id} (${guard.x},${guard.y}), TradingItem Carry[0] (${ITEM.lacto}) → baú[0]: ${s.echo ? 'ecoado' : 'sem eco'}, `
          + `SendItem [${s.sendItem.join(' ')}], Carry[0] ${live || 'vazio'}; banco depois do relog: carry [${db.carry.join(' ')}], baú [${db.cargo.join(' ')}]`,
      };
    },
  },
  {
    id: 'CG-07',
    title: 'Baú longe do Guarda_Carga (não HT)',
    type: 'controle',
    seed: seedCarry0(ITEM.lacto),
    run: async (ctx) => {
      const guard = await approachNpc(ctx.c, NPC.guardaCarga);
      await walkTo(ctx.c, FAR_FROM_NPCS.x, FAR_FROM_NPCS.y);
      await sleep(1000);
      return cargoDenied(ctx, guard, `longe de todo Guarda_Carga`);
    },
  },
  {
    id: 'CG-08',
    title: 'WarpID de um mercador (Merchant 1)',
    type: 'controle',
    seed: seedCarry0(ITEM.lacto),
    run: async (ctx) => {
      const aki = await approachNpc(ctx.c, NPC.aki);
      await sleep(500);
      return cargoDenied(ctx, aki, 'ao lado da Aki');
    },
  },
  {
    id: 'CG-09',
    title: 'Baú é da conta: outro personagem da conta vê o item',
    type: 'feliz',
    seed: seedCarry0(ITEM.lacto),
    run: async (ctx) => {
      const c = ctx.c;
      const guard = await approachNpc(c, NPC.guardaCarga);
      const t = now();
      const s = await moveToCargo(c, 0, 0, guard.id);
      c.close();
      await sleep(6000);
      // Personagem B na mesma conta.
      const nameB = newCharName(ctx.cfg.charPrefix);
      const sel = await login(ctx.cfg, ctx.log);
      await createCharacter(sel, nameB, 0, ctx.log);
      sel.close();
      await sleep(3000);
      const b = await login(ctx.cfg, ctx.log);
      try {
        await enterWorld(b, nameB, ctx.log);
        const g = await approachNpc(b, NPC.guardaCarga);
        await sleep(500);
        const tb = now();
        const sb = await sendAndSee(b, Op.ReqShopList, P.reqShopList(g.id));
        const cargoB = await ctx.query((db) => db.cargoItems(nameB));
        const seesItem = sb.sendItem.includes(`${PLACE_CARGO}:0=${ITEM.lacto}`);
        const pass = s.echo && seesItem && cargoB.some((x) => x.slot === 0 && x.index === ITEM.lacto);
        return {
          pass,
          evidence: { t, seenA: s, charB: nameB, tb, seenB: sb, cargoB },
          note: `${t}: A (${ctx.char}) moveu Carry[0] (${ITEM.lacto}) → baú[0] (${s.echo ? 'ecoado' : 'sem eco'}) e saiu; ${tb}: B (${nameB}, mesma conta) `
            + `abriu o Guarda_Carga ${g.id}: SendItem [${sb.sendItem.join(' ')}], UpdateCargoCoin [${sb.cargoCoin.join(',')}]; `
            + `baú da conta no banco [${cargoB.filter((x) => x.index).map((x) => `${x.slot}=${x.index}`).join(' ')}]`,
        };
      } finally {
        b.close();
      }
    },
  },
  {
    id: 'CG-10',
    title: 'DestSlot 128 no baú',
    type: 'borda',
    seed: seedCarry0(ITEM.lacto),
    run: async (ctx) => {
      const guard = await approachNpc(ctx.c, NPC.guardaCarga);
      await sleep(500);
      return cargoDenied(ctx, guard, 'ao lado do Guarda_Carga', MAX_CARGO, false);
    },
  },
  {
    id: 'CG-11',
    title: 'Depósito e retirada longe de qualquer NPC',
    type: 'borda',
    seed: seedGold(1000, 0),
    run: async (ctx) => {
      const c = ctx.c;
      await walkTo(c, FAR_FROM_NPCS.x, FAR_FROM_NPCS.y);
      await sleep(1000);
      const t = now();
      const pos = { x: c.self!.x, y: c.self!.y };
      const npcsNear = [...c.mobs.values()].filter((m) => !m.isPlayer && m.merchant).map((m) => `${m.name}(${m.x},${m.y})`);
      const d = await sendAndSee(c, OP.deposit, P.standardParm(500));
      const w = await sendAndSee(c, OP.withdraw, P.standardParm(200));
      const coin1 = c.self!.coin;
      await ctx.relog();
      const db = await dbView(ctx);
      const pass = d.echo && w.echo && coin1 === 700 && db.coin === 700 && db.cargoCoin === 300;
      return {
        pass,
        evidence: { t, pos, npcsNear, deposit: d, withdraw: w, coin1, db },
        note: `${t}: em (${pos.x},${pos.y}) sem NPC na visão [${npcsNear.join(' ')}]: Deposit 500 ${d.echo ? 'ecoado' : 'sem eco'} `
          + `(UpdateCargoCoin [${d.cargoCoin.join(',')}]), Withdraw 200 ${w.echo ? 'ecoado' : 'sem eco'} (UpdateCargoCoin [${w.cargoCoin.join(',')}]); `
          + `gold ${coin1}; banco depois do relog: gold ${db.coin}, baú ${db.cargoCoin} (esperado 700 e 300)`,
      };
    },
  },
  {
    id: 'SH-01',
    title: 'Compra com CityTax 10, sem guilda',
    type: 'feliz',
    precheck: precheckTax((z) => (z.cityTax > 0 && z.cityTax < 30 ? undefined
      : `pré-condição inalcançável: guild_zone de Armia tem CityTax ${z.cityTax} (sem guilda dona; o /guildtax exige o líder da guilda dona e guild_zone só é lida no boot); `
        + 'além disso o port não aplica imposto na loja de NPC (divergência documentada em w2pp-OpenWYD#469)')),
    seed: seedGold(100_000),
    run: async (ctx) => {
      const z = await cityTax(ctx);
      const exp = legacyBuyPrice(PRICE[ITEM.pergaminhoRetorno], z.cityTax);
      return buyPaid(ctx, exp.price, `CityTax ${z.cityTax}, GuildTax esperado ${exp.guildTax} (o NPC de imposto ganha ${Math.trunc(exp.guildTax / 2)} de EXP, não observável)`);
    },
  },
  {
    id: 'SH-02',
    title: 'Compra de membro da guilda dona da cidade',
    type: 'feliz',
    precheck: precheckTax((z) => (z.chargeGuild ? undefined
      : 'pré-condição inalcançável: nenhuma guilda é dona de Armia (guild_zone.charge_guild 0; o dono só muda na guerra de cidades e é lido no boot)')),
    seed: async (db, ch) => {
      const z = await db.guildZoneTax(ZONE_ARMIA);
      await db.setCharacter(ch, { coin: 100_000, guild_id: z.chargeGuild, guild_level: 1 });
    },
    run: async (ctx) => {
      const z = await cityTax(ctx);
      return buyPaid(ctx, legacyBuyPrice(PRICE[ITEM.pergaminhoRetorno], z.cityTax, true).price, `membro da guilda ${z.chargeGuild}, dona de Armia, CityTax ${z.cityTax}`);
    },
  },
  {
    id: 'SH-03',
    title: 'Gold = preço − 1',
    type: 'controle',
    seed: seedGold(PRICE[ITEM.pergaminhoRetorno] - 1),
    run: async (ctx) => {
      const c = ctx.c;
      const t = now();
      const coin0 = c.self!.coin;
      const slot = c.freeCarrySlot();
      const r = await buyAt(c, ITEM.pergaminhoRetorno, slot);
      const coin1 = c.self!.coin;
      const got = c.self!.carry[slot]?.index ?? 0;
      const pass = hasText(r.seen, TEXT.notEnoughMoney) && coin1 === coin0 && !got;
      return {
        pass,
        evidence: { t, coin0, coin1, slot, got, seen: r.seen },
        note: `${t}: gold ${coin0}, comprou o ${ITEM.pergaminhoRetorno} (Price ${PRICE[ITEM.pergaminhoRetorno]}) na Aki: gold ${coin1}, Carry[${slot}] ${got || 'vazio'}; ${fmtSeen(r.seen)}`,
      };
    },
  },
  {
    id: 'SH-04',
    title: 'Compra para slot ocupado',
    type: 'controle',
    seed: seedGold(100_000, undefined, async (db, ch) => db.putItem(ch, 'carry', 5, { index: ITEM.lacto })),
    run: async (ctx) => {
      const c = ctx.c;
      const t = now();
      const coin0 = c.self!.coin;
      const r = await buyAt(c, ITEM.pergaminhoRetorno, 5);
      const coin1 = c.self!.coin;
      const slot5 = c.self!.carry[5]?.index ?? 0;
      const pass = coin1 === coin0 && slot5 === ITEM.lacto && !r.seen.echo;
      return {
        pass,
        evidence: { t, coin0, coin1, slot5, seen: r.seen },
        note: `${t}: comprou o ${ITEM.pergaminhoRetorno} para o Carry[5] ocupado (${ITEM.lacto}): gold ${coin0} → ${coin1}, Carry[5] = ${slot5}, `
          + `${r.seen.echo ? 'com eco MSG_Buy' : 'sem eco'}, SendItem [${r.seen.sendItem.join(' ')}] (o legado reenvia o slot, _MSG_Buy.cpp:159-162)`,
      };
    },
  },
  {
    id: 'SH-05',
    title: 'Compra de NPC com Merchant ≠ 1',
    type: 'controle',
    seed: seedGold(100_000),
    run: async (ctx) => {
      const c = ctx.c;
      const guard = await approachNpc(c, NPC.guardaCarga);
      await sleep(500);
      const t = now();
      const coin0 = c.self!.coin;
      const slot = c.freeCarrySlot();
      const r = await buyAt(c, ITEM.pergaminhoRetorno, slot, guard.id, 0);
      const coin1 = c.self!.coin;
      const got = c.self!.carry[slot]?.index ?? 0;
      const pass = hasText(r.seen, TEXT.onlyMerchantSells) && coin1 === coin0 && !got;
      return {
        pass,
        evidence: { t, guard: { id: guard.id, merchant: guard.merchant }, coin0, coin1, got, seen: r.seen },
        note: `${t}: MSG_Buy no Guarda_Carga ${guard.id} (Merchant ${guard.merchant}), slot 0 da lista: gold ${coin0} → ${coin1}, Carry[${slot}] ${got || 'vazio'}; ${fmtSeen(r.seen)}`,
      };
    },
  },
  {
    id: 'SH-06',
    title: 'Compra e venda com troca aberta',
    type: 'controle',
    timeoutMs: 12 * 60_000,
    seed: seedGold(100_000, undefined, async (db, ch) => db.putItem(ch, 'carry', 3, { index: ITEM.lancaEscorpiao })),
    run: async (ctx) => {
      const a = ctx.c;
      const shop = await openShop(a);
      const offer = shop.items.find((it) => it.index === ITEM.pergaminhoRetorno)!;
      const b = await secondChar(ctx, async (db, name) => db.setCharacter(name, { coin: 0 }));
      try {
        await walkTo(b.c, NPC.aki.stand.x + 1, NPC.aki.stand.y);
        await sleep(1500);
        const t = now();
        const coin0 = a.self!.coin;
        const slot = a.freeCarrySlot();
        const open1 = await openTrade(a, b.c);
        const buy = await sendAndSee(a, Op.Buy, P.buy(shop.ent.id, offer.npcSlot, slot));
        const coin1 = a.self!.coin;
        const got = a.self!.carry[slot]?.index ?? 0;
        const open2 = await openTrade(a, b.c);
        const sell = await sendAndSee(a, Op.Sell, P.sell(shop.ent.id, 3));
        const coin2 = a.self!.coin;
        const lanca = a.self!.carry[3]?.index ?? 0;
        const buyRefused = coin1 === coin0 && !got;
        const sellRefused = coin2 === coin1 && lanca === ITEM.lancaEscorpiao;
        const pass = open1 && open2 && buyRefused && sellRefused;
        return {
          pass,
          evidence: { t, charB: b.name, open1, open2, coin0, coin1, coin2, got, lanca, buy, sell },
          note: `${t}: ${ctx.char} abriu a troca com ${b.name} (${open1 ? 'repassada' : 'NÃO repassada'}) e comprou o ${ITEM.pergaminhoRetorno} na Aki: gold ${coin0} → ${coin1}, `
            + `Carry[${slot}] ${got || 'vazio'}, ${buy.quitTrade ? 'com' : 'sem'} QuitTrade; reabriu a troca (${open2 ? 'repassada' : 'NÃO repassada'}) e vendeu a ${ITEM.lancaEscorpiao} `
            + `do Carry[3]: gold ${coin1} → ${coin2}, Carry[3] ${lanca || 'vazio'}, ${sell.quitTrade ? 'com' : 'sem'} QuitTrade. Esperado: as duas recusadas (RemoveTrade, _MSG_Buy.cpp:32-43, _MSG_Sell.cpp:32-37)`,
        };
      } finally {
        b.c.close();
      }
    },
  },
  {
    id: 'SH-07',
    title: 'Venda de item de Price 40.000',
    type: 'feliz',
    seed: seedGold(0, undefined, seedCarry0(ITEM.lancaEscorpiao)),
    run: (ctx) => sellPrice(ctx, ITEM.lancaEscorpiao),
  },
  {
    id: 'SH-08',
    title: 'Venda de item de Price 100.000',
    type: 'feliz',
    seed: seedGold(0, undefined, seedCarry0(ITEM.elmoAco)),
    run: (ctx) => sellPrice(ctx, ITEM.elmoAco),
  },
  {
    id: 'SH-09',
    title: 'Venda de poção (Vol 1)',
    type: 'controle',
    seed: seedGold(0, undefined, seedCarry0(ITEM.pocaoCura)),
    run: async (ctx) => {
      const r = await sell(ctx, P.PLACE_CARRY, 0);
      const pass = hasText(r.seen, TEXT.cantSellPotion) && r.coin1 === r.coin0 && r.liveAfter === ITEM.pocaoCura && r.db.carry.includes(`0=${ITEM.pocaoCura}`);
      return {
        pass,
        evidence: r as unknown as Record<string, unknown>,
        note: `${r.t}: vendeu a Poção de Cura (${ITEM.pocaoCura}, EF_VOLATILE 1) na Aki: gold ${r.coin0} → ${r.coin1}, Carry[0] ${r.liveAfter || 'vazio'}; ${fmtSeen(r.seen)}; `
          + `banco depois do relog carry [${r.db.carry.join(' ')}]; esperado "${TEXT.cantSellPotion}" e nada muda`,
      };
    },
  },
  {
    id: 'SH-10',
    title: 'Venda que passa de 2G',
    type: 'borda',
    seed: seedGold(1_999_999_000, undefined, seedCarry0(ITEM.facaQuimerica)),
    run: async (ctx) => {
      const { cityTax: tax } = await cityTax(ctx);
      const r = await sell(ctx, P.PLACE_CARRY, 0);
      const gain = legacySellPrice(PRICE[ITEM.facaQuimerica], tax);
      const expected = legacyCoinAfterSell(r.coin0, gain);
      const pass = r.coin1 === expected && r.db.coin === expected && !r.liveAfter && !r.db.carry.includes(`0=${ITEM.facaQuimerica}`) && !r.seen.texts.length;
      return {
        pass,
        evidence: { ...r, gain, expected, cityTax: tax },
        note: `${r.t}: gold ${r.coin0}, vendeu a Faca Quimérica (${ITEM.facaQuimerica}, rende ${gain} com CityTax ${tax}): gold ${r.coin1}, Carry[0] ${r.liveAfter || 'vazio'}, `
          + `textos [${r.seen.texts.join(' | ')}]; banco depois do relog gold ${r.db.coin}; esperado ${expected} (satura em 2G, _MSG_Sell.cpp:216-219; quirk listado em w2pp-OpenWYD#468)`,
      };
    },
  },
  {
    id: 'SH-11',
    title: 'Venda de item equipado',
    type: 'borda',
    seed: seedGold(0, undefined, async (db, ch) => db.putItem(ch, 'equip', EQUIP_ELMO, { index: ITEM.elmoAco })),
    run: async (ctx) => {
      const { cityTax: tax } = await cityTax(ctx);
      const r = await sell(ctx, P.PLACE_EQUIP, EQUIP_ELMO);
      const gain = r.coin1 - r.coin0;
      const expected = legacySellPrice(PRICE[ITEM.elmoAco], tax);
      const pass = gain === expected && !r.liveAfter && !r.db.equip.includes(`${EQUIP_ELMO}=${ITEM.elmoAco}`) && r.db.coin === r.coin1;
      return {
        pass,
        evidence: { ...r, gain, expected, cityTax: tax },
        note: `${r.t}: MSG_Sell MyType 0 (Equip) MyPos ${EQUIP_ELMO} com o Elmo de Aço (${ITEM.elmoAco}) na Aki: ganhou ${gain} (gold ${r.coin0} → ${r.coin1}), esperado ${expected}; `
          + `Equip[${EQUIP_ELMO}] ${r.liveAfter || 'vazio'}; frames [${r.seen.types.join(',')}]; banco depois do relog gold ${r.db.coin}, equip [${r.db.equip.join(' ')}]`,
      };
    },
  },
  {
    id: 'SH-12',
    title: 'CityTax 30: compra sem imposto, venda com −30%',
    type: 'borda',
    precheck: precheckTax((z) => (z.cityTax === 30 ? undefined
      : `pré-condição inalcançável: guild_zone de Armia tem CityTax ${z.cityTax}; o /guildtax 30 exige o líder da guilda dona da cidade e não há dono `
        + '(quirk da assimetria listado em w2pp-OpenWYD#468; o port não aplica imposto na loja, w2pp-OpenWYD#469)')),
    seed: seedGold(100_000, undefined, seedCarry0(ITEM.lancaEscorpiao)),
    run: async (ctx) => {
      const buy = await buyPaid(ctx, PRICE[ITEM.pergaminhoRetorno], 'CityTax 30: compra sem imposto');
      const sold = await sellPrice(ctx, ITEM.lancaEscorpiao);
      return { pass: buy.pass && sold.pass, evidence: { buy: buy.evidence, sell: sold.evidence }, note: `${buy.note}; ${sold.note}` };
    },
  },
  {
    id: 'SH-13',
    title: 'Medalha da Guilda (508) sem GuildLevel',
    type: 'controle',
    blocked: 'nenhum mercador vende o 508: a sondagem de 2026-12-05 das lojas de todos os Merchant 1 de Armia e os arquivos Release/TMsrv/run/npc '
      + '(nenhum Carry com 508/509/446/526–531) não têm o item; sem loja não há MSG_Buy para conferir a mensagem 114 (_MSG_Buy.cpp:179-184)',
  },
];

const quest: QuestSpec = { id: '22', name: 'Loja, venda e guarda-volumes', cases };

export default quest;
