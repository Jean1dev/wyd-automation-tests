// Quest 24 — Grupo e EXP compartilhada (docs/quests/24-grupo-exp.md).
//
// - Legado: _MSG_SendReqParty.cpp (convite) e _MSG_AcceptParty.cpp (aceite). Nível de comparação: Mortal e Arch
//   usam o BaseScore.Level; os demais tiers somam MAX_CLEVEL (199) no convite e MAX_CLEVEL+1 no líder do aceite.
//   Passa quem fica em [líder − PARTY_DIF, líder + PARTY_DIF), quem tem nível ≥ 1000 ou quem é do mesmo ClassMaster.
//   Recusas com texto: _NN_Not_Connected (91), _NN_Other_Partys_Member (119), _NN_Have_Own_Party_Already (120),
//   _NN_Partys_Full (122, no aceite), _NN_Party_Level_Limit (215).
//   EXP: MobKilled.cpp:405-590 reparte cada kill com todo membro vivo a até HALFGRID (16) tiles do matador,
//   cada um pelo PRÓPRIO nível (GetExpApply do membro, ×450/(30+nível), divisores por tier, ×0,6, eventos).
//   O bloco roda se 0 < ClassMaster ≤ MAX_PARTY (o "UNK_3"): vale para todos os tiers (1..5), não só para grupos.
// - Go (main f0f79bf7): handler/party.go. partyLevelOK (:16-25) compara o nível cru, sem o MAX_CLEVEL, com
//   partyDif = 100 (UNVERIFIED); as recusas voltam sem texto. mobkilled.go grantExp (:249-264) dá EXP só ao
//   matador (PARTYBONUS "não modelado", docs/migration/flags-legado.md do w2pp-OpenWYD#469).

/** Basedef.h:178, :228, :157-158. */
export const MAX_CLEVEL = 199;
export const MAX_PARTY = 12;
export const HALFGRID = 16;
/** gameconfig.txt `partydif 200` (Server.cpp:51). O Go usa 100 (party.go:12), divergência registrada no #469. */
export const PARTY_DIF_LEGACY = 200;
export const PARTY_DIF_GO = 100;

/** class_master (Basedef.h:238-240 e score_derive.go). */
export const CM = { ARCH: 1, MORTAL: 2, CELESTIAL: 3 } as const;

/** MSG_CNFAddParty (0x037D): o servidor manda uma linha por membro ao montar o grupo. */
export const OP_CNF_ADD_PARTY = 0x037d;

/** Language.txt (Release/TMsrv/run), na grafia do legado. */
export const TEXT = {
  notConnected: 'O jogador não está conectado.', // _NN_Not_Connected (91)
  otherPartysMember: 'Este jogador já é membro de um grupo.', // _NN_Other_Partys_Member (119)
  haveOwnParty: 'Este jogador já criou um grupo.', // _NN_Have_Own_Party_Already (120)
  partysFull: 'O grupo está cheio.', // _NN_Partys_Full (122)
  levelLimit: 'Grupo é possível somente para jogadores com diferença de 200 níveis.', // _NN_Party_Level_Limit (215)
} as const;

/** Compara textos sem depender de acentos/codificação. */
export function sameText(a: string, b: string): boolean {
  const n = (s: string) => s.normalize('NFD').replace(/[^\x20-\x7e]/g, '').toLowerCase().trim();
  return n(a) === n(b);
}

export interface Member {
  classMaster: number;
  /** BaseScore.Level (nível armazenado; o cliente exibe +1). */
  level: number;
}

const plainTier = (m: Member) => m.classMaster === CM.MORTAL || m.classMaster === CM.ARCH;

/** Nível de comparação do convite (_MSG_SendReqParty.cpp:66-67): +MAX_CLEVEL fora de Mortal/Arch, nos dois lados. */
export function inviteLevel(m: Member): number {
  return plainTier(m) ? m.level : m.level + MAX_CLEVEL;
}

/** Nível de comparação do aceite (_MSG_AcceptParty.cpp:95-96): o líder soma MAX_CLEVEL+1, quem aceita MAX_CLEVEL. */
export function acceptLevels(leader: Member, me: Member): { leaderLv: number; myLv: number } {
  return { leaderLv: plainTier(leader) ? leader.level : leader.level + MAX_CLEVEL + 1, myLv: plainTier(me) ? me.level : me.level + MAX_CLEVEL };
}

function within(lv: number, ref: number, dif: number): boolean {
  return lv >= ref - dif && lv < ref + dif;
}

