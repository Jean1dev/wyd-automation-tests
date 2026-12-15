// Conexão com o banco dos testes (WYD_PERSIST_DATABASE_URL): uma por processo, aberta no primeiro
// uso, com o esquema aplicado na abertura. Os scripts que não saem por process.exit chamam closeStore.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { config as loadEnv } from 'dotenv';
import pg from 'pg';

loadEnv({ quiet: true });

const SCHEMA = readFileSync(join(import.meta.dirname, 'schema.sql'), 'utf8');
/** Trava do esquema: dois processos abrindo juntos não correm o CREATE ... IF NOT EXISTS ao mesmo tempo. */
const SCHEMA_LOCK = 7_331_001;

export function persistUrl(): string {
  const url = process.env.WYD_PERSIST_DATABASE_URL?.trim();
  if (!url) throw new Error('persistência ligada sem WYD_PERSIST_DATABASE_URL no .env (veja .env.example)');
  return url;
}

let shared: Promise<pg.Client> | undefined;

export function store(): Promise<pg.Client> {
  shared ??= open().then(
    (c) => {
      c.on('error', () => { shared = undefined; });
      c.on('end', () => { shared = undefined; });
      return c;
    },
    (e) => {
      shared = undefined;
      throw e;
    },
  );
  return shared;
}

async function open(): Promise<pg.Client> {
  const c = new pg.Client({ connectionString: persistUrl(), connectionTimeoutMillis: 15_000 });
  await c.connect();
  try {
    await c.query('SELECT pg_advisory_lock($1)', [SCHEMA_LOCK]);
    await c.query(SCHEMA);
    await c.query('SELECT pg_advisory_unlock($1)', [SCHEMA_LOCK]);
  } catch (e) {
    // Fechar a conexão também solta a trava.
    await c.end().catch(() => {});
    throw e;
  }
  return c;
}

export async function closeStore(): Promise<void> {
  const s = shared;
  shared = undefined;
  if (s) await (await s.catch(() => undefined))?.end().catch(() => {});
}
