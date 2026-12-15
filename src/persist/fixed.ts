// Contas fixas do .env (WYD_ACCOUNT, _B, _ARCH, _FOEMA, _BM, _HT, _TK, _GM) guardadas no banco dos
// testes, com a chave do sufixo (a, b, arch, ...): com a persistência ligada, o banco vale mais que o .env.
import { gameTarget } from './enabled.ts';
import { store } from './store.ts';

export const FIXED_KEYS = ['a', 'b', 'arch', 'foema', 'bm', 'ht', 'tk', 'gm'] as const;
export type FixedKey = (typeof FIXED_KEYS)[number];

export interface FixedCreds {
  account: string;
  password: string;
  pin: string;
}

/** Sufixo das variáveis do .env para a chave: '' para a conta principal, _B, _ARCH, ... */
export const envSuffix = (k: FixedKey) => (k === 'a' ? '' : `_${k.toUpperCase()}`);

export async function getFixed(key: FixedKey): Promise<FixedCreds | undefined> {
  const s = await store();
  const r = await s.query('SELECT name, password, pin FROM wyd_tests.account WHERE target = $1 AND fixed_key = $2', [gameTarget(), key]);
  const x = r.rows[0];
  return x ? { account: x.name, password: x.password, pin: x.pin } : undefined;
}

/** Grava (ou troca) a conta fixa da chave. */
export async function putFixed(key: FixedKey, c: FixedCreds): Promise<void> {
  const s = await store();
  await s.query('BEGIN');
  try {
    // A chave passa para a conta nova; uma conta antiga com a mesma chave perde a chave (vira histórico).
    await s.query('UPDATE wyd_tests.account SET fixed_key = NULL, status = \'broken\', broken_reason = $3 WHERE target = $1 AND fixed_key = $2 AND name <> $4', [gameTarget(), key, `substituída como conta fixa ${key}`, c.account]);
    await s.query(
      `INSERT INTO wyd_tests.account (target, name, password, pin, fixed_key, status)
       VALUES ($1, $2, $3, $4, $5, 'free')
       ON CONFLICT (target, name) DO UPDATE SET password = EXCLUDED.password, pin = EXCLUDED.pin, fixed_key = EXCLUDED.fixed_key, status = 'free', broken_reason = NULL`,
      [gameTarget(), c.account, c.password, c.pin, key],
    );
    await s.query('COMMIT');
  } catch (e) {
    await s.query('ROLLBACK').catch(() => {});
    throw e;
  }
}
