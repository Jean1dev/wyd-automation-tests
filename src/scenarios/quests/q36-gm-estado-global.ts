// Quest 36 — casos que dependem de comandos de GM ou de estado global (docs/quests/36-gm-estado-global.md).
//
// - RV-03: /kingdom e /king por Clan (_MSG_MessageWhisper.cpp:869-897).
// - MT-04/20/21/26: "/gm tick regen 1" (w2pp-OpenWYD#466) roda o passo horário do RegenMob (Server.cpp:4870-4922)
//   no personagem da conta WYD_ACCOUNT_GM, com account.role 'moderator' só durante o caso (src/bot/gm.ts). MT-21 e
//   MT-26 seguem o registro de quirks do w2pp-OpenWYD (docs/migration/legacy-quirks.md, item 1, decisão de
//   2026-12-15): toda montaria perde 4 de ração por hora (precedência de `sIndex - 2330 % 30`).
// - TW-02: "/gm torre abrir", "/torre", "/gm torre fechar". Quirk 23 do mesmo registro: o Go teleporta sempre.
// - ZK-01/03/04: portões do Castelo Zakum por MSG_UpdateItem (CCastleZakum::OpenCastleGate). Os ids dos portões
//   seguem a ordem do InitItem.csv (main.go seedWorldItems): 757 na linha 27, 758 na linha 28.
// - ZK-05: CCastleZakum::CheckMove com o castelo livre. LH-01: o reset das áreas a cada 10 min (ClearArea da Lan
//   House). CT-08: _MSG_ChallangeConfirm no NPC da zona 4.
//
// Nada aqui abre a quest do castelo: o nível 0 do CastleQuest.txt aponta para os geradores 6058–6105, que na ordem
// do NPCGener.txt são NPCs das cidades ou não existem (veja o doc). Se o servidor passar a trancar os portões, o ZK-01 vai
// abrir a quest de verdade: confira a issue do doc antes de rodá-lo.
import type { GameClient } from '../../client/GameClient.ts';
import type { Logger } from '../../client/logger.ts';
import { type GmSession, gmRelog, gmWhisper, withGm } from '../../bot/gm.ts';
import { approachNpc, type NpcSpec, talkQuest } from '../../bot/npc.ts';
import { isSelfTeleport, selfTeleportIn, stepTo } from '../../bot/movement.ts';
import { fight } from '../../bot/combat.ts';
import { dist, sleep } from '../../bot/util.ts';
import type { CharColumn, Db, SeedItem } from '../../db/seed.ts';
import { Op } from '../../protocol/opcodes.ts';
import * as P from '../../protocol/packets.ts';
import { adultBonus, CITY, EF_INCUDELAY, ITEM, type MountState, MOUNT_SLOT, mountEff, NPC, readMount } from '../../world/quests/18-vida-montaria.ts';
import { secondChar } from './helpers.ts';
import type { CaseCtx, CaseResult, CaseType, QuestCase, QuestSpec } from './runner.ts';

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

const blocked = (id: string, title: string, type: CaseType, reason: string): QuestCase => ({ id, title, type, blocked: reason });

// ---------------------------------------------------------------- leitura de frames

const SCROLL = 699; // Pergaminho_do_Teleporte: leva ao ponto salvo (save_x/save_y)
const SCROLL_SLOT = 21;

function textsSince(c: GameClient, since: number): string[] {
  return c.framesSince(since).filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body));
}
function noticesSince(c: GameClient, since: number): number[] {
  return c.framesSince(since).filter((f) => f.header.type === Op.MessageBoxOk).map((f) => P.parseNotice(f.body));
}
const fmtTexts = (t: string[]) => (t.length ? `[${t.join(' | ')}]` : 'nenhum');

/** Usa o pergaminho do slot 21 e espera o teleporte ao ponto salvo. */
async function scrollToSave(c: GameClient): Promise<{ x: number; y: number }> {
  const since = c.mark;
  c.send(Op.UseItem, P.useItem(SCROLL_SLOT, c.self!.x, c.self!.y));
  await c.waitFor((f) => isSelfTeleport(c, f), { timeoutMs: 8000, since, what: 'teleporte do pergaminho' });
  await sleep(1500);
  return { x: c.self!.x, y: c.self!.y };
}

// ---------------------------------------------------------------- montaria (/gm tick regen)

const TICK_REPLY = /tick regen (\d+): pk (\d+)->(\d+) racao (\S+) hpmontaria (\S+) incubacao (\S+)/;
const MOUNT_DIED = /montaria morreu de fome/i;
const INCU_PROCEED = /incuba[cç][aã]o foi reduzido/i;

interface Tick { t: string; reply: string[]; parsed?: { racao: string; hp: string; incu: string }; texts: string[]; slot14: { index: number; eff: [number, number][] }[] }

/** "/gm tick regen 1": a resposta do GM, os textos e os SendItem do Equip[14]. */
async function tick(c: GameClient): Promise<Tick> {
  const t = new Date().toISOString();
  const since = c.mark;
  const reply = await gmWhisper(c, 'tick regen 1', 4000);
  const r = reply.map((x) => TICK_REPLY.exec(x)).find(Boolean);
  const slot14 = c.framesSince(since).filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body))
    .filter((x) => x.place === P.PLACE_EQUIP && x.slot === MOUNT_SLOT).map((x) => ({ index: x.item.index, eff: x.item.eff as [number, number][] }));
  return { t, reply, parsed: r ? { racao: r[4], hp: r[5], incu: r[6] } : undefined, texts: textsSince(c, since).filter((x) => !TICK_REPLY.test(x)), slot14 };
}

const GM_BASE: Partial<Record<CharColumn, number>> = { level: 100, hp: 3000, max_hp: 3000, last_city: CITY.armia };
const MOUNT_SLOTS = [{ kind: 'equip' as const, slot: MOUNT_SLOT }];

