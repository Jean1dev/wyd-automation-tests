// Suíte 24 — Grupo e EXP compartilhada (docs/quests/24-grupo-exp.md).
//
// O personagem do runner é sempre o LÍDER (A); as outras pontas são contas novas (secondChar). O convite é o
// MSG_SendReqParty do cliente e o aceite o MSG_AcceptParty; "repassado" = o alvo recebeu o 0x037F, "entrou" =
// o líder recebeu a linha MSG_CNFAddParty (0x037D) do membro. As recusas do legado chegam como texto
// (SendClientMessage) a quem convidou (convite) ou a quem aceitou (aceite).
// EXP: o membro fica parado e o líder mata Porcos/Águias do Campo de Treino; a EXP do membro vem do cliente dele
// (UpdateEtc/eco) antes e depois de cada kill.
import type { GameClient } from '../../client/GameClient.ts';
import { fight } from '../../bot/combat.ts';
import { walkPath, walkTo } from '../../bot/movement.ts';
import { recordMessages } from '../../bot/pvp.ts';
import { dist, sleep } from '../../bot/util.ts';
import type { Db } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { isInTrainingField, MOB_STATS } from '../../world/trainingField.ts';
import { CEL_SEED, celExp } from '../../world/quests/13-celestial-destravas.ts';
import {
  CM, FIELD_MOBS, HALFGRID, HUNTER, inHalfGrid, legacyAcceptOk, legacyInviteOk, legacyMemberExp, MAX_PARTY, type Member,
  OP_CNF_ADD_PARTY, PORT_FLAGS, sameText, SEED, SPOT, TEXT,
} from '../../world/quests/24-grupo-exp.ts';
import { secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestSpec } from './runner.ts';

const MIN = 60_000;

// ---------------------------------------------------------------- sementes

const mortal = (level: number): Member => ({ classMaster: CM.MORTAL, level });
const celestial = (level: number): Member => ({ classMaster: CM.CELESTIAL, level });

function seedMember(m: Member, extra: Parameters<Db['setCharacter']>[1] = {}) {
  return async (db: Db, name: string) => {
    if (m.classMaster === CM.CELESTIAL) {
      await db.setCharacter(name, { ...CEL_SEED, level: m.level, exp: celExp(m.level), class_master: CM.CELESTIAL, celestial_lv40: 0, celestial_lv90: 0, clan: 0, ...extra });
    } else {
      await db.setCharacter(name, { level: m.level, exp: 0, coin: 1000, class_master: m.classMaster, clan: 0, max_hp: 900, hp: 900, ...extra });
    }
  };
}

// ---------------------------------------------------------------- convite e aceite

interface Msgs { texts: string[]; notices: number[] }

const textsOf = (r: { texts: { text: string }[]; notices: { code: number }[] }): Msgs => ({ texts: r.texts.map((t) => t.text), notices: r.notices.map((n) => n.code) });
const saw = (m: Msgs, text: string) => m.texts.some((t) => sameText(t, text));

interface Invite { forwarded: boolean; leader: Msgs }

/** A convida o alvo `targetId` (o cliente `target`, se houver, diz se o convite foi repassado). */
async function invite(a: GameClient, targetId: number, target?: GameClient, waitMs = 4000): Promise<Invite> {
  const L = a.self!;
  const rec = recordMessages(a);
  const since = target?.mark ?? 0;
  a.send(Op.SendReqParty, P.sendReqParty(L.clientId, targetId, { name: L.name, cls: L.cls, level: L.level, hp: L.hp, maxHp: L.maxHp }));
  let forwarded = false;
  if (target) forwarded = await target.waitType(Op.SendReqParty, { timeoutMs: waitMs, since }).then(() => true, () => false);
  else await sleep(waitMs);
  await sleep(500);
  rec.stop();
  return { forwarded, leader: textsOf(rec) };
}

interface Accept { joined: boolean; member: Msgs; rowsLeader: ReturnType<typeof P.parseCNFAddParty>[]; rowsMember: ReturnType<typeof P.parseCNFAddParty>[] }

const addRows = (c: GameClient, since: number) => c.framesSince(since).filter((f) => f.header.type === OP_CNF_ADD_PARTY && f.body.length >= 26).map((f) => P.parseCNFAddParty(f.body));

