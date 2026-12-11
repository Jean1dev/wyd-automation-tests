// Quest 36 — casos que dependem de comandos de GM ou de estado global (docs/quests/36-gm-estado-global.md).
// Rodada atual: os comandos /kingdom e /king por Clan (RV-03), que não usam relógio nem estado global.
//
// Legado (_MSG_MessageWhisper.cpp:869-897): /kingdom leva ao reino do Clan (7 → 1690,1618; 8 → 1690,1842; sem Clan → 1702,1726);
// /king leva ao salão do rei (7 → 1748,1574; 8 → 1748,1880); sem Clan não faz nada.
import type { GameClient } from '../../client/GameClient.ts';
import { type NpcSpec, talkQuest } from '../../bot/npc.ts';
import { isSelfTeleport } from '../../bot/movement.ts';
import { dist, sleep } from '../../bot/util.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import type { CaseCtx, CaseResult, QuestCase, QuestSpec } from './runner.ts';

interface Hop { moved: boolean; from: { x: number; y: number }; to: { x: number; y: number } }

/** Manda o cochicho e vê se o servidor teleportou o bot. */
async function command(c: GameClient, cmd: string): Promise<Hop> {
  const me = c.self!;
  const from = { x: me.x, y: me.y };
  const since = c.mark;
  c.send(Op.MessageWhisper, P.whisper(cmd));
  let moved = true;
  try {
    await c.waitFor((f) => isSelfTeleport(c, f), { timeoutMs: 6000, since, what: `teleporte do /${cmd}` });
    await sleep(1500);
  } catch {
    moved = false;
  }
  return { moved, from, to: { x: me.x, y: me.y } };
}

const near = (h: Hop, x: number, y: number) => h.moved && dist(h.to.x, h.to.y, x, y) <= 4;
const fmt = (h: Hop) => `${h.moved ? 'teleportou' : 'sem teleporte'} ${h.from.x},${h.from.y} → ${h.to.x},${h.to.y}`;

const clanCase = (id: string, title: string, clan: number, cmd: 'kingdom' | 'king', x: number, y: number): QuestCase => ({
  id, title, type: 'feliz',
  seed: async (db, ch) => db.setCharacter(ch, { clan, citizen: 1, level: 99, hp: 3000, max_hp: 3000 }),
  run: async (ctx: CaseCtx): Promise<CaseResult> => {
    const h = await command(ctx.c, cmd);
    return { pass: near(h, x, y), evidence: { ...h }, note: `/${cmd} com Clan ${clan}: ${fmt(h)} (legado: ${x},${y})` };
  },
});

/** NPC "Leaky_Zakum" (NPCGener 3136, (2244,1274), fora da caixa 2180–2296 × 1160–1270); Merchant 30 (tmserver/internal/handler/zakum.go). */
const ZAKUM: NpcSpec = { name: 'Leaky_Zakum', merchant: 30, pos: { x: 2244, y: 1274 }, stand: { x: 2246, y: 1276 } };

const quest: QuestSpec = {
  id: '36',
  name: 'GM e estado global (comandos de reino)',
  cases: [
    clanCase('RV-03a', '/kingdom com Clan 7', 7, 'kingdom', 1690, 1618),
    clanCase('RV-03b', '/kingdom com Clan 8', 8, 'kingdom', 1690, 1842),
    clanCase('RV-03c', '/king com Clan 7', 7, 'king', 1748, 1574),
    clanCase('RV-03d', '/king com Clan 8', 8, 'king', 1748, 1880),
    {
      id: 'ZK-08', title: 'NPC do Zakum com ninguém na área do castelo: "Não há ninguém atacando o Castelo Zakum."', type: 'controle',
      seed: async (db, ch) => {
        await db.setCharacter(ch, { level: 99, hp: 3000, max_hp: 3000, save_x: 2246, save_y: 1276 });
        await db.putItem(ch, 'carry', 21, { index: 699 }); // Pergaminho_do_Teleporte: leva ao ponto salvo
      },
      run: async (ctx: CaseCtx): Promise<CaseResult> => {
        const c = ctx.c;
        const since = c.mark;
        c.send(Op.UseItem, P.useItem(21, c.self!.x, c.self!.y));
        await c.waitFor((f) => isSelfTeleport(c, f), { timeoutMs: 8000, since, what: 'teleporte do pergaminho' });
        await sleep(1500);
        const talk = await talkQuest(c, ctx.log, ZAKUM, 4000);
        const said = talk.texts.join(' | ');
        return { pass: /ningu[eé]m atacando o Castelo Zakum/i.test(said), evidence: { talk }, note: `resposta: ${said || '(nenhuma)'}` };
      },
    },
  ],
};

export default quest;