function gmCase(ctx: CaseCtx, fields: Partial<Record<CharColumn, number>>, slots: { kind: 'equip' | 'carry'; slot: number }[], seed: (db: Db, n: string) => Promise<void>, fn: (g: GmSession) => Promise<CaseResult>): Promise<CaseResult> {
  ctx.c.close(); // a conta nova do runner não é usada: o caso roda no personagem da conta GM
  return withGm((fn) => ctx.query((db) => fn(db)), ctx.log, { fields: { ...GM_BASE, ...fields }, slots, seed }, fn);
}

const mountItem = (index: number, m: Partial<MountState>): SeedItem => ({ index, eff: mountEff(m) });
const fmtMount = (it: { index: number; eff: [number, number][] } | undefined) => {
  if (!it?.index) return 'vazio';
  const m = readMount(it.eff);
  return `${it.index} {hp ${m.hp}, nv ${m.level}, vit ${m.vit}, ração ${m.racao}}`;
};
const incuOf = (eff: [number, number][] | undefined) => (eff ?? []).find(([e]) => e === EF_INCUDELAY)?.[1];

const mt04: QuestCase = {
  id: 'MT-04',
  title: 'Ovo no inventário com INCUDELAY 2 não decai no passo horário (só o Equip[14])',
  type: 'borda',
  run: (ctx) => gmCase(ctx, {}, [...MOUNT_SLOTS, { kind: 'carry', slot: 20 }], async (db, n) => {
    // Controle no mesmo passo: um ovo igual EQUIPADO, que deve cair para 1.
    await db.putItem(n, 'equip', MOUNT_SLOT, { index: ITEM.ovoLobo, eff: [[0, 0], [0, 0], [EF_INCUDELAY, 2]] });
    await db.putItem(n, 'carry', 20, { index: ITEM.ovoLobo, eff: [[0, 0], [0, 0], [EF_INCUDELAY, 2]] });
  }, async (g) => {
    const k = await tick(g.c);
    const liveCarry = incuOf(g.c.self!.carry[20]?.eff as [number, number][]);
    const liveEquip = incuOf(g.c.self!.equip[MOUNT_SLOT]?.eff as [number, number][]);
    await gmRelog(g);
    const dbCarry = await ctx.query(async (db) => (await db.items(g.name, 'carry')).find((x) => x.slot === 20));
    const dbEquip = await ctx.query(async (db) => (await db.items(g.name, 'equip')).find((x) => x.slot === MOUNT_SLOT));
    const crit = {
      inventarioFica2: liveCarry === 2 && incuOf(dbCarry?.eff) === 2,
      equipadoCai1: liveEquip === 1 && incuOf(dbEquip?.eff) === 1,
      texto: k.texts.some((x) => INCU_PROCEED.test(x)),
    };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, tick: k, liveCarry, liveEquip, dbCarry, dbEquip },
      note: `${k.t}: legado (Server.cpp:4883-4894): só o ovo do Equip[14] perde 1 de INCUDELAY. Resposta do GM ${fmtTexts(k.reply)}; textos ${fmtTexts(k.texts)}; Carry[20] INCUDELAY ao vivo ${liveCarry}, no banco ${incuOf(dbCarry?.eff)}; Equip[14] ao vivo ${liveEquip}, no banco ${incuOf(dbEquip?.eff)}; ${JSON.stringify(crit)}`,
    };
  }),
};

const mt20: QuestCase = {
  id: 'MT-20',
  title: 'Adulta com ração 5 morre de fome no passo horário: HP 0, _NN_Mount_died, sem velocidade nem bônus',
  type: 'borda',
  run: (ctx) => {
    const m = { hp: 20000, level: 50, vit: 20, racao: 5, kills: 0 };
    return gmCase(ctx, {}, MOUNT_SLOTS, async (db, n) => db.putItem(n, 'equip', MOUNT_SLOT, mountItem(ITEM.lobo, m)), async (g) => {
      await sleep(1500);
      const me = g.c.self!;
      const before = { damage: me.damage, run: (me.attackRun ?? 0) & 15 };
      const k = await tick(g.c);
      await sleep(1000);
      const after = { damage: me.damage, run: (me.attackRun ?? 0) & 15 };
      const live = readMount(me.equip[MOUNT_SLOT]?.eff as [number, number][]);
      const exp = adultBonus(ITEM.lobo, m);
      const crit = {
        hp0: live.hp === 0 && k.parsed?.hp === '20000->0',
        racao0: live.racao === 0,
        texto: k.texts.some((x) => MOUNT_DIED.test(x)),
        sendItem: k.slot14.length > 0,
        semBonus: before.damage - after.damage === exp.damage,
        semVelocidade: before.run === exp.speed && after.run !== exp.speed,
      };
      return {
        pass: Object.values(crit).every(Boolean),
        evidence: { crit, tick: k, before, after, expected: exp },
        note: `${k.t}: Lobo ${JSON.stringify(m)}; legado (Server.cpp:4896-4922): ração 5−4 = 1, não > 1 → HP 0, "Sua montaria morreu de fome.", score sem o bônus (dano −${exp.damage}) e sem a velocidade 6. Resposta ${fmtTexts(k.reply)}; textos ${fmtTexts(k.texts)}; Equip[14] ao vivo ${fmtMount(me.equip[MOUNT_SLOT] as never)}; dano ${before.damage}→${after.damage}, corrida ${before.run}→${after.run}; ${JSON.stringify(crit)}`,
      };
    });
  },
};

