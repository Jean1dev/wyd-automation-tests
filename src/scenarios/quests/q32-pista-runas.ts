// Quest 32 — Pista de Runas (docs/quests/32-pista-runas.md). Rodada atual: a inscrição pelo Uxmal (PR-01, PR-02, PR-03).
//
// O Uxmal (NPCGener (3293,1693), Merchant 72) fica no continente do Deserto. O bot chega com o ponto salvo (save_x/save_y) ao lado
// dele e o Pergaminho_do_Teleporte (699), como no Urnammu (quest 14). A inscrição depende do minuto do relógio do SERVIDOR
// (_MSG_Quest.cpp UXMAL): minutos 0–15, 20–35 e 40–55 → _NN_Night_Already; 16–19, 36–39 e 56–59 abrem a inscrição. Cada caso espera
// o minuto certo (UTC; o Railway roda em UTC, e fusos de hora cheia não mudam o minuto) ANTES de entrar no mundo.
import type { GameClient } from '../../client/GameClient.ts';
import { type NpcSpec, type QuestTalk, talkQuest } from '../../bot/npc.ts';
import { fight } from '../../bot/combat.ts';
import { isSelfTeleport, walkTo } from '../../bot/movement.ts';
import { sleep } from '../../bot/util.ts';
import { CLASS_MASTER, type Db } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { carryOf, makeParty, secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, QuestSpec } from './runner.ts';

const UXMAL: NpcSpec = { name: 'Uxmal', merchant: 72, pos: { x: 3293, y: 1693 }, stand: { x: 3291, y: 1695 } };
const SAVE = { x: 3291, y: 1695 };
const TICKET = 5134;
const SCROLL = 699;
const TICKET_SLOT = 20;
const SCROLL_SLOT = 21;

/** Minuto em que a inscrição está aberta (16–19, 36–39, 56–59). */
const open = (m: number) => (m >= 16 && m <= 19) || (m >= 36 && m <= 39) || (m >= 56 && m <= 59);
const closed = (m: number) => !open(m);

/** Espera o minuto UTC que o caso pede (até 16 min); devolve o minuto em que seguiu. */
async function waitMinute(want: (m: number) => boolean): Promise<number> {
  for (;;) {
    const m = new Date().getUTCMinutes();
    if (want(m)) return m;
    await sleep(15_000);
  }
}

const seedChar = (withTicket: boolean, wantOpen: boolean, tickets = 1, ticketSanc = 0) => async (db: Db, ch: string) => {
  // o minuto vale na hora do clique: abertura só nos 2 primeiros minutos da janela, para sobrar tempo
  await waitMinute((m) => (wantOpen ? open(m) && [16, 17, 36, 37, 56, 57].includes(m) : closed(m) && m % 20 < 14));
  await db.setCharacter(ch, { level: 99, exp: 0, class_master: CLASS_MASTER.MORTAL, hp: 3000, max_hp: 3000, save_x: SAVE.x, save_y: SAVE.y });
  if (withTicket) for (let i = 0; i < tickets; i++) await db.putItem(ch, 'carry', TICKET_SLOT + (i ? 2 : 0), { index: TICKET, ...(ticketSanc ? { eff: [[43, ticketSanc]] as [number, number][] } : {}) });
  await db.putItem(ch, 'carry', SCROLL_SLOT, { index: SCROLL });
};

async function talkUxmal(ctx: CaseCtx, who: GameClient = ctx.c) {
  const c: GameClient = who;
  const since = c.mark;
  c.send(Op.UseItem, P.useItem(SCROLL_SLOT, c.self!.x, c.self!.y));
  await c.waitFor((f) => isSelfTeleport(c, f), { timeoutMs: 8000, since, what: 'teleporte do pergaminho' });
  await sleep(1500);
  const before = carryOf(c).filter((x) => x.index === TICKET).length;
  const minute = new Date().getUTCMinutes();
  const talk: QuestTalk = await talkQuest(c, ctx.log, UXMAL, 4000);
  await sleep(1000);
  const after = carryOf(c).filter((x) => x.index === TICKET).length;
  return { talk, before, after, minute, pos: { x: c.self!.x, y: c.self!.y } };
}

