// Quest 32 — Pista de Runas (docs/quests/32-pista-runas.md). Rodada atual: a inscrição pelo Uxmal (PR-01, PR-02, PR-03).
//
// O Uxmal (NPCGener (3293,1693), Merchant 72) fica no continente do Deserto. O bot chega com o ponto salvo (save_x/save_y) ao lado
// dele e o Pergaminho_do_Teleporte (699), como no Urnammu (quest 14). A inscrição depende do minuto do relógio do SERVIDOR
// (_MSG_Quest.cpp UXMAL): minutos 0–15, 20–35 e 40–55 → _NN_Night_Already; 16–19, 36–39 e 56–59 abrem a inscrição. Cada caso espera
// o minuto certo (UTC; o Railway roda em UTC, e fusos de hora cheia não mudam o minuto) ANTES de entrar no mundo.
import type { GameClient } from '../../client/GameClient.ts';
import { type NpcSpec, type QuestTalk, talkQuest } from '../../bot/npc.ts';
import { isSelfTeleport } from '../../bot/movement.ts';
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

const seedChar = (withTicket: boolean, wantOpen: boolean, tickets = 1) => async (db: Db, ch: string) => {
  // o minuto vale na hora do clique: abertura só nos 2 primeiros minutos da janela, para sobrar tempo
  await waitMinute((m) => (wantOpen ? open(m) && [16, 17, 36, 37, 56, 57].includes(m) : closed(m) && m % 20 < 14));
  await db.setCharacter(ch, { level: 99, exp: 0, class_master: CLASS_MASTER.MORTAL, hp: 3000, max_hp: 3000, save_x: SAVE.x, save_y: SAVE.y });
  if (withTicket) for (let i = 0; i < tickets; i++) await db.putItem(ch, 'carry', TICKET_SLOT + (i ? 2 : 0), { index: TICKET });
  await db.putItem(ch, 'carry', SCROLL_SLOT, { index: SCROLL });
};

async function talkUxmal(ctx: CaseCtx) {
  const c: GameClient = ctx.c;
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