const mt21: QuestCase = {
  id: 'MT-21',
  title: 'Cavalo (índice ≤ 15) com ração 30 perde 4 no passo horário (quirk 1: precedência)',
  type: 'borda',
  run: (ctx) => {
    const m = { hp: 20000, level: 10, vit: 20, racao: 30 };
    const horse = 2366; // Cavalo_s/Sela_N: (2366 − 2330) % 30 = 6 ≤ 15
    return gmCase(ctx, {}, MOUNT_SLOTS, async (db, n) => db.putItem(n, 'equip', MOUNT_SLOT, mountItem(horse, m)), async (g) => {
      const k = await tick(g.c);
      const live = readMount(g.c.self!.equip[MOUNT_SLOT]?.eff as [number, number][]);
      const crit = { racao26: live.racao === 26 && k.parsed?.racao === '30->26', viva: live.hp === 20000 };
      return {
        pass: Object.values(crit).every(Boolean),
        evidence: { crit, tick: k, live },
        note: `${k.t}: Cavalo_s/Sela_N ${JSON.stringify(m)}; referência: registro de quirks (w2pp-OpenWYD docs/migration/legacy-quirks.md, item 1, decisão de 2026-12-15): −4 para toda montaria (o −2 pretendido não vale). Resposta ${fmtTexts(k.reply)}; Equip[14] ao vivo ${fmtMount(g.c.self!.equip[MOUNT_SLOT] as never)}; ${JSON.stringify(crit)}`,
      };
    });
  },
};

const mt26: QuestCase = {
  id: 'MT-26',
  title: 'Recém-curada no Mestre de Montaria (ração 5) morre de novo no passo horário',
  type: 'borda',
  timeoutMs: 12 * 60_000,
  run: (ctx) => {
    const m = { hp: 0, level: 5, vit: 20, racao: 0 };
    return gmCase(ctx, { coin: 500_000, last_city: CITY.erion }, MOUNT_SLOTS, async (db, n) => db.putItem(n, 'equip', MOUNT_SLOT, mountItem(ITEM.criaPorco, m)), async (g) => {
      const c = g.c;
      const npc = await approachNpc(c, NPC.mestreMontaria as NpcSpec);
      await sleep(500);
      const coin0 = c.self!.coin;
      const since = c.mark;
      c.send(Op.Quest, P.quest(npc.id, 1));
      await sleep(3000);
      const npcSaid = c.framesSince(since).filter((f) => f.header.type === Op.MessageChat && f.header.id === npc.id).map((f) => P.parseText(f.body));
      const cured = readMount(c.self!.equip[MOUNT_SLOT]?.eff as [number, number][]);
      const k = await tick(c);
      const dead = readMount(c.self!.equip[MOUNT_SLOT]?.eff as [number, number][]);
      const crit = {
        curada: cured.hp > 0 && cured.racao === 5,
        morreDeNovo: dead.hp === 0 && k.parsed?.racao === '5->0',
        texto: k.texts.some((x) => MOUNT_DIED.test(x)),
      };
      return {
        pass: Object.values(crit).every(Boolean),
        evidence: { crit, npcSaid, coin: [coin0, c.self!.coin], cured, tick: k, dead },
        note: `${k.t}: Cria de Porco ${JSON.stringify(m)}; legado (_MSG_Quest.cpp:171-236 + Server.cpp:4896-4922) e quirk 1 (−4/h): a cura deixa ração 5 e o passo seguinte faz 5−4 = 1, que não é > 1 → morre. Mestre: NPC ${fmtTexts(npcSaid)}, gold ${coin0}→${c.self!.coin}, depois da cura hp ${cured.hp} ração ${cured.racao}; tick: resposta ${fmtTexts(k.reply)}, textos ${fmtTexts(k.texts)}, depois hp ${dead.hp} ração ${dead.racao}; ${JSON.stringify(crit)}`,
      };
    });
  },
};

// ---------------------------------------------------------------- Torre (TW-02)

const tw02: QuestCase = {
  id: 'TW-02',
  title: '/torre com a guerra da torre aberta (quirk 23: o Go teleporta sempre)',
  type: 'controle',
  run: (ctx) => gmCase(ctx, {}, [], async () => {}, async (g) => {
    const t = new Date().toISOString();
    const status = await gmWhisper(g.c, 'torre');
    const wasClosed = status.some((x) => /torre: fechada/.test(x));
    let opened: string[] = [];
    let closed: string[] = [];
    let h: Hop | undefined;
    try {
      if (wasClosed) opened = await gmWhisper(g.c, 'torre abrir');
      h = await command(g.c, 'torre');
    } finally {
      // Só fecha o que o caso abriu: a guerra agendada (20h, seg-sex) fica como estava.
      if (wasClosed) closed = await gmWhisper(g.c, 'torre fechar');
    }
    const after = await gmWhisper(g.c, 'torre');
    const crit = {
      aberta: wasClosed ? opened.some((x) => /torre: aberta/.test(x)) : status.some((x) => /torre: aberta/.test(x)),
      teleportou: near(h!, 2506, 1878),
      voltouAoEstado: !wasClosed || after.some((x) => /torre: fechada/.test(x)),
    };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, status, opened, hop: h, closed, after },
      note: `${t}: legado (_MSG_MessageWhisper.cpp:742-856): _NN_TP_DENY só no GTorreState 1 (anunciada), que o /gm torre não alcança; com a guerra aberta (estado 2) o legado também teleporta. Referência: quirk 23 do registro (o Go não lê o estado e teleporta sempre). Status antes ${fmtTexts(status)}; abrir ${fmtTexts(opened)}; /torre: ${fmt(h!)} (destino 2506,1878); fechar ${fmtTexts(closed)}; status depois ${fmtTexts(after)}; ${JSON.stringify(crit)}`,
    };
  }),
};

// ---------------------------------------------------------------- Castelo Zakum