/** Dois líderes de enchimento (sanc 0) lotam a sala 0 e o runner tenta se inscrever com o 5134 de `sanc`. */
const salaCheia = (sanc: number, want: 'limited' | 'registered') => async (ctx: CaseCtx): Promise<CaseResult> => {
  const fillers: GameClient[] = [];
  try {
    const seeds = async (db: Db, n: string) => {
      await db.setCharacter(n, { level: 99, exp: 0, class_master: CLASS_MASTER.MORTAL, hp: 3000, max_hp: 3000, save_x: SAVE.x, save_y: SAVE.y });
      await db.putItem(n, 'carry', TICKET_SLOT, { index: TICKET });
      await db.putItem(n, 'carry', SCROLL_SLOT, { index: SCROLL });
    };
    const regs = [];
    for (let i = 0; i < 2; i++) {
      const f = await secondChar(ctx, seeds);
      fillers.push(f.c);
      const r = await talkUxmal(ctx, f.c);
      regs.push({ minute: r.minute, said: r.talk.texts, before: r.before, after: r.after });
    }
    const r = await talkUxmal(ctx);
    const limited = said(r.talk, /muitos jogadores/i), registered = said(r.talk, /Entrada registrada/);
    // a sala 0 fica lotada se os dois enchimentos entram ou se já estava cheia de um caso anterior (aviso de lotação)
    const filled = regs.every((x) => x.said.some((t) => /Entrada registrada|muitos jogadores/i.test(t)));
    const pass = filled && (want === 'limited' ? limited && r.after === 1 : registered && r.after === 0);
    return { pass, evidence: { sanc, regs, runner: r },
      note: `enchimento: ${JSON.stringify(regs.map((x) => `${x.minute}: ${x.said.join('|')}`))}; runner (5134 sanc ${sanc}): ${note(r)}; 5134 ${r.before}→${r.after} (legado: ${want === 'limited' ? '_NN_Night_Limited "Há muitos jogadores." e o item fica' : 'sala 6, registra e consome o item'})` };
  } finally { for (const f of fillers) f.close(); }
};

const said = (t: QuestTalk, re: RegExp) => t.texts.some((x) => re.test(x));
const note = (r: Awaited<ReturnType<typeof talkUxmal>>) => `minuto UTC ${r.minute}; Uxmal id ${r.talk.npcId}: ${r.talk.texts.map((x) => `"${x}"`).join(' | ') || 'sem resposta'}; 5134 ${r.before}→${r.after}`;