/** O membro aceita o convite do líder; `joined` = o líder recebeu a linha do membro. */
async function accept(m: GameClient, a: GameClient): Promise<Accept> {
  const rec = recordMessages(m);
  const sa = a.mark, sm = m.mark;
  m.send(Op.AcceptParty, P.acceptParty(a.self!.clientId, a.self!.name));
  await sleep(2500);
  rec.stop();
  const rowsLeader = addRows(a, sa), rowsMember = addRows(m, sm);
  return { joined: rowsLeader.some((r) => r.partyId === m.self!.clientId), member: textsOf(rec), rowsLeader, rowsMember };
}

/** Convite + aceite (o aceite só sai se o convite foi repassado). */
async function join(a: GameClient, m: GameClient): Promise<{ inv: Invite; acc?: Accept }> {
  const inv = await invite(a, m.self!.clientId, m);
  if (!inv.forwarded) return { inv };
  return { inv, acc: await accept(m, a) };
}

const fmtMsgs = (m: Msgs | undefined) => (m ? `textos ${JSON.stringify(m.texts)}${m.notices.length ? ` avisos ${JSON.stringify(m.notices)}` : ''}` : '—');
const fmtJoin = (j: { inv: Invite; acc?: Accept }) =>
  `convite ${j.inv.forwarded ? 'repassado' : 'não repassado'} (líder: ${fmtMsgs(j.inv.leader)}); aceite ${j.acc ? `${j.acc.joined ? 'entrou' : 'não entrou'} (membro: ${fmtMsgs(j.acc.member)})` : '—'}`;

/** Leva a segunda conta ao mundo, roda `fn` e fecha a conta no fim. */
async function withOther<T>(ctx: CaseCtx, seed: (db: Db, n: string) => Promise<void>, fn: (b: { c: GameClient; name: string }) => Promise<T>): Promise<T> {
  const b = await secondChar(ctx, seed);
  try {
    return await fn(b);
  } finally {
    b.c.close();
  }
}

/** Caso de nível: o líder A (semeado pelo runner) convida um alvo semeado com `target`; o legado decide pela regra. */
function levelCase(leader: Member, target: Member, label: string) {
  return (ctx: CaseCtx) =>
    withOther(ctx, seedMember(target), async (b) => {
      const want = { invite: legacyInviteOk(leader, target), accept: legacyInviteOk(leader, target) && legacyAcceptOk(leader, target) };
      const j = await join(ctx.c, b.c);
      const crit = {
        convite: j.inv.forwarded === want.invite,
        textoConvite: want.invite || saw(j.inv.leader, TEXT.levelLimit),
        entrou: (j.acc?.joined ?? false) === want.accept,
        textoAceite: !want.invite || want.accept || saw(j.acc?.member ?? { texts: [], notices: [] }, TEXT.levelLimit),
      };
      return { pass: Object.values(crit).every(Boolean), want, j, crit, label };
    });
}

// ---------------------------------------------------------------- EXP

interface Kill { t: string; mob: string; mobLevel: number; aGain: number; bGain: number; distAB: number; inGrid: boolean; legacyB: number }