const GATE_MAIN = 27; // 757 Portão_dos_2_Castelos (2240,1270), EF_KEYID 10
const GATE_INNER = 28; // 758 Porta_do_Primeiro_Teste (2248,1246), EF_KEYID 11
const GROUND_OFFSET = 10000;
const EF_QUEST = 58;
const KEY_MAIN = 751; // Emblema_do_Dragão, EF_KEYID 10
const KEY_INNER = 752; // Emblema_da_Fênix_LV1, EF_KEYID 11
const KEY_SLOT = 20;
const NO_KEY = /n[ãa]o possui uma chave/i;
const CASTLE_BOX = { x1: 2180, y1: 1160, x2: 2296, y2: 1270 };
const inCastle = (x: number, y: number) => x >= CASTLE_BOX.x1 && x <= CASTLE_BOX.x2 && y >= CASTLE_BOX.y1 && y <= CASTLE_BOX.y2;

interface GateTry { t: string; gate: number; state: number; echo: boolean; keySlot: string; keyGone: boolean; startTime: number[]; texts: string[]; notices: number[]; newMobs: number }

async function gateTry(c: GameClient, gate: number, state: number): Promise<GateTry> {
  const t = new Date().toISOString();
  const mobs0 = new Set(c.mobs.keys());
  const since = c.mark;
  c.send(Op.UpdateItem, P.updateItem(gate + GROUND_OFFSET, state));
  await sleep(3500);
  const fr = c.framesSince(since);
  const keySent = fr.filter((f) => f.header.type === Op.SendItem).map((f) => P.parseSendItem(f.body)).filter((x) => x.place === P.PLACE_CARRY && x.slot === KEY_SLOT);
  return {
    t, gate, state,
    echo: fr.some((f) => f.header.type === Op.UpdateItem),
    keySlot: keySent.map((x) => String(x.item.index)).join(',') || 'sem SendItem',
    keyGone: !c.self!.carry[KEY_SLOT]?.index,
    startTime: fr.filter((f) => f.header.type === Op.StartTime).map((f) => P.parseStandardParm(f.body)),
    texts: textsSince(c, since),
    notices: noticesSince(c, since),
    newMobs: [...c.mobs.values()].filter((m) => !mobs0.has(m.id) && !m.isPlayer && inCastle(m.x, m.y)).length,
  };
}
const fmtGate = (g: GateTry) => `portão ${g.gate} State ${g.state}: eco UpdateItem ${g.echo}, Carry[${KEY_SLOT}] ${g.keyGone ? 'vazio' : 'com a chave'} (${g.keySlot}), StartTime [${g.startTime}], textos ${fmtTexts(g.texts)}, notices [${g.notices}], mobs novos no castelo ${g.newMobs}`;

/** Personagem na frente do portão (ponto salvo ao lado do Leaky_Zakum) com o pergaminho e, se houver, a chave. */
const zakumSeed = (key?: SeedItem, save = { x: 2246, y: 1276 }) => async (db: Db, ch: string) => {
  await db.setCharacter(ch, { level: 99, hp: 3000, max_hp: 3000, save_x: save.x, save_y: save.y });
  await db.putItem(ch, 'carry', SCROLL_SLOT, { index: SCROLL });
  if (key) await db.putItem(ch, 'carry', KEY_SLOT, key);
};

/** NPC "Leaky_Zakum" (NPCGener 3136, (2244,1274), fora da caixa 2180–2296 × 1160–1270); Merchant 30 (tmserver/internal/handler/zakum.go). */
const ZAKUM: NpcSpec = { name: 'Leaky_Zakum', merchant: 30, pos: { x: 2244, y: 1274 }, stand: { x: 2246, y: 1276 } };

const zk01: QuestCase = {
  id: 'ZK-01',
  title: 'Líder com o Emblema_do_Dragão (KEYID 10, EF_QUEST 0) abre o portão principal com o castelo livre',
  type: 'feliz',
  seed: zakumSeed({ index: KEY_MAIN, eff: [[EF_QUEST, 0]] }),
  run: async (ctx) => {
    const at = await scrollToSave(ctx.c);
    const g = await gateTry(ctx.c, GATE_MAIN, 1);
    ctx.defer(() => castleClose(ctx));
    const crit = { abre: g.echo, chaveConsumida: g.keyGone, startTime300: g.startTime.includes(300), mobsGerados: g.newMobs > 0 };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, at, gate: g },
      note: `${g.t}: em (${at.x},${at.y}); legado (CCastleZakum::OpenCastleGate, sem olhar o estado do portão; o portão nasce trancado, Server.cpp:7961-7979): portão abre (eco), Emblema consumido, StartTime 300 (QuestTime do nível 0) e mobs do nível gerados. Visto: ${fmtGate(g)}; ${JSON.stringify(crit)}`,
    };
  },
};

const zk03: QuestCase = {
  id: 'ZK-03',
  title: 'Portão principal sem a chave: _NN_No_Key',
  type: 'controle',
  seed: zakumSeed(),
  run: async (ctx) => {
    const at = await scrollToSave(ctx.c);
    const g = await gateTry(ctx.c, GATE_MAIN, 1);
    // Só evidência: com State 3 (pedido de trancar) o Go entra no ramo da chave.
    const probe = await gateTry(ctx.c, GATE_MAIN, 3);
    const crit = { semChave: g.texts.some((x) => NO_KEY.test(x)) || g.notices.length > 0, naoAbre: !g.echo };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, at, gate: g, probeState3: probe },
      note: `${g.t}: em (${at.x},${at.y}); legado: "Você não possui uma chave." (_NN_No_Key 79) e o portão não abre. Visto com State 1 (abrir): ${fmtGate(g)}; ${JSON.stringify(crit)}. Sonda com State 3: ${fmtGate(probe)}`,
    };
  },
};

