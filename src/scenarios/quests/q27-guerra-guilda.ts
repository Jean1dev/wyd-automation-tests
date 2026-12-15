// Quest 27 — gestão de guilda, guerra e aliança (docs/quests/27-guerra-guilda.md): saída, expulsão, /handover, /summonguild, guerra e aliança.
//
// Cada caso é um personagem novo (líder, Clan 7, cidadão, 300M) que cria a guilda pelo chat e recruta um segundo personagem
// (conta nova, 10M) com o _MSG_InviteGuild; depois o bot manda o comando e confere guild_id/guild_level no banco depois do relog.
// O legado trata "sair", "expulsar" e "abandonar" no MESMO ramo (_MSG_MessageWhisper.cpp:396): quem manda o comando sai da guilda,
// mesmo com "/expulsar <nome>"; o ramo da linha 1198 é inalcançável.
import type { GameClient } from '../../client/GameClient.ts';
import { createGuild, inviteToGuild, promoteSub } from '../../bot/guild.ts';
import { isSelfTeleport } from '../../bot/movement.ts';
import { dist } from '../../bot/util.ts';
import { lostPkField, PK_NEUTRAL } from '../../world/quests/23-morte-hold-pk.ts';
import { attackerSeed, borderKill, victimSeed } from './q23-morte-hold-pk.ts';
import { sleep } from '../../bot/util.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import type { Db } from '../../db/seed.ts';
import { secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestCase, QuestSpec } from './runner.ts';

const M = 1_000_000;
const CLAN = 7;

const seedLeader = async (db: Db, ch: string) => db.setCharacter(ch, { clan: CLAN, citizen: 1, coin: 300 * M, guild_id: 0, guild_level: 0 });
const seedMember = async (db: Db, ch: string) => db.setCharacter(ch, { clan: CLAN, citizen: 1, coin: 10 * M, guild_id: 0, guild_level: 0 });

const guildName = () => `g${Math.random().toString(36).slice(2, 10)}`;

interface Row { guild: number; level: number }
const rowOf = (ctx: CaseCtx, name?: string) => ctx.query(async (db, ch): Promise<Row> => {
  const r = await db.character(name ?? ch);
  return { guild: Number(r.guild_id), level: Number(r.guild_level) };
});

/** Líder com a guilda criada e um membro recrutado; devolve o cliente do membro e os nomes. */
async function guildOfTwo(ctx: CaseCtx) {
  const created = await createGuild(ctx.c, guildName(), ctx.log);
  if (!created.applied) throw new Error('o /create não aplicou a guilda no líder');
  const m = await secondChar(ctx, seedMember);
  await sleep(1500);
  const inv = await inviteToGuild(ctx.c, m.c, ctx.log);
  if (!inv.applied) throw new Error('o recrutamento não aplicou a guilda no membro');
  return { member: m, guild: ctx.c.self!.guild ?? 0 };
}

const say = (c: { send(op: number, b: Buffer): void }, cmd: string, arg = '') => c.send(Op.MessageWhisper, P.whisper(cmd, arg));

/** Textos de chat/painel que o cliente recebeu desde `since`. */
const textsSince = (c: { framesSince(m: number): { header: { type: number }; body: Buffer }[] }, since: number) =>
  c.framesSince(since).filter((f) => f.header.type === Op.MessageChat || f.header.type === Op.MessagePanel).map((f) => P.parseText(f.body));

/** Dois líderes de guildas distintas, ambos online (o do runner é A; o segundo personagem é B). */
async function twoLeaders(ctx: CaseCtx) {
  const a = await createGuild(ctx.c, guildName(), ctx.log);
  if (!a.applied) throw new Error('o /create não aplicou a guilda em A');
  const b = await secondChar(ctx, seedLeader);
  await sleep(1500);
  const bg = await createGuild(b.c, guildName(), ctx.log);
  if (!bg.applied) throw new Error('o /create não aplicou a guilda em B');
  return { b, ga: ctx.c.self!.guild ?? 0, gb: b.c.self!.guild ?? 0 };
}

/** Último SendWarInfo (0x03A8, Parm1 = guerra, Parm3 = aliança) que o cliente recebeu desde `since`. */
const lastWarInfo = (c: { framesSince(m: number): { header: { type: number }; body: Buffer }[] }, since: number) => {
  const f = c.framesSince(since).filter((x) => x.header.type === Op.SendWarInfo).pop();
  return f ? { war: f.body.readInt32LE(0), ally: f.body.readInt32LE(8) } : undefined;
};