/** A mata até `n` mobs do campo perto de `anchor`; mede a EXP de A e de B em cada kill. */
async function huntNear(ctx: CaseCtx, a: GameClient, b: GameClient, anchor: { x: number; y: number }, n: number, kefraLive: boolean, deadline: number): Promise<Kill[]> {
  const kills: Kill[] = [];
  const bad = new Set<number>();
  while (kills.length < n && Date.now() < deadline) {
    const me = a.self!;
    if (me.hp <= 0 || a.isClosed || b.isClosed) throw new Error(`A ${me.hp <= 0 ? 'morreu' : 'caiu'} na caça`);
    const target = a.liveMobs()
      .filter((m) => (FIELD_MOBS as readonly string[]).includes(m.name) && isInTrainingField(m.x, m.y) && !bad.has(m.id) && dist(anchor.x, anchor.y, m.x, m.y) <= 10)
      .sort((x, y) => dist(me.x, me.y, x.x, x.y) - dist(me.x, me.y, y.x, y.y))[0];
    if (!target) { await sleep(1500); continue; }
    const a0 = a.self!.exp, b0 = b.self!.exp;
    const r = await fight(a, target, { minHpRatio: 0.3, maxSwings: 25 });
    if (r.result !== 'killed') { bad.add(target.id); continue; }
    await sleep(1500);
    const pa = { x: a.self!.x, y: a.self!.y }, pb = { x: b.self!.x, y: b.self!.y };
    const st = MOB_STATS[target.name];
    const k: Kill = {
      t: new Date().toISOString(), mob: target.name, mobLevel: target.level,
      aGain: Number(a.self!.exp - a0), bGain: Number(b.self!.exp - b0),
      distAB: Math.max(Math.abs(pa.x - pb.x), Math.abs(pa.y - pb.y)), inGrid: inHalfGrid(pa, pb),
      legacyB: st ? legacyMemberExp({ exp: st.exp, level: target.level }, b.self!.level, { ...PORT_FLAGS, kefraLive }) : -1,
    };
    ctx.log.info('kill', { ...k });
    kills.push(k);
  }
  return kills;
}

/** Grupo A (líder) + B no campo; B fica em `bSpot`, A caça perto de `aSpot`. */
async function partyHunt(ctx: CaseCtx, bSpot: { x: number; y: number }, bPath: { x: number; y: number }[]) {
  const kefra = await ctx.query((db) => db.kefraState());
  const kefraLive = !!kefra?.defeated;
  return withOther(ctx, seedMember(mortal(SEED.hunt.member)), async (b) => {
    const a = ctx.c;
    await Promise.all([walkTo(a, SPOT.armia.x, SPOT.armia.y), walkTo(b.c, SPOT.armia.x + 1, SPOT.armia.y)]);
    const j = await join(a, b.c);
    if (!j.acc?.joined) throw new Error(`o grupo não se formou: ${fmtJoin(j)}`);
    await Promise.all([
      walkPath(a, [SPOT.armiaEdge, SPOT.field]),
      walkPath(b.c, bPath),
    ]);
    ctx.log.info('posições', { a: { x: a.self!.x, y: a.self!.y }, b: { x: b.c.self!.x, y: b.c.self!.y }, bSpot });
    const kills = await huntNear(ctx, a, b.c, SPOT.field, 3, kefraLive, Date.now() + 5 * MIN);
    return { kills, kefraLive, bName: b.name, bLevel: b.c.self!.level, j };
  });
}

const fmtKills = (ks: Kill[]) => ks.map((k) => `${k.mob}(${k.mobLevel}) A +${k.aGain} B +${k.bGain} (legado ${k.legacyB}) a ${k.distAB} tiles`).join('; ');

// ---------------------------------------------------------------- casos