const zk04: QuestCase = {
  id: 'ZK-04',
  title: 'Portão interno com Emblema_da_Fênix_LV1 de EF_QUEST diferente do nível atual: não abre',
  type: 'borda',
  seed: zakumSeed({ index: KEY_INNER, eff: [[EF_QUEST, 3]] }),
  run: async (ctx) => {
    const at = await scrollToSave(ctx.c);
    const g = await gateTry(ctx.c, GATE_INNER, 1);
    const crit = { naoAbre: !g.echo, chaveFica: !g.keyGone };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, at, gate: g },
      note: `${g.t}: em (${at.x},${at.y}); legado: Quest 3 ≠ CastleQuestLevel → "Você não possui uma chave." e a chave fica; o portão segue trancado. Visto: ${fmtGate(g)}; ${JSON.stringify(crit)}${g.texts.some((x) => NO_KEY.test(x)) ? '' : ' (sem o texto _NN_No_Key: o mesmo motivo do ZK-03)'}`,
    };
  },
};

/** Sala 2 do CastleQuestPosition (2217,1212)–(2234,1235). A sala 1 tem o Y invertido no legado e nunca casa. */
const ROOM2 = { x1: 2217, y1: 1212, x2: 2234, y2: 1235 };

const zk05: QuestCase = {
  id: 'ZK-05',
  title: 'Fora do grupo registrado, andar para dentro de uma sala do castelo: puxado de volta',
  type: 'controle',
  // O CastleQuestParty guarda o conn (CCastleZakum.cpp:179-183) e nunca é zerado: depois de um ZK-01, o conn do
  // líder (o 1, porque cada caso entra num servidor sem outros bots) fica liberado nas salas até a próxima quest.
  // Por isso o cliente do runner fica em Armia segurando esse conn, e o passo é dado por uma segunda conta.
  seed: async (db: Db, ch: string) => { await db.setCharacter(ch, { level: 99, hp: 3000, max_hp: 3000 }); },
  run: async (ctx) => {
    const holder = ctx.c.self!.clientId;
    const { c } = await secondChar(ctx, zakumSeed(undefined, { x: 2226, y: 1240 }));
    const at = await scrollToSave(c);
    if (!inCastle(at.x, at.y) || dist(at.x, at.y, 2226, 1240) > 8) throw new Error(`o pergaminho levou a (${at.x},${at.y}), longe de (2226,1240)`);
    const target = { x: Math.min(Math.max(at.x, ROOM2.x1 + 2), ROOM2.x2 - 2), y: ROOM2.y2 - 5 };
    const t = new Date().toISOString();
    const since = c.mark;
    stepTo(c, target.x, target.y);
    await sleep(4000);
    const back = selfTeleportIn(c, c.framesSince(since));
    const crit = { puxadoDeVolta: !!back && !(back.to.x >= ROOM2.x1 && back.to.x <= ROOM2.x2 && back.to.y >= ROOM2.y1 && back.to.y <= ROOM2.y2) };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, at, target, back },
      note: `${t}: conn ${c.self!.clientId} (o runner segura o ${holder}); de (${at.x},${at.y}) passo para (${target.x},${target.y}), na sala 2. Legado (CCastleZakum::CheckMove, _MSG_Action.cpp:238): quem não está no CastleQuestParty é teleportado de volta, com ou sem quest em curso. Visto: ${back ? `teleporte (${back.from.x},${back.from.y}) → (${back.to.x},${back.to.y})` : 'sem teleporte, o passo foi aceito'}; ${JSON.stringify(crit)}`,
    };
  },
};

/** "/gm castle <cmd>" no personagem da conta GM (role moderator só durante a chamada). */
async function castleGm(ctx: CaseCtx, cmd: string): Promise<string[]> {
  return withGm((fn) => ctx.query((db) => fn(db)), ctx.log, { fields: GM_BASE }, async (g) => gmWhisper(g.c, `castle ${cmd}`));
}
/** Garante o castelo livre (o caso anterior pode tê-lo deixado ocupado). */
async function castleEnsureFree(ctx: CaseCtx): Promise<string[]> {
  const st = await castleGm(ctx, 'status');
  return st.some((x) => /castelo: livre/.test(x)) ? st : castleGm(ctx, 'fechar');
}
/** Fecha o castelo no fim do caso, para não deixá-lo ocupado por 10 minutos. */
async function castleClose(ctx: CaseCtx): Promise<void> {
  try { await castleGm(ctx, 'fechar'); } catch (e) { ctx.log.warn('castelo: fechar falhou', { err: String(e) }); }
}
/** Abre a quest do castelo com o cliente: pergaminho até o portão e o Emblema_do_Dragão no portão principal. */
async function castleOpen(c: GameClient): Promise<{ at: { x: number; y: number }; g: GateTry }> {
  const at = await scrollToSave(c);
  const g = await gateTry(c, GATE_MAIN, 1);
  return { at, g };
}

/** A quest abriu: a chave foi consumida e veio o StartTime. O eco só vem se o portão estava trancado (um caso
 *  anterior pode tê-lo deixado aberto: ele só tranca de novo na segunda passada do timer de minuto). */
const questOpened = (g: GateTry) => g.keyGone && g.startTime.includes(300);
const QUEST_BY = /Agora (\S+) e (\d+) est[ãa]o progredindo na quest/i;
const BOSS_KILLED = /derrotou Boss da Quest 2 Castelos/i;
const PRIZE = 5338; // Prize_0 do nível 0
const WEAPON = 3785;
const THRONE = { x: 2239, y: 1190 }; // Zakum_Lord (gerador 4) em (2239,1186)

