// Quest 36 — casos que dependem de comandos de GM ou de estado global (docs/quests/36-gm-estado-global.md).
// Rodada atual: os comandos /kingdom e /king por Clan (RV-03), que não usam relógio nem estado global.
//
// Legado (_MSG_MessageWhisper.cpp:869-897): /kingdom leva ao reino do Clan (7 → 1690,1618; 8 → 1690,1842; sem Clan → 1702,1726);
// /king leva ao salão do rei (7 → 1748,1574; 8 → 1748,1880); sem Clan não faz nada.
import type { GameClient } from '../../client/GameClient.ts';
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

const quest: QuestSpec = {
  id: '36',
  name: 'GM e estado global (comandos de reino)',
  cases: [
    clanCase('RV-03a', '/kingdom com Clan 7', 7, 'kingdom', 1690, 1618),
    clanCase('RV-03b', '/kingdom com Clan 8', 8, 'kingdom', 1690, 1842),
    clanCase('RV-03c', '/king com Clan 7', 7, 'king', 1748, 1574),
    clanCase('RV-03d', '/king com Clan 8', 8, 'king', 1748, 1880),
  ],
};

export default quest;