const quest: QuestSpec = {
  id: '32',
  name: 'Pista de Runas (inscrição pelo Uxmal)',
  cases: [
    {
      id: 'PR-01', title: 'Inscrição aberta: consome o 5134 e registra', type: 'feliz', timeoutMs: 30 * 60_000,
      seed: seedChar(true, true),
      run: async (ctx): Promise<CaseResult> => {
        const r = await talkUxmal(ctx);
        return { pass: r.before === 1 && r.after === 0 && said(r.talk, /Entrada registrada/), evidence: r, note: note(r) };
      },
    },
    {
      id: 'PR-02', title: 'Com o 5134, fora da janela de inscrição', type: 'controle', timeoutMs: 30 * 60_000,
      seed: seedChar(true, false),
      run: async (ctx): Promise<CaseResult> => {
        const r = await talkUxmal(ctx);
        return { pass: r.before === 1 && r.after === 1 && said(r.talk, /Quest em progresso/), evidence: r, note: note(r) };
      },
    },
    {
      id: 'PR-03', title: 'Sem o 5134, na janela de inscrição', type: 'controle', timeoutMs: 30 * 60_000,
      seed: seedChar(false, true),
      run: async (ctx): Promise<CaseResult> => {
        const r = await talkUxmal(ctx);
        return { pass: r.before === 0 && said(r.talk, /deve trazer o item/), evidence: r, note: note(r) };
      },
    },
    {
      id: 'PR-04', title: 'Membro (não líder) não inscreve: Uxmal responde só ao líder', type: 'controle', timeoutMs: 30 * 60_000,
      seed: seedChar(true, true),
      run: async (ctx): Promise<CaseResult> => {
        // o líder é uma conta nova em Armia; o bot do runner entra no grupo e só então vai ao Uxmal
        const leader = await secondChar(ctx, async (db, n) => db.setCharacter(n, { level: 99, hp: 3000, max_hp: 3000 }));
        try {
          const party = await makeParty(leader.c, ctx.c);
          const r = await talkUxmal(ctx);
          const pass = party.formed && r.before === 1 && r.after === 1 && said(r.talk, /restrito ao l[ií]der/i);
          return { pass, evidence: { party, ...r },
            note: `grupo formado=${party.formed}; ${note(r)}; 5134 ${r.before}→${r.after} (legado: _NN_Party_Leader_Only "Uso restrito ao líder do grupo." e o item fica)` };
        } finally { leader.c.close(); }
      },
    },
    {
      id: 'PR-06', title: 'Sala 0 com 2 líderes inscritos: o 3º recebe "Há muitos jogadores" e mantém o 5134', type: 'borda', timeoutMs: 30 * 60_000,
      seed: seedChar(true, true),
      run: salaCheia(0, 'limited'),
    },
    {
      id: 'PR-07', title: '5134 com sanc ≥ 7 vai para a sala 6: inscreve mesmo com a sala 0 cheia', type: 'borda', timeoutMs: 30 * 60_000,
      seed: seedChar(true, true, 1, 7),
      run: salaCheia(7, 'registered'),
    },
    {
      id: 'PR-08', title: 'Inscrito e no bloco (25,13) às :20:00: teleporta para PistaPos[sala 0][grupo 1] = (3350,1622)', type: 'feliz', timeoutMs: 30 * 60_000,
      seed: seedChar(true, true),
      run: async (ctx): Promise<CaseResult> => {
        const r = await talkUxmal(ctx);
        if (!(r.before === 1 && r.after === 0 && said(r.talk, /Entrada registrada/))) return { pass: false, evidence: r, note: `não inscreveu: ${note(r)}` };
        const since = ctx.c.mark;
        await waitMinute((m) => m % 20 === 0 || m % 20 === 1);
        let moved = true;
        try { await ctx.c.waitFor((f) => isSelfTeleport(ctx.c, f), { timeoutMs: 20_000, since, what: 'teleporte às :20' }); } catch { moved = false; }
        const pos = { x: ctx.c.self!.x, y: ctx.c.self!.y };
        const near = Math.abs(pos.x - 3350) <= 3 && Math.abs(pos.y - 1622) <= 3;
        return { pass: moved && near, evidence: { ...r, moved, pos }, note: `inscrito às :${r.minute}; teleporte=${moved}; posição ${pos.x},${pos.y} (legado: 3350,1622)` };
      },
    },
    {
      id: 'PR-10', title: 'Dentro da Pista às :15/:35/:55: teleporta para (3294,1701)', type: 'feliz', timeoutMs: 30 * 60_000,
      seed: seedChar(true, true),
      run: async (ctx): Promise<CaseResult> => {
        const r = await talkUxmal(ctx);
        if (!(r.before === 1 && r.after === 0 && said(r.talk, /Entrada registrada/))) return { pass: false, evidence: r, note: `não inscreveu: ${note(r)}` };
        let since = ctx.c.mark;
        await waitMinute((m) => m % 20 === 0 || m % 20 === 1);
        try { await ctx.c.waitFor((f) => isSelfTeleport(ctx.c, f), { timeoutMs: 20_000, since, what: 'entrada na Pista' }); } catch { /* segue: a conferência abaixo decide */ }
        const dentro = { x: ctx.c.self!.x, y: ctx.c.self!.y };
        since = ctx.c.mark;
        await waitMinute((m) => m % 20 === 15 || m % 20 === 16);
        let moved = true;
        try { await ctx.c.waitFor((f) => isSelfTeleport(ctx.c, f), { timeoutMs: 20_000, since, what: 'saída da Pista' }); } catch { moved = false; }
        const pos = { x: ctx.c.self!.x, y: ctx.c.self!.y };
        const near = Math.abs(pos.x - 3294) <= 3 && Math.abs(pos.y - 1701) <= 3;
        return { pass: moved && near, evidence: { ...r, dentro, moved, pos }, note: `dentro em ${dentro.x},${dentro.y}; saída teleporte=${moved}; posição ${pos.x},${pos.y} (legado: 3294,1701)` };
      },
    },
    {
      id: 'PR-12', title: 'Inscrito que desloga e volta antes das :20: não teleporta (o líder registrado deixou de bater)', type: 'borda', timeoutMs: 30 * 60_000,
      seed: seedChar(true, true),
      run: async (ctx): Promise<CaseResult> => {
        const r = await talkUxmal(ctx);
        if (!(r.before === 1 && r.after === 0 && said(r.talk, /Entrada registrada/))) return { pass: false, evidence: r, note: `não inscreveu: ${note(r)}` };
        const c2 = await ctx.relog();
        const since = c2.mark;
        const inicio = { x: c2.self!.x, y: c2.self!.y };
        await waitMinute((m) => m % 20 === 0 || m % 20 === 1);
        let moved = true;
        try { await c2.waitFor((f) => isSelfTeleport(c2, f), { timeoutMs: 20_000, since, what: 'teleporte às :20' }); } catch { moved = false; }
        const pos = { x: c2.self!.x, y: c2.self!.y };
        return { pass: !moved, evidence: { ...r, inicio, moved, pos }, note: `inscrito às :${r.minute}, relog; início ${inicio.x},${inicio.y}; teleporte às :20=${moved}; posição ${pos.x},${pos.y} (esperado: não teleporta)` };
      },
    },
    {
      id: 'PR-09', title: 'Inscrito, mas fora do bloco (25,13) às :20: não teleporta; o ticket já foi consumido', type: 'borda', timeoutMs: 30 * 60_000,
      seed: seedChar(true, true),
      run: async (ctx): Promise<CaseResult> => {
        const r = await talkUxmal(ctx);
        if (!(r.before === 1 && r.after === 0 && said(r.talk, /Entrada registrada/))) return { pass: false, evidence: r, note: `não inscreveu: ${note(r)}` };
        let fora = false;
        try { await walkTo(ctx.c, 3291, 1655); } catch { /* conferido abaixo pelo bloco */ }
        const bloco = { bx: Math.floor(ctx.c.self!.x / 128), by: Math.floor(ctx.c.self!.y / 128) };
        fora = !(bloco.bx === 25 && bloco.by === 13);
        const antes = { x: ctx.c.self!.x, y: ctx.c.self!.y };
        if (!fora) return { pass: false, evidence: { ...r, antes, bloco }, note: `não consegui sair do bloco (25,13): parou em ${antes.x},${antes.y}` };
        const since = ctx.c.mark;
        await waitMinute((m) => m % 20 === 0 || m % 20 === 1);
        let moved = true;
        try { await ctx.c.waitFor((f) => isSelfTeleport(ctx.c, f), { timeoutMs: 20_000, since, what: 'teleporte às :20' }); } catch { moved = false; }
        const pos = { x: ctx.c.self!.x, y: ctx.c.self!.y };
        const tickets = carryOf(ctx.c).filter((x) => x.index === TICKET).length;
        return { pass: !moved && tickets === 0, evidence: { ...r, antes, bloco, moved, pos, tickets }, note: `fora do bloco em ${antes.x},${antes.y}; teleporte às :20=${moved}; posição ${pos.x},${pos.y}; 5134 restantes=${tickets}` };
      },
    },
    {
      id: 'PR-11', title: 'Sala 0 (Lich): matar o Lich certo dá runa ao líder e um 5134 sanc 1 (20% por abate)', type: 'feliz', timeoutMs: 30 * 60_000,
      blocked: 'o bot semeado (nível 99, sem equipamento, HP 3000) morre no 1º golpe do Lich_Inferno da Pista; precisa de um personagem equipado para sobreviver e de vários abates (a runa sai em 20% deles)',
      seed: seedChar(true, true),
      run: async (ctx): Promise<CaseResult> => {
        const c = ctx.c;
        const r = await talkUxmal(ctx);
        if (!(r.before === 1 && r.after === 0 && said(r.talk, /Entrada registrada/))) return { pass: false, evidence: r, note: `não inscreveu: ${note(r)}` };
        const since = c.mark;
        await waitMinute((m) => m % 20 === 0 || m % 20 === 1);
        try { await c.waitFor((f) => isSelfTeleport(c, f), { timeoutMs: 20_000, since, what: 'entrada na Pista' }); } catch { /* segue */ }
        const RUNAS = [5110, 5111, 5112, 5113, 5115];
        const kills: string[] = [];
        const t0 = Date.now();
        let motivo = 'tempo';
        while (Date.now() - t0 < 12 * 60_000 && new Date().getUTCMinutes() % 20 < 14) {
          const lich = [...c.mobs.values()].find((m) => /lich/i.test(m.name) && m.hp > 0);
          if (!lich) { await sleep(2000); continue; }
          const f = await fight(c, lich, { minHpRatio: 0.2, maxSwings: 200 });
          kills.push(`${lich.name}:${f.result}/${f.swings}`);
          await sleep(2500);
          const carry = carryOf(c);
          const runa = carry.find((x) => RUNAS.includes(x.index));
          const next = carry.find((x) => x.index === TICKET && x.eff.some(([e, v]) => e === 43 && v === 1));
          if (runa && next) return { pass: true, evidence: { ...r, kills, runa: runa.index }, note: `runa ${runa.index} e 5134 sanc 1 após ${kills.length} luta(s): ${kills.join(', ')}` };
          if (f.result === 'low-hp' || f.result === 'dead') { motivo = f.result; break; }
        }
        const carry = carryOf(c).map((x) => x.index);
        return { pass: false, evidence: { ...r, kills, carry }, note: `sem runa/5134 sanc 1 (${motivo}); lutas: ${kills.join(', ') || 'nenhuma'}; carry ${carry.join(',')}` };
      },
    },
    {
      id: 'PR-05', title: 'Já inscrito: o segundo 5134 não é aceito', type: 'borda', timeoutMs: 30 * 60_000,
      seed: seedChar(true, true, 2),
      run: async (ctx): Promise<CaseResult> => {
        const first = await talkUxmal(ctx);
        const c = ctx.c;
        const before = carryOf(c).filter((x) => x.index === TICKET).length;
        const talk = await talkQuest(c, ctx.log, UXMAL, 4000);
        await sleep(1000);
        const after = carryOf(c).filter((x) => x.index === TICKET).length;
        const pass = first.before === 2 && first.after === 1 && said(first.talk, /Entrada registrada/) && before === 1 && after === 1 && said(talk, /Quest em progresso/);
        return { pass, evidence: { first, second: { talk, before, after } },
          note: `1º clique: ${note(first)}; 2º clique: ${talk.texts.map((x) => `"${x}"`).join(' | ') || 'sem resposta'}; 5134 ${before}→${after} (legado: _NN_Night_Already e o item fica)` };
      },
    },
  ],
};

export default quest;