const zk02: QuestCase = {
  id: 'ZK-02',
  title: 'Segundo líder com o Emblema no portão com a quest em curso: _SD_Zakum_Quest_by_S_N e a chave fica',
  type: 'controle',
  seed: zakumSeed({ index: KEY_MAIN, eff: [[EF_QUEST, 0]] }),
  run: async (ctx) => {
    await castleEnsureFree(ctx);
    const a = await castleOpen(ctx.c);
    ctx.defer(() => castleClose(ctx));
    if (!questOpened(a.g)) throw new Error(`a quest não abriu com o líder A: ${fmtGate(a.g)}`);
    const { c: b, name: bName } = await secondChar(ctx, zakumSeed({ index: KEY_MAIN, eff: [[EF_QUEST, 0]] }));
    await scrollToSave(b);
    const g = await gateTry(b, GATE_MAIN, 1);
    const m = g.texts.map((x) => QUEST_BY.exec(x)).find(Boolean);
    const crit = { textoDoLider: !!m && m[1] === ctx.char, chaveFica: !g.keyGone, semNovoStartTime: g.startTime.length === 0 };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, a, b: g, bName },
      note: `${g.t}: A (${ctx.char}) abriu a quest; B (${bName}) no portão com o Emblema. Legado (CCastleZakum.cpp:111-127): "Agora <líder> e <n> estão progredindo na quest.", a chave fica e a quest não reabre. Visto: ${fmtGate(g)}; ${JSON.stringify(crit)}`,
    };
  },
};

const zk06: QuestCase = {
  id: 'ZK-06',
  title: 'Líder mata o Zakum_Lord: aviso de área, Prize_0 (5338) e fim da quest',
  type: 'feliz',
  timeoutMs: 20 * 60_000,
  seed: async (db: Db, ch: string) => {
    await zakumSeed({ index: KEY_MAIN, eff: [[EF_QUEST, 0]] })(db, ch);
    await db.setCharacter(ch, { level: 299, str: 1000, dex: 200, con: 400, int: 50, max_hp: 60000, hp: 60000 });
    await db.putItem(ch, 'equip', 6, { index: WEAPON }); // Martelo_Kaumodaki(Anct), EF_DAMAGE 1165
  },
  run: async (ctx) => {
    await castleEnsureFree(ctx);
    const a = await castleOpen(ctx.c);
    ctx.defer(() => castleClose(ctx));
    if (!questOpened(a.g)) throw new Error(`a quest não abriu: ${fmtGate(a.g)}`);
    // O ponto salvo vai para a sala do trono; o relogin mantém o conn registrado no CastleQuestParty.
    const c = await ctx.reseed(async (db, ch) => {
      await db.setCharacter(ch, { save_x: THRONE.x, save_y: THRONE.y });
      await db.putItem(ch, 'carry', SCROLL_SLOT, { index: SCROLL });
    });
    const at = await scrollToSave(c);
    const since = c.mark;
    const fights: string[] = [];
    let killed = false;
    const t0 = Date.now();
    while (!killed && Date.now() - t0 < 8 * 60_000) {
      const lord = [...c.mobs.values()].find((m) => /zakum_lord/i.test(m.name) && m.hp > 0);
      if (!lord) { await sleep(2000); if (Date.now() - t0 > 20_000 && fights.length === 0) break; continue; }
      const f = await fight(c, lord, { minHpRatio: 0.1, maxSwings: 400 });
      const left = c.mobs.get(lord.id);
      fights.push(`${lord.name}#${lord.id}:${f.result}/${f.swings} golpes/${f.hits} acertos, HP do chefe ${left ? `${left.hp}/${left.maxHp}` : 'sumiu'}, meu HP ${c.self!.hp}/${c.self!.maxHp}`);
      if (f.result === 'killed') killed = true;
      if (f.result === 'low-hp' || f.result === 'dead') break;
    }
    await sleep(3000);
    const texts = textsSince(c, since);
    const prize = c.self!.carry.some((it) => it?.index === PRIZE);
    const crit = { matou: killed, aviso: texts.some((x) => BOSS_KILLED.test(x)), premio: prize };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, open: a, at, fights, texts },
      note: `${new Date().toISOString()}: na sala do trono em (${at.x},${at.y}); lutas ${fights.join(', ') || 'nenhuma (Zakum_Lord não visto)'}. Legado (CCastleZakum::MobKilled, :210-245): "<nome> derrotou Boss da Quest 2 Castelos.." na área, Prize_0 5338 ao líder. Textos ${fmtTexts(texts)}; 5338 no inventário: ${prize}; ${JSON.stringify(crit)}`,
    };
  },
};

const zk07: QuestCase = {
  id: 'ZK-07',
  title: 'Fim do tempo da quest: quem está no castelo é tirado e o castelo fica livre',
  type: 'feliz',
  timeoutMs: 20 * 60_000,
  seed: zakumSeed({ index: KEY_MAIN, eff: [[EF_QUEST, 0]] }),
  run: async (ctx) => {
    await castleEnsureFree(ctx);
    const c = ctx.c;
    const a = await castleOpen(c);
    ctx.defer(() => castleClose(ctx));
    if (!questOpened(a.g)) throw new Error(`a quest não abriu: ${fmtGate(a.g)}`);
    const opened = Date.now();
    // Passa o portão aberto e fica no saguão (dentro da caixa do castelo, fora das salas).
    stepTo(c, 2240, 1266);
    await sleep(3000);
    const inside = { x: c.self!.x, y: c.self!.y };
    const since = c.mark;
    let recall: { x: number; y: number } | undefined;
    try {
      await c.waitFor((f) => isSelfTeleport(c, f), { timeoutMs: 12 * 60_000, since, what: 'fim do tempo do castelo' });
      await sleep(1500);
      recall = { x: c.self!.x, y: c.self!.y };
    } catch { /* sem teleporte */ }
    const secs = Math.round((Date.now() - opened) / 1000);
    const status = await castleGm(ctx, 'status');
    const crit = {
      estavaDentro: inCastle(inside.x, inside.y),
      tirado: !!recall && !inCastle(recall.x, recall.y),
      noTempo: secs >= 540 && secs <= 720,
      livre: status.some((x) => /castelo: livre/.test(x)),
    };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, open: a, inside, recall, secs, status },
      note: `${new Date().toISOString()}: quest aberta, bot no saguão em (${inside.x},${inside.y}); ${recall ? `teleportado para (${recall.x},${recall.y})` : 'sem teleporte'} ${secs}s depois (QuestTime 300 = 600 s); status ${fmtTexts(status)}. Legado: no fim do tempo, ClearArea do castelo e o castelo fica livre; ${JSON.stringify(crit)}`,
    };
  },
};

