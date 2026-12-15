// Conta + personagem para um caso de teste.
//
// Persistência desligada (padrão): conta nova no portal e personagem novo, como sempre foi.
// Ligada (--persist / WYD_PERSIST=1): pega uma conta livre do pool (wyd_tests.account) com um
// personagem da classe pedida, devolve o personagem ao retrato de quando foi criado (reset pelo
// banco do jogo) e a empresta até o release. Sem conta livre, cria uma e a guarda no pool.
import { hostname } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Logger } from '../client/logger.ts';
import type { BotConfig } from '../config.ts';
import { signupAccount } from '../bot/account.ts';
import { createCharacter, login } from '../bot/session.ts';
import { type CharSnapshot, type DbConfig, CharacterGoneError, withDb } from '../db/seed.ts';
import { newCharName } from '../scenarios/common.ts';
import { gameTarget, persistEnabled } from './enabled.ts';
import { store } from './store.ts';

/** Espera o servidor salvar o personagem depois do logout (o save grava por cima do banco do jogo). */
export const SAVE_GRACE_MS = 6000;
/** Empréstimo de uma conta do pool; depois disso, uma execução morta no meio não a prende mais. */
const LEASE_MIN = Number(process.env.WYD_PERSIST_LEASE_MIN?.trim() || 120);

export interface ProvidedChar {
  cfg: BotConfig;
  char: string;
  /** Veio do pool (já existia) ou foi criada agora. */
  reused: boolean;
  /** Devolve a conta ao pool (no-op sem persistência). Chame depois de fechar o cliente. */
  release(): Promise<void>;
}

export interface ProvideOpts {
  charClass: number;
  /** Banco do jogo: o reset e o retrato passam por ele. */
  game: DbConfig;
  log: Logger;
  /** Quem pegou a conta (suíte/caso), para o persist:accounts. */
  purpose: string;
}

interface PoolRow {
  id: number;
  name: string;
  password: string;
  pin: string;
  char_name: string;
  char_class: number;
  baseline: CharSnapshot | null;
  released_at: Date | null;
}

function botConfig(acc: { account: string; password: string; pin: string }, charClass: number): BotConfig {
  return {
    target: gameTarget(),
    clientVersion: Number(process.env.WYD_CLIENT_VERSION ?? 12000),
    ...acc,
    charPrefix: process.env.WYD_CHAR_PREFIX?.trim() || 'bot',
    charClass,
  };
}

/** Conta nova no portal e personagem novo nela (criado na seleção, sem save de logout pendente). */
async function fresh(charClass: number, log: Logger): Promise<{ cfg: BotConfig; char: string }> {
  const acc = await signupAccount();
  const cfg = botConfig(acc, charClass);
  const char = newCharName(cfg.charPrefix);
  const sel = await login(cfg, log);
  try {
    await createCharacter(sel, char, charClass, log);
  } finally {
    sel.close();
  }
  return { cfg, char };
}

const noop = async () => {};

export async function provideChar(o: ProvideOpts): Promise<ProvidedChar> {
  if (!persistEnabled()) {
    const f = await fresh(o.charClass, o.log);
    o.log.info('conta nova', { account: f.cfg.account, char: f.char });
    return { ...f, reused: false, release: noop };
  }

  for (;;) {
    const row = await lease(o.charClass, o.purpose);
    if (!row) break;
    try {
      const wait = row.released_at ? SAVE_GRACE_MS - (Date.now() - row.released_at.getTime()) : 0;
      if (wait > 0) await sleep(wait);
      if (!row.baseline) throw new CharacterGoneError('conta do pool sem retrato do personagem');
      await withDb(o.game, (db) => db.resetCharacter(row.char_name, row.baseline!));
      o.log.info('conta do pool', { account: row.name, char: row.char_name, reset: true });
      return { cfg: botConfig({ account: row.name, password: row.password, pin: row.pin }, row.char_class), char: row.char_name, reused: true, release: () => release(row.id) };
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      if (!(e instanceof CharacterGoneError)) {
        // Erro do banco do jogo (não da conta): devolve a conta e deixa o caso falhar.
        await release(row.id);
        throw e;
      }
      o.log.warn('conta do pool inutilizável; marcada broken', { account: row.name, err: why });
      await markBroken(row.id, why);
    }
  }

  const f = await fresh(o.charClass, o.log);
  const baseline = await withDb(o.game, (db) => db.snapshotCharacter(f.char));
  const s = await store();
  const r = await s.query(
    `INSERT INTO wyd_tests.account (target, name, password, pin, char_name, char_class, baseline, status, leased_by, leased_until, last_used_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'leased', $8, now() + make_interval(mins => $9), now()) RETURNING id`,
    [f.cfg.target, f.cfg.account, f.cfg.password, f.cfg.pin, f.char, o.charClass, JSON.stringify(baseline), leasedBy(o.purpose), LEASE_MIN],
  );
  const id = Number(r.rows[0].id);
  o.log.info('conta nova (guardada no pool)', { account: f.cfg.account, char: f.char });
  return { ...f, reused: false, release: () => release(id) };
}

const leasedBy = (purpose: string) => `${purpose} pid ${process.pid}@${hostname()}`;

/** Empresta uma conta livre (ou com empréstimo vencido) da classe, de forma atômica entre processos. */
async function lease(charClass: number, purpose: string): Promise<PoolRow | undefined> {
  const s = await store();
  const r = await s.query(
    `UPDATE wyd_tests.account SET status = 'leased', leased_by = $3, leased_until = now() + make_interval(mins => $4), last_used_at = now()
     WHERE id = (
       SELECT id FROM wyd_tests.account
       WHERE target = $1 AND fixed_key IS NULL AND char_class = $2
         AND (status = 'free' OR (status = 'leased' AND leased_until < now()))
       ORDER BY released_at NULLS FIRST, id
       FOR UPDATE SKIP LOCKED LIMIT 1
     )
     RETURNING id, name, password, pin, char_name, char_class, baseline, released_at`,
    [gameTarget(), charClass, leasedBy(purpose), LEASE_MIN],
  );
  const x = r.rows[0];
  return x ? { ...x, id: Number(x.id), char_class: Number(x.char_class) } : undefined;
}

async function release(id: number): Promise<void> {
  const s = await store();
  await s.query(
    `UPDATE wyd_tests.account SET status = 'free', leased_by = NULL, leased_until = NULL, released_at = now(), uses = uses + 1
     WHERE id = $1 AND status = 'leased'`,
    [id],
  );
}

async function markBroken(id: number, reason: string): Promise<void> {
  const s = await store();
  await s.query("UPDATE wyd_tests.account SET status = 'broken', broken_reason = $2, leased_by = NULL, leased_until = NULL WHERE id = $1", [id, reason]);
}