/** Três líderes de guildas distintas online (A = runner, B e C = contas novas). */
async function threeLeaders(ctx: CaseCtx) {
  const { b, ga, gb } = await twoLeaders(ctx);
  const c3 = await secondChar(ctx, seedLeader);
  await sleep(1500);
  const cg = await createGuild(c3.c, guildName(), ctx.log);
  if (!cg.applied) throw new Error('o /create não aplicou a guilda em C');
  return { b, c: c3, ga, gb, gc: c3.c.self!.guild ?? 0 };
}

/** Capa no Equip[15]: o /fimguerra e o /fimirma do legado exigem algo nesse slot (_MSG_MessageWhisper.cpp:1235, :1292). */
const CAPE = 4006;
const seedLeaderCape = async (db: Db, ch: string) => { await seedLeader(db, ch); await db.putItem(ch, 'equip', 15, { index: CAPE }); };

const WAR_STARTED = /aceitou o desafio/i; // _SS_War_Started (211), SendNotice global
const WAR_CANCELED = /solicitou o cancelamento da guerra/i; // _SS_War_Canceled (212), SendGuildNotice às duas
const WAR_DECLARE_CANCELED = /cancelou a declara/i; // _SS_War_declare_canceled (221)
const WAR_DECLARED = /declarou guerra/i; // _SS_War_Declared (210)
const ALLY_CANCELED = /finalizou alian/i; // _SS_Ally_Canceled (286), SendNotice global

/** A declara guerra a B e B aceita (DoWar mútuo); devolve o WarInfo que cada um recebeu na aceitação. */
async function mutualWar(a: GameClient, b: GameClient, ga: number, gb: number) {
  a.send(Op.War, P.standardParm2(ga, gb));
  await sleep(3000);
  const sa = a.mark, sb = b.mark;
  b.send(Op.War, P.standardParm2(gb, ga));
  await sleep(4000);
  return { ta: textsSince(a, sa), tb: textsSince(b, sb), wa: lastWarInfo(a, sa), wb: lastWarInfo(b, sb) };
}

/** Manda o cochicho e espera ~4 s; devolve os textos e o último WarInfo de cada cliente olhado. */
async function sayAndWatch(actor: GameClient, cmd: string, watch: GameClient[]) {
  const marks = watch.map((c) => c.mark);
  say(actor, cmd);
  await sleep(4000);
  return watch.map((c, i) => ({ texts: textsSince(c, marks[i]), wi: lastWarInfo(c, marks[i]) }));
}

/** GW-03/04: A (forte, na borda de Armia) e B (vítima no campo), cada um líder de uma guilda; `war` = guerra mútua antes do golpe. */
const pvpWithGuilds = (war: boolean) => async (ctx: CaseCtx): Promise<CaseResult> => {
  let guilds: { ga: number; gb: number; war?: Awaited<ReturnType<typeof mutualWar>> } = { ga: 0, gb: 0 };
  const r = await borderKill(ctx, victimSeed({ coin: 300 * M, clan: CLAN, citizen: 1 }), async (a, b) => {
    const ca = await createGuild(a, guildName(), ctx.log);
    const cb = await createGuild(b, guildName(), ctx.log);
    if (!ca.applied || !cb.applied) throw new Error('o /create não aplicou as guildas de A e B');
    guilds = { ga: a.self!.guild ?? 0, gb: b.self!.guild ?? 0 };
    if (war) guilds.war = await mutualWar(a, b, guilds.ga, guilds.gb);
  });
  const lost = war ? 0 : lostPkField(PK_NEUTRAL);
  const minus = r.textsA.some((t) => /Pontos Caos atual/i.test(t));
  const crit = {
    morreu: r.killed,
    guerraAtiva: !war || (guilds.war?.wa?.war === guilds.gb && guilds.war?.wb?.war === guilds.ga),
    cpDoMatador: Number(r.a.pk_point) === PK_NEUTRAL + lost,
    avisoMatador: war ? !minus : minus,
  };
  return {
    pass: Object.values(crit).every(Boolean),
    evidence: { crit, guilds, ...r },
    note: `${r.t}: A=${guilds.ga} B=${guilds.gb}${war ? ` em guerra (WarInfo A ${guilds.war?.wa?.war ?? '—'}, B ${guilds.war?.wb?.war ?? '—'})` : ' sem guerra'}; ` +
      `esperado (legado, MobKilled.cpp:3113-3125, :3316) CP de A ${PK_NEUTRAL} → ${PK_NEUTRAL + lost}${war ? ' (AtWar: sem perda e sem aviso)' : ' e "_DD_PKPointMinus"'}. ` +
      `Visto: CP de A ${r.a.pk_point}, CP de B ${r.b.pk_point}, EXP de B ${r.expBefore} → ${r.b.exp}; ${JSON.stringify(crit)}; textos A ${JSON.stringify(r.textsA)}; textos B ${JSON.stringify(r.textsB)}`,
  };
};