const quest: QuestSpec = {
  id: '24',
  name: 'Grupo e EXP compartilhada',
  cases: [
    {
      id: 'PT-01',
      title: 'Líder nível 50 convida alvo nível 60 e ele aceita',
      type: 'feliz',
      seed: seedMember(mortal(SEED.pt01.leader)),
      run: (ctx) =>
        withOther(ctx, seedMember(mortal(SEED.pt01.target)), async (b): Promise<CaseResult> => {
          const j = await join(ctx.c, b.c);
          const aId = ctx.c.self!.clientId, bId = b.c.self!.clientId;
          const memberRows = j.acc?.rowsLeader.filter((r) => r.partyId !== aId) ?? [];
          const crit = {
            repassado: j.inv.forwarded,
            entrou: !!j.acc?.joined,
            umMembro: memberRows.length === 1 && memberRows[0].partyId === bId,
            membroVeLider: !!j.acc?.rowsMember.some((r) => r.partyId === aId && r.leaderConn === aId),
          };
          return {
            pass: Object.values(crit).every(Boolean),
            evidence: { crit, ...j, aId, bId },
            note: `esperado (legado, _MSG_AcceptParty.cpp:121-150): grupo formado, PartyList do líder com 1 (${b.name}); visto ${JSON.stringify(crit)}; ${fmtJoin(j)}`,
          };
        }),
    },
    {
      id: 'PT-02',
      title: 'Mortal 10 convida Celestial 11 (210) e Celestial 10 (209)',
      type: 'borda',
      seed: seedMember(mortal(SEED.pt02.leader)),
      timeoutMs: 8 * MIN,
      run: async (ctx) => {
        const leader = mortal(SEED.pt02.leader);
        const r11 = await levelCase(leader, celestial(SEED.pt02.celestialRefused), 'Celestial 11')(ctx);
        await sleep(3000);
        const r10 = await levelCase(leader, celestial(SEED.pt02.celestialAccepted), 'Celestial 10')(ctx);
        return {
          pass: r11.pass && r10.pass,
          evidence: { lv11: r11, lv10: r10 },
          note: `esperado (legado, _MSG_SendReqParty.cpp:66-81): lv 11 (210 ≥ 10+200) recusa com "${TEXT.levelLimit}"; lv 10 (209) é repassado e entra. ` +
            `Visto lv 11: ${fmtJoin(r11.j)}; lv 10: ${fmtJoin(r10.j)}`,
        };
      },
    },
    {
      id: 'PT-03',
      title: 'Mortal 1 convida Mortal 250',
      type: 'borda',
      seed: seedMember(mortal(SEED.pt03.leader)),
      run: async (ctx) => {
        const r = await levelCase(mortal(SEED.pt03.leader), mortal(SEED.pt03.target), 'Mortal 250')(ctx);
        return {
          pass: r.pass,
          evidence: { ...r },
          note: `esperado (legado): aceito (mesmo ClassMaster, sem limite de nível); visto ${JSON.stringify(r.crit)}; ${fmtJoin(r.j)}`,
        };
      },
    },
    {
      id: 'PT-04',
      title: 'Grupo com 12 membros convida o 13º',
      type: 'borda',
      seed: seedMember(mortal(10)),
      timeoutMs: 25 * MIN,
      run: async (ctx) => {
        const others: { c: GameClient; name: string }[] = [];
        try {
          const joins: boolean[] = [];
          for (let i = 0; i < MAX_PARTY; i++) {
            const m = await secondChar(ctx, seedMember(mortal(10)));
            others.push(m);
            const j = await join(ctx.c, m.c);
            joins.push(!!j.acc?.joined);
            ctx.log.info('membro', { i: i + 1, name: m.name, joined: joins[i] });
            if (!j.acc?.joined) throw new Error(`o membro ${i + 1} não entrou: ${fmtJoin(j)}`);
          }
          const extra = await secondChar(ctx, seedMember(mortal(10)));
          others.push(extra);
          const j = await join(ctx.c, extra.c);
          const crit = {
            naoEntrou: !(j.acc?.joined ?? false),
            textoCheio: saw(j.acc?.member ?? { texts: [], notices: [] }, TEXT.partysFull),
          };
          return {
            pass: Object.values(crit).every(Boolean),
            evidence: { crit, joins, j },
            note: `esperado (legado, _MSG_AcceptParty.cpp:113-119): o convite é repassado, mas o aceite do 13º recebe "${TEXT.partysFull}" e não entra; ` +
              `visto ${JSON.stringify(crit)}; ${fmtJoin(j)}`,
          };
        } finally {
          for (const o of others) o.c.close();
        }
      },
    },
    {
      id: 'PT-05',
      title: 'Convidar quem já está em grupo e quem está offline',
      type: 'controle',
      seed: seedMember(mortal(10)),
      timeoutMs: 10 * MIN,
      run: (ctx) =>
        withOther(ctx, seedMember(mortal(10)), async (b) =>
          withOther(ctx, seedMember(mortal(10)), async (c) => {
            // C lidera o grupo de B; A convida B (membro de outro grupo).
            const cb = await join(c.c, b.c);
            if (!cb.acc?.joined) throw new Error(`o grupo C+B não se formou: ${fmtJoin(cb)}`);
            const inParty = await invite(ctx.c, b.c.self!.clientId, b.c);
            // D entra e sai; A convida o id que D ocupava.
            const d = await secondChar(ctx, seedMember(mortal(10)));
            const dId = d.c.self!.clientId;
            d.c.close();
            await sleep(4000);
            const offline = await invite(ctx.c, dId);
            const crit = {
              membroNaoRepassado: !inParty.forwarded,
              textoMembro: saw(inParty.leader, TEXT.otherPartysMember),
              textoOffline: saw(offline.leader, TEXT.notConnected),
            };
            return {
              pass: Object.values(crit).every(Boolean),
              evidence: { crit, cb, inParty, offline, dId },
              note: `esperado (legado, _MSG_SendReqParty.cpp:45-54): "${TEXT.otherPartysMember}" sem repasse e "${TEXT.notConnected}" para o id ${dId}; ` +
                `visto ${JSON.stringify(crit)}; membro: ${fmtMsgs(inParty.leader)}; offline: ${fmtMsgs(offline.leader)}`,
            };
          })),
    },
    {
      id: 'PT-06',
      title: 'Grupo de 2 Mortais perto: A mata, B ganha EXP pelo próprio nível',
      type: 'feliz',
      seed: seedMember(mortal(SEED.hunt.killer), HUNTER),
      timeoutMs: 12 * MIN,
      run: async (ctx) => {
        const h = await partyHunt(ctx, SPOT.field, [SPOT.armiaEdge, { x: SPOT.field.x + 2, y: SPOT.field.y }]);
        const near = h.kills.filter((k) => k.inGrid);
        const crit = { matou: h.kills.length > 0 && h.kills.every((k) => k.aGain > 0), pertoNoKill: near.length > 0, bGanhou: near.length > 0 && near.every((k) => k.bGain > 0) };
        return {
          pass: Object.values(crit).every(Boolean),
          evidence: { crit, ...h },
          note: `esperado (legado, MobKilled.cpp:1272-1384; o bloco roda com ClassMaster 2 ≤ MAX_PARTY): B (nível ${SEED.hunt.member}) a ≤ ${HALFGRID} tiles ganha EXP pelo próprio nível em cada kill de A; ` +
            `Kefra ${h.kefraLive ? 'derrotado' : 'vivo'}. Visto ${JSON.stringify(crit)}: ${fmtKills(h.kills)}`,
        };
      },
    },
    {
      id: 'PT-07',
      title: 'Membro fora do HALFGRID não ganha EXP',
      type: 'controle',
      seed: seedMember(mortal(SEED.hunt.killer), HUNTER),
      timeoutMs: 12 * MIN,
      run: async (ctx) => {
        // B fica em Armia (~36 tiles ao sul do ponto de caça).
        const h = await partyHunt(ctx, SPOT.armia, [{ x: SPOT.armia.x + 2, y: SPOT.armia.y }]);
        const far = h.kills.filter((k) => !k.inGrid);
        const crit = { matou: h.kills.length > 0 && h.kills.every((k) => k.aGain > 0), longe: far.length === h.kills.length, bSemExp: h.kills.every((k) => k.bGain === 0) };
        return {
          pass: Object.values(crit).every(Boolean),
          evidence: { crit, ...h },
          note: `esperado (legado): B a mais de ${HALFGRID} tiles não ganha nada; visto ${JSON.stringify(crit)}: ${fmtKills(h.kills)}`,
        };
      },
    },
    {
      id: 'PT-08',
      title: 'Líder Celestial 10 e Mortal na borda de 200 (convite +199, aceite +200)',
      type: 'borda',
      seed: seedMember(celestial(SEED.pt08.leaderCelestial)),
      timeoutMs: 8 * MIN,
      run: async (ctx) => {
        const leader = celestial(SEED.pt08.leaderCelestial);
        const r9 = await levelCase(leader, mortal(SEED.pt08.mortalRefused), 'Mortal 9')(ctx);
        await sleep(3000);
        const r10 = await levelCase(leader, mortal(SEED.pt08.mortalAccepted), 'Mortal 10')(ctx);
        return {
          pass: r9.pass && r10.pass,
          evidence: { lv9: r9, lv10: r10 },
          note: `esperado (legado): Mortal 9 é repassado (9 ≥ 209−200) mas o aceite recusa (9 < 210−200) com "${TEXT.levelLimit}"; Mortal 10 entra. ` +
            `Visto lv 9: ${fmtJoin(r9.j)}; lv 10: ${fmtJoin(r10.j)}`,
        };
      },
    },
  ],
};

export default quest;