const zk08: QuestCase = {
  id: 'ZK-08', title: 'NPC do Zakum com ninguém na área do castelo: "Não há ninguém atacando o Castelo Zakum."', type: 'controle',
  seed: zakumSeed(),
  run: async (ctx: CaseCtx): Promise<CaseResult> => {
    const c = ctx.c;
    await scrollToSave(c);
    const talk = await talkQuest(c, ctx.log, ZAKUM, 4000);
    const said = talk.texts.join(' | ');
    return { pass: /ningu[eé]m atacando o Castelo Zakum/i.test(said), evidence: { talk }, note: `resposta: ${said || '(nenhuma)'}` };
  },
};

// ---------------------------------------------------------------- Lan House (LH-01)

const LAN = { x1: 3570, y1: 3446, x2: 3965, y2: 3711 };
const inLan = (x: number, y: number) => x >= LAN.x1 && x <= LAN.x2 && y >= LAN.y1 && y <= LAN.y2;

const lh01: QuestCase = {
  id: 'LH-01',
  title: 'Bot na área da Lan House é retirado no reset de 10 min',
  type: 'borda',
  timeoutMs: 15 * 60_000,
  seed: async (db, ch) => {
    await db.setCharacter(ch, { level: 99, hp: 3000, max_hp: 3000, save_x: 3640, save_y: 3640 });
    await db.putItem(ch, 'carry', SCROLL_SLOT, { index: SCROLL });
  },
  run: async (ctx) => {
    const c = ctx.c;
    const at = await scrollToSave(c);
    if (!inLan(at.x, at.y)) throw new Error(`o pergaminho levou a (${at.x},${at.y}), fora da Lan House`);
    const t0 = new Date();
    const since = c.mark;
    let out: { from: { x: number; y: number }; to: { x: number; y: number } } | undefined;
    try {
      await c.waitFor((f) => isSelfTeleport(c, f) && !inLan(P.parseAction(f.body).targetX, P.parseAction(f.body).targetY), { timeoutMs: 11 * 60_000, since, what: 'retirada da Lan House' });
      out = selfTeleportIn(c, c.framesSince(since).filter((f) => isSelfTeleport(c, f) && !inLan(P.parseAction(f.body).targetX, P.parseAction(f.body).targetY)));
    } catch {
      out = undefined;
    }
    const t1 = new Date();
    const waited = Math.round((t1.getTime() - t0.getTime()) / 1000);
    const crit = { retirado: !!out, dentroDe10min: !!out && waited <= 610 };
    return {
      pass: Object.values(crit).every(Boolean),
      evidence: { crit, at, out, waitedSec: waited, t0: t0.toISOString(), t1: t1.toISOString() },
      note: `${t0.toISOString()}: em (${at.x},${at.y}), dentro da Lan House (3570–3965 × 3446–3711). Legado (ProcessSecMinTimer.cpp:560-571): ClearArea a cada SecCounter % 1200 (10 min) leva quem está na área para a cidade. Visto: ${out ? `retirado para (${out.to.x},${out.to.y}) depois de ${waited} s` : `nada em ${waited} s`}; ${JSON.stringify(crit)}`,
    };
  },
};

// ---------------------------------------------------------------- Desafio da zona 4 (CT-08)

/** Cap.Mercenario em Azran: Merchant 10 → zona 10 − 6 = 4 no _MSG_ChallangeConfirm do legado. */
const CAP_MERCENARIO: NpcSpec = { name: 'Cap.Mercenario', merchant: 10, pos: { x: 2445, y: 1721 }, stand: { x: 2443, y: 1719 } };
let ct08Guild = 0;

const ct08: QuestCase = {
  id: 'CT-08',
  title: 'ChallangeConfirm no NPC de desafio da zona 4 (Merchant 10): recusado',
  type: 'controle',
  seed: async (db, ch) => {
    await db.setCharacter(ch, { level: 99, hp: 3000, max_hp: 3000, coin: 10_000_000, clan: 7, citizen: 1, last_city: CITY.azran });
    ct08Guild = await db.seedGuild(ch, { clan: 7, fame: 1000, level: 9 });
  },
  run: async (ctx) => {
    try {
      const c = ctx.c;
      const zones0 = await ctx.query((db) => zoneRows(db));
      const npc = await approachNpc(c, CAP_MERCENARIO);
      await sleep(500);
      const coin0 = c.self!.coin;
      const t = new Date().toISOString();
      const since = c.mark;
      c.send(Op.ChallangeConfirm, P.standardParm2(npc.id, 1_000_000));
      await sleep(3500);
      const texts = textsSince(c, since);
      const notices = noticesSince(c, since);
      const zones1 = await ctx.query((db) => zoneRows(db));
      const crit = { semResposta: !texts.length && !notices.length, goldIgual: c.self!.coin === coin0, zonasIguais: zones0 === zones1 };
      return {
        pass: Object.values(crit).every(Boolean),
        evidence: { crit, npc: { id: npc.id, name: npc.name, merchant: npc.merchant }, guild: ct08Guild, coin: [coin0, c.self!.coin], texts, notices, zones0, zones1 },
        note: `${t}: líder (cargo 9) da guilda ${ct08Guild} com 10M; ChallangeConfirm(Parm1 = ${npc.name}#${npc.id}, Merchant ${npc.merchant}; Parm2 1.000.000). Legado (_MSG_ChallangeConfirm.cpp:31-34): zona 4 → nada acontece, em silêncio. Visto: textos ${fmtTexts(texts)}, notices [${notices}], gold ${coin0}→${c.self!.coin}, guild_zone ${zones0 === zones1 ? 'igual' : 'mudou'}; ${JSON.stringify(crit)}`,
      };
    } finally {
      // A guilda semeada sai com o personagem fora do mundo (senão o save do logout devolve o guild_id).
      if (ct08Guild) await ctx.reseed(async (db) => db.dropGuild(ct08Guild));
      ct08Guild = 0;
    }
  },
};

