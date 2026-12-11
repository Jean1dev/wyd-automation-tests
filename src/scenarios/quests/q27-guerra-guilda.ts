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
  ],
};

export default quest;
