// Conta de GM (WYD_ACCOUNT_GM) para os casos que precisam de "/gm ...". O tmServer só aceita o /gm de quem tem
// account.role 'moderator' ou 'admin' (lido no login) e ignora em silêncio os demais. A role fica ligada só
// durante o caso: `withGm` liga antes de entrar e volta à role anterior no finally, junto com o estado do
// personagem que o caso semeou.
import type { GameClient } from '../client/GameClient.ts';
import { Logger } from '../client/logger.ts';
import { type BotConfig, loadConfig } from '../config.ts';
import type { CharColumn, Db, ItemKind, ItemRow } from '../db/seed.ts';
import { Op } from '../protocol/opcodes.ts';
import * as P from '../protocol/packets.ts';
import { createCharacter, enterWorld, login } from './session.ts';
import { sleep } from './util.ts';

/** Espera o servidor gravar o personagem depois do logout (o save do logout escreve por cima do banco). */
const SAVE_GRACE_MS = 6000;

export interface GmSession {
  cfg: BotConfig;
  name: string;
  c: GameClient;
  log: Logger;
}

/** Personagem da conta GM (cria um se a conta não tiver). Devolve o nome; a conexão de seleção já fechada. */
export async function gmCharacter(log = new Logger('gm')): Promise<{ cfg: BotConfig; name: string }> {
  const cfg = loadConfig('gm');
  const c = await login(cfg, log);
  let name = c.selChars[0]?.name;
  if (!name) {
    name = `${cfg.charPrefix}gm${Math.random().toString(36).slice(2, 8)}`;
    await createCharacter(c, name, cfg.charClass, log);
  }
  c.close();
  return { cfg, name };
}

/** Manda "/gm <text>" e devolve os textos que chegaram em `waitMs`. */
export async function gmWhisper(c: GameClient, text: string, waitMs = 3000): Promise<string[]> {
  const since = c.mark;
  c.send(Op.MessageWhisper, P.whisper('gm', text));
  await sleep(waitMs);
  return c.framesSince(since).filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat).map((f) => P.parseText(f.body));
}

export interface GmOptions {
  /** Colunas do personagem GM que o caso muda (o valor original volta no fim). */
  fields?: Partial<Record<CharColumn, number>>;
  /** Slots que o caso semeia (o item original volta no fim). */
  slots?: { kind: ItemKind; slot: number }[];
  /** Semente extra (itens), com o personagem fora do mundo. */
  seed?: (db: Db, name: string) => Promise<void>;
}

type Query = <T>(fn: (db: Db) => Promise<T>) => Promise<T>;

/**
 * Roda `fn` no personagem da conta GM com a role 'moderator'. Antes: guarda a role, as colunas e os slots que o
 * caso vai mexer, semeia e entra. Depois (sempre): sai, espera o save do logout, devolve colunas e slots e volta a
 * role anterior.
 */
export async function withGm<T>(query: Query, log: Logger, opts: GmOptions, fn: (g: GmSession) => Promise<T>): Promise<T> {
  const { cfg, name } = await gmCharacter(log);
  const before = (await query((db) => db.accountRole(cfg.account))) ?? 'player';
  const cols = Object.keys(opts.fields ?? {}) as CharColumn[];
  const orig = await query(async (db) => {
    const row = await db.character(name);
    const items: { kind: ItemKind; slot: number; item?: ItemRow }[] = [];
    for (const s of opts.slots ?? []) items.push({ ...s, item: (await db.items(name, s.kind)).find((x) => x.slot === s.slot) });
    return { fields: Object.fromEntries(cols.map((k) => [k, Number(row[k])])) as Partial<Record<CharColumn, number>>, items };
  });
  let g: GmSession | undefined;
  try {
    if (before !== 'moderator' && before !== 'admin') await query((db) => db.setAccountRole(cfg.account, 'moderator'));
    await query(async (db) => {
      if (cols.length) await db.setCharacter(name, opts.fields!);
      for (const s of opts.slots ?? []) await db.clearItem(name, s.kind, s.slot);
      if (opts.seed) await opts.seed(db, name);
    });
    const c = await login(cfg, log);
    g = { cfg, name, c, log };
    await enterWorld(c, name, log);
    return await fn(g);
  } finally {
    // g.c, não a primeira conexão: o caso pode ter reconectado (gmRelog).
    g?.c.close();
    await sleep(SAVE_GRACE_MS);
    await query(async (db) => {
      if (cols.length) await db.setCharacter(name, orig.fields);
      for (const s of orig.items) {
        await db.clearItem(name, s.kind, s.slot);
        if (s.item?.index) await db.putItem(name, s.kind, s.slot, { index: s.item.index, eff: s.item.eff, expiresAt: s.item.expiresAt });
      }
      await db.setAccountRole(cfg.account, before === 'admin' ? 'admin' : before === 'moderator' ? 'moderator' : 'player');
    });
    log.info('conta GM restaurada', { role: before });
  }
}

/** Reconecta o GM (ex.: conferir o banco depois do save do logout). A role continua a do `withGm`. */
export async function gmRelog(g: GmSession): Promise<GameClient> {
  g.c.close();
  await sleep(SAVE_GRACE_MS);
  g.c = await login(g.cfg, g.log);
  await enterWorld(g.c, g.name, g.log);
  return g.c;
}
