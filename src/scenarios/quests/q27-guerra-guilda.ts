// Quest 27 — gestão de guilda, guerra e aliança (docs/quests/27-guerra-guilda.md). Rodada atual: saída e expulsão (GU-01..03).
//
// Cada caso é um personagem novo (líder, Clan 7, cidadão, 300M) que cria a guilda pelo chat e recruta um segundo personagem
// (conta nova, 10M) com o _MSG_InviteGuild; depois o bot manda o comando e confere guild_id/guild_level no banco depois do relog.
// O legado trata "sair", "expulsar" e "abandonar" no MESMO ramo (_MSG_MessageWhisper.cpp:396): quem manda o comando sai da guilda,
// mesmo com "/expulsar <nome>"; o ramo da linha 1198 é inalcançável.
import { createGuild, inviteToGuild } from '../../bot/guild.ts';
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
  ],
};

export default quest;
