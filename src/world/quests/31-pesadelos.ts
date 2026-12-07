// Quest 31 — Pesadelos (docs/quests/31-pesadelos.md).
//
// - Legado: _MSG_UseItem.cpp:2548-2866 (Vol 173 N, 174 M, 175 A). Ordem das checagens: bloco de 128×128 do
//   TargetX/TargetY (_NN_Cant_Use_That_Here) → líder (_NN_Party_Leader_Only) → classe ("Entrada permitida somente à …")
//   → minuto do relógio local ("Horário não permitido.") → [A] NT ≤ 0 ("Entrada não permitida. Cheque sua quantidade
//   de entradas com o comando /nt") → ticket de grupo (3324/3325; no A sempre) com PartyPesa[k] ≥ maxNightmare (3)
//   → _NN_Night_Limited. Timer = 240 − segundos passados desde a abertura; DoTeleport para PesaNPosStandard
//   (Server.cpp:381-430) e _MSG_StartTime. O grupo do 3324 leva os membros da classe certa; os outros ficam.
//   Escritura 5137 (Vol 212, :3291-3322): NT += 13, sem cooldown (o bloco de 20 h está comentado).
//   ProcessSecMinTimer.cpp:1431-1490: no minuto 4 da rodada (N 4/24/44), com alguém no mapa, _MSG_StartTime 900 e
//   GenerateMob dos geradores; :1006-1035: no minuto 19 (N 19/39/59) DeleteMobMapa + ClearMapa (DoRecall).
// - Go (main f0f79bf7): handler/nightmare.go (tickNightmare :32-77, useNightmareScroll :119-198, useNightmareDeed
//   :225-235); /nt e /nig em handler/chat.go:325-334.

export type Kind = 0 | 1 | 2;
export const KIND_NAME = ['Normal', 'Místico', 'Arcano'] as const;

/** ItemList.csv: Pesadelo_(N/M/A/Ind) 3390..3392, Pesadelo_(N/M/A/Grupo) 3324..3326, Escritura_do_Pesadelo 5137. */
export const ITEM = {
  ind: [3390, 3391, 3392] as const,
  group: [3324, 3325, 3326] as const,
  escritura: 5137,
} as const;

/** Bloco de 128×128 onde o ticket vale (TargetX/128, TargetY/128). */
export const ORIGIN: readonly { bx: number; by: number }[] = [{ bx: 19, by: 15 }, { bx: 16, by: 16 }, { bx: 19, by: 13 }];
/** Comando de teleporte do Go que deixa dentro do bloco de cada Pesadelo (/erion (2461,2003), /armia, /azran (2500,1716)). */
export const ORIGIN_CMD = ['erion', 'armia', 'azran'] as const;
/** Bloco do mapa do evento (ClearMapa/DeleteMobMapa): N (10,2), M (8,2), A (9,1). */
export const MAP: readonly { bx: number; by: number }[] = [{ bx: 10, by: 2 }, { bx: 8, by: 2 }, { bx: 9, by: 1 }];
/** PesaNPosStandard[0], PesaMPosStandard[0], PesaAPosStandard[0]. */
export const DEST: readonly { x: number; y: number }[] = [{ x: 1304, y: 335 }, { x: 1083, y: 308 }, { x: 1204, y: 152 }];

export const inBlock = (b: { bx: number; by: number }, x: number, y: number) => Math.floor(x / 128) === b.bx && Math.floor(y / 128) === b.by;
export const inOrigin = (k: Kind, x: number, y: number) => inBlock(ORIGIN[k], x, y);
export const inMap = (k: Kind, x: number, y: number) => inBlock(MAP[k], x, y);

/** Minuto (0..19) dentro da rodada de 20 min do Pesadelo `k` (N abre :00, M :05, A :10). */
export const roundMinute = (k: Kind, minute: number) => (((minute - k * 5) % 20) + 20) % 20;
/** Entrada aberta: os 4 primeiros minutos da rodada (legado: N 0–3/20–23/40–43, M 5–8…, A 10–13…). */
export const entryOpen = (k: Kind, minute: number) => roundMinute(k, minute) < 4;
/** Timer do legado ao entrar: 240 − segundos passados desde a abertura. */
export const entryTimer = (k: Kind, minute: number, second: number) => 240 - (roundMinute(k, minute) * 60 + second);
/** Segundos (do relógio do servidor) até o minuto `m` (0..19) da rodada do Pesadelo `k`; 0 se já é. */
export function secondsUntilRound(k: Kind, minute: number, second: number, m: number): number {
  const now = roundMinute(k, minute) * 60 + second;
  return (((m * 60 - now) % 1200) + 1200) % 1200;
}

/** Resposta do /nig: "!!HHMMSS" do relógio local do servidor. */
export function parseNig(text: string): { h: number; m: number; s: number } | undefined {
  const r = /^!!(\d{2})(\d{2})(\d{2})$/.exec(text.trim());
  return r ? { h: Number(r[1]), m: Number(r[2]), s: Number(r[3]) } : undefined;
}

/** "Você pode usar isto %d vezes." (_DN_CHANGE_COUNT 420), a resposta do /nt. */
export function parseNt(text: string): number | undefined {
  const r = /^Voc[êe] pode usar isto (-?\d+) vezes\.$/.exec(text.trim());
  return r ? Number(r[1]) : undefined;
}

/** _MSG_StartTime ao gerar os mobs (minuto 4): 900 s. */
export const START_TIME_MOBS = 900;

/** Textos do legado (Language.txt e literais do _MSG_UseItem.cpp). */
export const TEXT = {
  cantUseHere: 'Não está disponível nesta área.', // _NN_Cant_Use_That_Here (96)
  partyLeaderOnly: 'Uso restrito ao líder do grupo.', // _NN_Party_Leader_Only (229)
  nightLimited: 'Há muitos jogadores.', // _NN_Night_Limited (349)
  onlyMortal: 'Entrada permitida somente à Mortais',
  onlyArch: 'Entrada permitida somente à Archs',
  wrongTime: 'Horário não permitido.',
  checkNt: 'Entrada não permitida. Cheque sua quantidade de entradas com o comando /nt',
} as const;