/** O legado repassa o convite do líder ao alvo? (sem olhar grupo cheio, que só o aceite confere). */
export function legacyInviteOk(leader: Member, target: Member, dif = PARTY_DIF_LEGACY): boolean {
  const lvl = inviteLevel(target), leaderLv = inviteLevel(leader);
  return within(lvl, leaderLv, dif) || lvl >= 1000 || leaderLv >= 1000 || target.classMaster === leader.classMaster;
}

/** O legado aceita quem responde ao convite? */
export function legacyAcceptOk(leader: Member, me: Member, dif = PARTY_DIF_LEGACY): boolean {
  const { leaderLv, myLv } = acceptLevels(leader, me);
  return within(myLv, leaderLv, dif) || leaderLv >= 1000 || myLv >= 1000 || me.classMaster === leader.classMaster;
}

/** A regra do Go (party.go:16-25): nível cru, diferença absoluta < 100, mesmo ClassMaster ou ≥ 1000. */
export function goLevelOk(a: Member, b: Member): boolean {
  if (a.level >= 1000 || b.level >= 1000 || a.classMaster === b.classMaster) return true;
  return Math.abs(a.level - b.level) < PARTY_DIF_GO;
}

/** O membro está dentro do HALFGRID do matador (MobKilled.cpp:1272)? */
export function inHalfGrid(killer: { x: number; y: number }, member: { x: number; y: number }): boolean {
  return Math.abs(killer.x - member.x) <= HALFGRID && Math.abs(killer.y - member.y) <= HALFGRID;
}

/** GetExpApply (GetFunc.cpp:1028-1068) para um Mortal. */
export function expApplyMortal(exp: number, attacker: number, target: number): number {
  if (target > 400 + 1 || attacker < 0 || target < 0) return exp;
  const a = attacker + 1, t = target + 1;
  let multi = Math.trunc((t * 100) / a);
  if (multi < 80 && a >= 50) multi = multi * 2 - 100;
  else if (multi > 200) multi = 200;
  if (multi < 0) multi = 0;
  return Math.trunc((exp * multi + 1) / 100);
}

export interface ExpFlags {
  doubleMode: boolean;
  newbieEvent: boolean;
  /** Nome do legado: true = Kefra derrotado (cidade aberta); false corta pela metade. */
  kefraLive: boolean;
}

/** Flags que o port assume por padrão (#469): sem dobro, sem evento de novato. */
export const PORT_FLAGS = { doubleMode: false, newbieEvent: false } as const;

/**
 * EXP que o legado dá a UM membro Mortal (nível ≤ 200) do grupo por um kill no campo (MobKilled.cpp:1272-1384),
 * sem bônus de item: GetExpApply pelo nível do membro, ×450/(30+nível), ×0,6, +25% (novato < 100), ×2 (dobro),
 * ÷2 (Kefra vivo), ±15% (evento de novato).
 */
export function legacyMemberExp(mob: { exp: number; level: number }, memberLevel: number, f: ExpFlags): number {
  const isExp = expApplyMortal(mob.exp, memberLevel, mob.level);
  let exp = Math.trunc((450 * isExp) / (30 + memberLevel));
  if (exp <= 0 || exp > 10_000_000) return 0;
  exp = Math.trunc((6 * exp) / 10);
  if (f.newbieEvent && memberLevel < 100) exp += Math.trunc(exp / 4);
  if (f.doubleMode) exp *= 2;
  if (!f.kefraLive) exp = Math.trunc(exp / 2);
  if (f.newbieEvent) exp += Math.trunc((exp * 15) / 100);
  else exp -= Math.trunc((exp * 15) / 100);
  return exp;
}

/** Sementes dos casos (nível armazenado). */
export const SEED = {
  pt01: { leader: 50, target: 60 },
  pt02: { leader: 10, celestialRefused: 11, celestialAccepted: 10 },
  pt03: { leader: 1, target: 250 },
  pt08: { leaderCelestial: 10, mortalRefused: 9, mortalAccepted: 10 },
  /** Campo de Treino: só entra quem tem nível armazenado < 35. */
  hunt: { killer: 5, member: 3 },
} as const;

/** Atributos e HP do matador (um TK que mata Porco/Águia em poucos golpes). */
export const HUNTER = { str: 200, dex: 80, con: 80, int: 10, max_hp: 1500, hp: 1500, max_mp: 300, mp: 300 } as const;

/** Pontos fixos: Armia (onde o grupo se forma e onde B espera no PT-07) e o campo (Porcos a ~10 tiles). */
export const SPOT = {
  armia: { x: 2100, y: 2080 },
  armiaEdge: { x: 2100, y: 2058 },
  field: { x: 2106, y: 2044 },
} as const;

/** Mobs do campo que o matador aceita (níveis 2–3, mortos em 1–3 golpes). */
export const FIELD_MOBS = ['Porco', 'Aguia'] as const;