const quest: QuestSpec = {
  id: '27',
  name: 'Guerra, aliança e gestão de guilda',
  cases: [
    {
      id: 'GU-01', title: '/expulsar <membro>: o legado faz o próprio líder sair', type: 'borda',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { member } = await guildOfTwo(ctx);
        say(ctx.c, 'expulsar', member.name);
        await sleep(3000);
        await ctx.relog();
        const leader = await rowOf(ctx);
        const target = await rowOf(ctx, member.name);
        member.c.close();
        // legado (ramo "sair"/"expulsar"): quem manda sai; o alvo continua na guilda
        return { pass: leader.guild === 0 && leader.level === 0 && target.guild !== 0, evidence: { leader, target },
          note: `líder guild=${leader.guild}/${leader.level}, membro guild=${target.guild}/${target.level} (legado: o líder sai e o membro fica)` };
      },
    } satisfies QuestCase,
    {
      id: 'GU-02', title: '/sair como membro', type: 'feliz',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { member } = await guildOfTwo(ctx);
        say(member.c, 'sair');
        await sleep(3000);
        const seenByLeader = ctx.c.mobs.get(member.c.self!.clientId);
        const leaderSees = { guild: seenByLeader?.guild, level: seenByLeader?.guildLevel };
        member.c.close();
        await sleep(2000);
        const target = await rowOf(ctx, member.name);
        const leader = await rowOf(ctx);
        return { pass: target.guild === 0 && target.level === 0 && leader.guild !== 0 && leaderSees.guild === 0,
          evidence: { target, leader, leaderSees },
          note: `membro no banco guild=${target.guild}/${target.level}; o líder o viu com guild=${leaderSees.guild ?? 'sem CreateMob'}; líder guild=${leader.guild}` };
      },
    } satisfies QuestCase,
    {
      id: 'GU-03', title: '/sair como líder: sai sem trava e a guilda fica sem líder', type: 'borda',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { member } = await guildOfTwo(ctx);
        say(ctx.c, 'sair');
        await sleep(3000);
        await ctx.relog();
        const leader = await rowOf(ctx);
        const target = await rowOf(ctx, member.name);
        member.c.close();
        return { pass: leader.guild === 0 && leader.level === 0 && target.guild !== 0 && target.level === 0, evidence: { leader, target },
          note: `líder guild=${leader.guild}/${leader.level}; o membro continua com guild=${target.guild}/${target.level}` };
      },
    } satisfies QuestCase,
    {
      id: 'GU-04', title: '/handover: o alvo vira líder e o líder vira membro', type: 'feliz',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { member, guild } = await guildOfTwo(ctx);
        say(ctx.c, 'handover', member.name);
        await sleep(3000);
        member.c.close();
        await sleep(2000);
        await ctx.relog();
        const leader = await rowOf(ctx);
        const target = await rowOf(ctx, member.name);
        const fame = await ctx.query(async (db) => (await db.guildById(guild))?.fame);
        return { pass: target.guild === guild && target.level === 9 && leader.guild === guild && leader.level === 0, evidence: { leader, target, fame },
          note: `líder agora guild=${leader.guild}/${leader.level}; alvo guild=${target.guild}/${target.level}; fama da guilda no banco ${fame} (legado zera a fama; a guilda nasce com 0, então não distingue)` };
      },
    } satisfies QuestCase,
    {
      id: 'GU-05a', title: '/handover para jogador online de fora da guilda é ignorado', type: 'controle',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        await guildOfTwo(ctx).then((g) => g.member.c.close());
        const outsider = await secondChar(ctx, seedMember);
        const since = ctx.c.mark;
        say(ctx.c, 'handover', outsider.name);
        await sleep(3000);
        const texts = ctx.c.framesSince(since).filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body));
        outsider.c.close();
        await sleep(2000);
        await ctx.relog();
        const leader = await rowOf(ctx);
        const target = await rowOf(ctx, outsider.name);
        return { pass: leader.level === 9 && target.guild === 0 && texts.length === 0, evidence: { leader, target, texts }, note: `líder ${leader.guild}/${leader.level}; alvo ${target.guild}/${target.level}; textos ${JSON.stringify(texts)}` };
      },
    } satisfies QuestCase,
    {
      id: 'GU-05b', title: '/handover para nome que não está conectado', type: 'controle',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        await guildOfTwo(ctx).then((g) => g.member.c.close());
        await sleep(5000); // o logout do membro também gera avisos para o líder
        const since = ctx.c.mark;
        say(ctx.c, 'handover', 'NaoExisteX');
        await sleep(3000);
        const texts = ctx.c.framesSince(since).filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body));
        const notices = ctx.c.framesSince(since).filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body));
        await ctx.relog();
        const leader = await rowOf(ctx);
        // legado: SendClientMessage (texto de chat); o Go manda o aviso como BoxOk (NoticeNotConnected). Passa só com o texto do legado.
        return { pass: leader.level === 9 && texts.some((t) => /conectad/i.test(t)), evidence: { leader, texts, notices },
          note: `líder ${leader.guild}/${leader.level}; textos ${JSON.stringify(texts)}; BoxOk ${JSON.stringify(notices)} (legado: texto "O jogador não está conectado.")` };
      },
    } satisfies QuestCase,
    {
      id: 'GW-09', title: '/fimguerra sem capa no Equip[15]: ignorado', type: 'borda',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        await guildOfTwo(ctx).then((g) => g.member.c.close());
        await sleep(5000); // o logout do membro também gera avisos para o líder
        const since = ctx.c.mark;
        say(ctx.c, 'fimguerra');
        await sleep(3000);
        const fr = ctx.c.framesSince(since).filter((f) => new Set<number>([Op.MessagePanel, Op.MessageChat, Op.MessageBoxOk]).has(f.header.type));
        const texts = fr.filter((f) => f.header.type !== Op.MessageBoxOk).map((f) => P.parseText(f.body));
        const notices = fr.filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body));
        return { pass: texts.length === 0 && notices.length === 0, evidence: { texts, notices }, note: `textos ${JSON.stringify(texts)}; BoxOk ${JSON.stringify(notices)} (legado: ignora em silêncio)` };
      },
    } satisfies QuestCase,
    {
      id: 'GW-10', title: '/fimguerra com capa numa guilda criada pelo /create (com nome): não dá "só guildas com nomes"', type: 'controle',
      seed: async (db, ch) => { await seedLeader(db, ch); await db.putItem(ch, 'equip', 15, { index: 4006 }); },
      run: async (ctx): Promise<CaseResult> => {
        await guildOfTwo(ctx).then((g) => g.member.c.close());
        await sleep(5000); // o logout do membro também gera avisos para o líder
        await sleep(5000); // o logout do membro também gera avisos para o líder
        const since = ctx.c.mark;
        say(ctx.c, 'fimguerra');
        await sleep(3000);
        const texts = ctx.c.framesSince(since).filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body));
        // legado: a guilda criada tem nome (g_pGuildName) e o comando segue para o banco sem aviso
        const notices = ctx.c.framesSince(since).filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body));
        const named = !texts.some((t) => /somente para guildas com nomes/i.test(t));
        // sem guerra o efeito não aparece; o que dá para ver é que o comando é reconhecido (nenhum BoxOk de "jogador não conectado")
        return { pass: named && notices.length === 0, evidence: { texts, notices }, note: `textos ${JSON.stringify(texts)}; BoxOk ${JSON.stringify(notices)} (legado: o comando é aceito, sem aviso)` };
      },
    } satisfies QuestCase,
    {
      id: 'GW-01', title: 'Líder A declara guerra a B: aviso "declarou guerra" para as duas guildas', type: 'feliz',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { b, ga, gb } = await twoLeaders(ctx);
        try {
          const sa = ctx.c.mark, sb = b.c.mark;
          ctx.c.send(Op.War, P.standardParm2(ga, gb));
          await sleep(5000);
          const ta = textsSince(ctx.c, sa), tb = textsSince(b.c, sb);
          const re = /declarou guerra/i;
          const pass = ta.some((t) => re.test(t)) && tb.some((t) => re.test(t));
          const typesOf = (c: typeof ctx.c, m: number) => [...new Set(c.framesSince(m).map((f) => `0x${f.header.type.toString(16)}`))];
          const fa = typesOf(ctx.c, sa), fb = typesOf(b.c, sb);
          return { pass, evidence: { ga, gb, ta, tb, fa, fb },
            note: `A=${ga} B=${gb}; avisos em A ${JSON.stringify(ta)}; em B ${JSON.stringify(tb)}; frames A ${fa.join(' ')} B ${fb.join(' ')} (legado Server.cpp:8594: _SS_War_Declared "Guilda %s declarou guerra para a Guilda %s." para as duas guildas)` };
        } finally { b.c.close(); }
      },
    },
    {
      id: 'AL-01', title: 'Líder A (sem aliado) pede aliança a B: aviso global "solicitou aliança"', type: 'feliz',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { b, ga, gb } = await twoLeaders(ctx);
        try {
          const sa = ctx.c.mark, sb = b.c.mark;
          ctx.c.send(Op.GuildAlly, P.standardParm2(ga, gb));
          await sleep(5000);
          const ta = textsSince(ctx.c, sa), tb = textsSince(b.c, sb);
          const re = /solicitou alian/i;
          const pass = ta.some((t) => re.test(t)) && tb.some((t) => re.test(t));
          const typesOf = (c: typeof ctx.c, m: number) => [...new Set(c.framesSince(m).map((f) => `0x${f.header.type.toString(16)}`))];
          return { pass, evidence: { ga, gb, ta, tb, fa: typesOf(ctx.c, sa), fb: typesOf(b.c, sb) },
            note: `A=${ga} B=${gb}; avisos em A ${JSON.stringify(ta)}; em B ${JSON.stringify(tb)}; frames A ${typesOf(ctx.c, sa).join(' ')} B ${typesOf(b.c, sb).join(' ')} (legado Server.cpp:8664: _SS_Ally_Declared "Guilda %s solicitou aliança com Guilda %s." via SendNotice global)` };
        } finally { b.c.close(); }
      },
    },
    {
      id: 'GW-07', title: 'Membro comum envia MSG_War: descarte silencioso', type: 'controle',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { b, ga, gb } = await twoLeaders(ctx);
        try {
          // o membro é um terceiro personagem recrutado em A
          const m = await secondChar(ctx, seedMember);
          await sleep(1500);
          const inv = await inviteToGuild(ctx.c, m.c, ctx.log);
          if (!inv.applied) throw new Error('o recrutamento não aplicou a guilda no membro');
          try {
            const sa = ctx.c.mark, sb = b.c.mark, sm = m.c.mark;
            m.c.send(Op.War, P.standardParm2(ga, gb));
            await sleep(5000);
            const all = [...textsSince(ctx.c, sa), ...textsSince(b.c, sb), ...textsSince(m.c, sm)];
            const pass = !all.some((t) => /guerra/i.test(t));
            return { pass, evidence: { ga, gb, all }, note: `membro de A enviou War(A,B): textos ${JSON.stringify(all)} (legado: GuildLevel != 9 → retorno sem aviso)` };
          } finally { m.c.close(); }
        } finally { b.c.close(); }
      },
    },
    {
      id: 'AL-02', title: 'A aliado de B pede aliança a C: cancela B e não alia com C', type: 'borda',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { b, c, ga, gb, gc } = await threeLeaders(ctx);
        try {
          ctx.c.send(Op.GuildAlly, P.standardParm2(ga, gb));
          await sleep(4000);
          const s0 = ctx.c.mark;
          ctx.c.send(Op.GuildAlly, P.standardParm2(ga, gc));
          await sleep(5000);
          const wi = lastWarInfo(ctx.c, s0);
          const texts = textsSince(ctx.c, s0);
          const pass = wi?.ally === 0;
          return { pass, evidence: { ga, gb, gc, wi, texts },
            note: `A=${ga} B=${gb} C=${gc}; depois de A→C o WarInfo de A diz aliança=${wi?.ally ?? 'sem WarInfo'} (legado: DoAlly cancela B → 0, não alia com C; Server.cpp:8671-8680); textos ${JSON.stringify(texts)}` };
        } finally { b.c.close(); c.c.close(); }
      },
    },
    {
      id: 'GW-08', title: 'A em guerra com B declara guerra a C: estado inalterado', type: 'borda',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { b, c, ga, gb, gc } = await threeLeaders(ctx);
        try {
          ctx.c.send(Op.War, P.standardParm2(ga, gb));
          await sleep(4000);
          const s0 = ctx.c.mark;
          ctx.c.send(Op.War, P.standardParm2(ga, gc));
          await sleep(5000);
          const wi = lastWarInfo(ctx.c, s0);
          const pass = wi === undefined || wi.war === gb;
          return { pass, evidence: { ga, gb, gc, wi },
            note: `A=${ga} B=${gb} C=${gc}; depois de War(A,C) o WarInfo de A diz guerra=${wi?.war ?? 'sem WarInfo novo'} (legado: já em guerra com B → estado inalterado, não troca para C)` };
        } finally { b.c.close(); c.c.close(); }
      },
    },
    {
      id: 'GW-02', title: 'B aceita a guerra de A: "aceitou o desafio" e WarInfo com a inimiga nas duas guildas', type: 'feliz',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { b, ga, gb } = await twoLeaders(ctx);
        try {
          const w = await mutualWar(ctx.c, b.c, ga, gb);
          const pass = w.ta.some((t) => WAR_STARTED.test(t)) && w.tb.some((t) => WAR_STARTED.test(t)) && w.wa?.war === gb && w.wb?.war === ga;
          return { pass, evidence: { ga, gb, ...w },
            note: `A=${ga} B=${gb}; depois de War(B,A): textos A ${JSON.stringify(w.ta)}, B ${JSON.stringify(w.tb)}; WarInfo A guerra=${w.wa?.war ?? 'nenhum'}, B guerra=${w.wb?.war ?? 'nenhum'} (legado Server.cpp:8575-8587: _SS_War_Started global e SendWarInfo às duas guildas, Parm1 = inimiga)` };
        } finally { b.c.close(); }
      },
    },
    {
      id: 'GW-05', title: 'Guerra ativa: líder A com capa manda /fimguerra; cancela dos dois lados', type: 'feliz',
      seed: seedLeaderCape,
      run: async (ctx): Promise<CaseResult> => {
        const { b, ga, gb } = await twoLeaders(ctx);
        try {
          const w = await mutualWar(ctx.c, b.c, ga, gb);
          const [ra, rb] = await sayAndWatch(ctx.c, 'fimguerra', [ctx.c, b.c]);
          const pass = w.wa?.war === gb && ra.texts.some((t) => WAR_CANCELED.test(t)) && rb.texts.some((t) => WAR_CANCELED.test(t)) && ra.wi?.war === 0 && rb.wi?.war === 0;
          return { pass, evidence: { ga, gb, war: w, ra, rb },
            note: `A=${ga} B=${gb}; guerra antes: WarInfo A ${w.wa?.war ?? '—'}; depois do /fimguerra: textos A ${JSON.stringify(ra.texts)}, B ${JSON.stringify(rb.texts)}; WarInfo A ${ra.wi?.war ?? 'nenhum'}, B ${rb.wi?.war ?? 'nenhum'} (legado Server.cpp:8603-8622: _SS_War_Canceled às duas guildas, os dois lados zerados e WarInfo para os membros)` };
        } finally { b.c.close(); }
      },
    },
    {
      id: 'GW-06', title: 'Só A declarou: /fimguerra em A cancela a declaração (só A zerado)', type: 'borda',
      seed: seedLeaderCape,
      run: async (ctx): Promise<CaseResult> => {
        const { b, ga, gb } = await twoLeaders(ctx);
        try {
          ctx.c.send(Op.War, P.standardParm2(ga, gb));
          await sleep(3000);
          const [ra, rb] = await sayAndWatch(ctx.c, 'fimguerra', [ctx.c, b.c]);
          // só A foi zerado: uma nova declaração de A volta a ser aceita como declaração unilateral
          const s2 = b.c.mark;
          ctx.c.send(Op.War, P.standardParm2(ga, gb));
          await sleep(3000);
          const again = textsSince(b.c, s2);
          const pass = ra.texts.some((t) => WAR_DECLARE_CANCELED.test(t)) && rb.texts.some((t) => WAR_DECLARE_CANCELED.test(t)) && again.some((t) => WAR_DECLARED.test(t));
          return { pass, evidence: { ga, gb, ra, rb, again },
            note: `A=${ga} B=${gb}; /fimguerra com só A declarado: textos A ${JSON.stringify(ra.texts)}, B ${JSON.stringify(rb.texts)}; nova declaração de A depois: B viu ${JSON.stringify(again)} (legado Server.cpp:8615-8622: _SS_War_declare_canceled às duas guildas e só g_pGuildWar[A] zerado)` };
        } finally { b.c.close(); }
      },
    },
    {
      id: 'GW-11', title: 'Sub-líder com capa manda /fimguerra com guerra ativa: cancela (o legado aceita GuildLevel ≠ 0)', type: 'borda',
      seed: seedLeader,
      timeoutMs: 15 * 60_000,
      run: async (ctx): Promise<CaseResult> => {
        const created = await createGuild(ctx.c, guildName(), ctx.log);
        if (!created.applied) throw new Error('o /create não aplicou a guilda em A');
        const ga = ctx.c.self!.guild ?? 0;
        const m = await secondChar(ctx, async (db, ch) => { await seedMember(db, ch); await db.putItem(ch, 'equip', 15, { index: CAPE }); });
        const b = await secondChar(ctx, seedLeader);
        try {
          await sleep(1500);
          const inv = await inviteToGuild(ctx.c, m.c, ctx.log);
          if (!inv.applied) throw new Error('o recrutamento não aplicou a guilda no membro');
          const sub = await promoteSub(ctx.c, m.c, ctx.log);
          if (!sub.applied) throw new Error(`o /subcreate não promoveu o membro (aviso ${sub.notice ?? 'nenhum'})`);
          const bg = await createGuild(b.c, guildName(), ctx.log);
          if (!bg.applied) throw new Error('o /create não aplicou a guilda em B');
          const gb = b.c.self!.guild ?? 0;
          const w = await mutualWar(ctx.c, b.c, ga, gb);
          const [rm, rb] = await sayAndWatch(m.c, 'fimguerra', [m.c, b.c]);
          const pass = w.wa?.war === gb && rm.texts.some((t) => WAR_CANCELED.test(t)) && rb.texts.some((t) => WAR_CANCELED.test(t)) && rm.wi?.war === 0;
          return { pass, evidence: { ga, gb, sub: sub.tag, war: w, rm, rb },
            note: `A=${ga} B=${gb}; sub-líder nível ${sub.tag?.guildLevel}; guerra antes: WarInfo A ${w.wa?.war ?? '—'}; depois do /fimguerra do sub-líder: textos sub ${JSON.stringify(rm.texts)}, B ${JSON.stringify(rb.texts)}; WarInfo sub ${rm.wi?.war ?? 'nenhum'} (legado _MSG_MessageWhisper.cpp:1232: qualquer GuildLevel ≠ 0 com capa cancela)` };
        } finally { m.c.close(); b.c.close(); }
      },
    },
    {
      id: 'AL-03', title: 'A aliado de B: /fimirma desfaz a aliança', type: 'feliz',
      seed: seedLeaderCape,
      run: async (ctx): Promise<CaseResult> => {
        const { b, ga, gb } = await twoLeaders(ctx);
        try {
          const s0 = ctx.c.mark;
          ctx.c.send(Op.GuildAlly, P.standardParm2(ga, gb));
          await sleep(4000);
          const before = lastWarInfo(ctx.c, s0);
          const [ra, rb] = await sayAndWatch(ctx.c, 'fimirma', [ctx.c, b.c]);
          const pass = before?.ally === gb && ra.texts.some((t) => ALLY_CANCELED.test(t)) && rb.texts.some((t) => ALLY_CANCELED.test(t)) && ra.wi?.ally === 0;
          return { pass, evidence: { ga, gb, before, ra, rb },
            note: `A=${ga} B=${gb}; aliança antes: ${before?.ally ?? 'sem WarInfo'}; depois do /fimirma: textos A ${JSON.stringify(ra.texts)}, B ${JSON.stringify(rb.texts)}; WarInfo A aliança=${ra.wi?.ally ?? 'nenhum'} (legado Server.cpp:8671-8689: _SS_Ally_Canceled global, g_pGuildAlly[A] = 0 e WarInfo para A)` };
        } finally { b.c.close(); }
      },
    },
    {
      id: 'GU-07', title: '/summonguild do líder numa vila traz o membro online', type: 'feliz',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { member } = await guildOfTwo(ctx);
        try {
          // o membro (Clan 7, cidadão) sai de Armia pelo /kingdom: (1690,1618), fora de qualquer vila
          const s0 = member.c.mark;
          say(member.c, 'kingdom');
          await member.c.waitFor((f) => isSelfTeleport(member.c, f), { timeoutMs: 6000, since: s0, what: 'teleporte do /kingdom' }).catch(() => undefined);
          await sleep(1500);
          const away = { x: member.c.self!.x, y: member.c.self!.y };
          const L = { x: ctx.c.self!.x, y: ctx.c.self!.y };
          const s1 = member.c.mark;
          say(ctx.c, 'summonguild');
          let moved = true;
          await member.c.waitFor((f) => isSelfTeleport(member.c, f), { timeoutMs: 6000, since: s1, what: 'teleporte do /summonguild' }).catch(() => { moved = false; });
          await sleep(1500);
          const at = { x: member.c.self!.x, y: member.c.self!.y };
          const pass = dist(away.x, away.y, L.x, L.y) > 50 && moved && dist(at.x, at.y, L.x, L.y) <= 4;
          return { pass, evidence: { leader: L, away, at, moved },
            note: `líder em ${L.x},${L.y}; membro em ${away.x},${away.y} → ${moved ? 'teleportado' : 'sem teleporte'} para ${at.x},${at.y} (legado SummonGuild2, Server.cpp:6174: DoTeleport para a posição do líder)` };
        } finally { member.c.close(); }
      },
    },
    {
      id: 'GU-07b', title: '/summonguild de um membro comum (GuildLevel 0): "Uso restrito ao Mestre de Guilda."', type: 'controle',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { member } = await guildOfTwo(ctx);
        try {
          const [r] = await sayAndWatch(member.c, 'summonguild', [member.c]);
          const pass = r.texts.some((t) => /restrito ao Mestre de Guilda/i.test(t));
          return { pass, evidence: { texts: r.texts }, note: `textos do membro ${JSON.stringify(r.texts)} (legado _MSG_MessageWhisper.cpp:910-914: GuildLevel <= 0 → _NN_Only_Guild_Master_Can "Uso restrito ao Mestre de Guilda.")` };
        } finally { member.c.close(); }
      },
    },
    {
      id: 'GU-07c', title: '/summonguild do líder fora de vila: "Não está disponível nesta área."', type: 'controle',
      seed: seedLeader,
      run: async (ctx): Promise<CaseResult> => {
        const { member } = await guildOfTwo(ctx);
        try {
          const s0 = ctx.c.mark;
          say(ctx.c, 'kingdom'); // Clan 7 → (1690,1618), fora de vila
          await ctx.c.waitFor((f) => isSelfTeleport(ctx.c, f), { timeoutMs: 6000, since: s0, what: 'teleporte do /kingdom' }).catch(() => undefined);
          await sleep(1500);
          const L = { x: ctx.c.self!.x, y: ctx.c.self!.y };
          const m0 = { x: member.c.self!.x, y: member.c.self!.y };
          const [r] = await sayAndWatch(ctx.c, 'summonguild', [ctx.c]);
          const m1 = { x: member.c.self!.x, y: member.c.self!.y };
          const pass = r.texts.some((t) => /dispon.vel nesta .rea/i.test(t)) && m0.x === m1.x && m0.y === m1.y;
          return { pass, evidence: { leader: L, m0, m1, texts: r.texts },
            note: `líder em ${L.x},${L.y}; textos ${JSON.stringify(r.texts)}; membro ${m0.x},${m0.y} → ${m1.x},${m1.y} (legado _MSG_MessageWhisper.cpp:918-922: fora de vila → _NN_Cant_Use_That_Here "Não está disponível nesta área.")` };
        } finally { member.c.close(); }
      },
    },
    {
      id: 'GW-03', title: 'Guerra A↔B ativa: A mata B no campo e não perde CP (AtWar)', type: 'feliz',
      seed: attackerSeed({ coin: 300 * M, clan: CLAN, citizen: 1 }),
      run: pvpWithGuilds(true),
    },
    {
      id: 'GW-04', title: 'Guildas sem guerra: A mata B no campo e perde 9 de CP', type: 'controle',
      seed: attackerSeed({ coin: 300 * M, clan: CLAN, citizen: 1 }),
      run: pvpWithGuilds(false),
    },
  ],
};

export default quest;