async function zoneRows(db: Db): Promise<string> {
  const z = [];
  for (let i = 0; i < 5; i++) z.push({ zone: i, clan: await db.guildZoneClan(i), ...(await db.guildZoneTax(i)) });
  return JSON.stringify(z);
}

// ---------------------------------------------------------------- casos

const GM_EVENTS = '`gm.go:89-92`, `gm_events.go:310-314`';
const RESTART = 'a posse das zonas (`guild_zone`) só é lida no boot; semeá-la pelo banco exige reiniciar o servidor';

const quest: QuestSpec = {
  id: '36',
  name: 'GM e estado global',
  cases: [
    mt04,
    mt20,
    mt21,
    mt26,
    blocked('KF-08', 'Último hit no Kefra com o bot em guilda', 'feliz', 'o bot não consegue dar o último hit no Kefra; além disso o aviso, a fama e o prêmio não existem no Go (quirk 14 do registro: não implementado)'),
    blocked('KF-09', 'Último hit no Kefra sem guilda', 'controle', 'o bot não consegue dar o último hit no Kefra'),
    blocked('KF-10', 'Kefra morto não renasce no boot (descartado)', 'borda', 'descartado: exige reiniciar o servidor de produção'),
    blocked('KF-11', 'Kefra renasce na terça 12:00', 'feliz', 'depende do tick de terça 12:00; o /gm day + /gm hour deslocaria o relógio de todos os agendadores de produção'),
    blocked('KF-12', 'Terça 12:00 com o Kefra vivo não duplica', 'borda', 'depende do tick de terça 12:00 (mesmo motivo do KF-11)'),
    blocked('BD-01', 'Último hit no Kefra com o inventário cheio', 'borda', 'o bot não consegue dar o último hit no Kefra'),
    blocked('BD-02', 'Drop de mob comum no chão (descartado)', 'feliz', 'descartado: no legado o drop vai direto ao Carry (MobKilled.cpp:1823, 1845, 1874); decisão na w2pp-OpenWYD#487'),
    ...['CS-01', 'CS-02', 'CS-03', 'CS-04', 'CS-05', 'CS-06'].map((id) => blocked(id, 'Cerco do castelo das 21h', 'feliz', 'o cerco das 21h não existe no tmServer (`gm_events.go`, comentário do /gm castle) e depende do relógio')),
    ...['CT-01', 'CT-02', 'CT-03', 'CT-04', 'CT-05', 'CT-06', 'CT-07'].map((id) => blocked(id, 'Desafio e guerra de cidade', 'feliz', `o WeekMode não está portado (${GM_EVENTS}); ${RESTART}`)),
    ct08,
    lh01,
    blocked('RV-01', 'Morte na RvR', 'feliz', `a RvR não está portada (${GM_EVENTS}) e depende do relógio`),
    blocked('RV-02', '/kefra e /torre com a RvR no estado 1', 'controle', 'a RvR não está portada; o Go não lê o estado dos eventos (quirk 23 do registro)'),
    clanCase('RV-03a', '/kingdom com Clan 7', 7, 'kingdom', 1690, 1618),
    clanCase('RV-03b', '/kingdom com Clan 8', 8, 'kingdom', 1690, 1842),
    clanCase('RV-03c', '/king com Clan 7', 7, 'king', 1748, 1574),
    clanCase('RV-03d', '/king com Clan 8', 8, 'king', 1748, 1880),
    blocked('RV-04', 'Fim da RvR', 'borda', 'a RvR não está portada (quirk 25 do registro: prêmio não implementado)'),
    blocked('SO-01', 'Sorteio com um único jogador online', 'feliz', 'exige um único jogador online em produção'),
    blocked('SO-02', 'Sorteio com o baú cheio', 'borda', 'exige um único jogador online em produção'),
    blocked('TW-01', 'Guilda domina a torre: fama +100', 'feliz', 'a posse da torre fica no `towerOwner` em memória (e em `guild_tower_state`) e nenhum comando a zera: depois do caso, a guilda do teste seguiria dona da torre até reiniciar o servidor. Uma guilda semeada pelo banco também não entra no cache do mundo, e a fama não seria creditada'),
    tw02,
    ...['TX-01', 'TX-02', 'TX-03'].map((id) => blocked(id, 'guildtax do dono da zona', 'feliz', `exige uma guilda dona de zona: a posse vem da guerra de cidades (não portada) ou do banco com reinício; ${RESTART}`)),
    ...['TX-04', 'TX-05', 'TX-06', 'TX-07'].map((id) => blocked(id, 'Coleta do imposto no WeekMode 4', 'feliz', `o WeekMode não está portado (${GM_EVENTS}); ${RESTART}`)),
    zk01,
    zk02,
    zk03,
    zk04,
    zk05,
    zk06,
    zk07,
    zk08,
  ],
};

export default quest;
