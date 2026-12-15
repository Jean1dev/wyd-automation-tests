// Histórico das execuções no banco dos testes (wyd_tests.run / case_result), com a persistência ligada.
//
// Não precisa de código nos cenários: reportDirFor abre a suíte, cada writeReportFile anota o relatório e
// o runMain grava tudo no fim. Viram casos os relatórios com `id` e `status` (um por caso, como os do
// npm run quest) e os itens de `cases` do relatório principal da suíte.
import { execFileSync } from 'node:child_process';
import { hostname } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { gameTarget, persistEnabled } from './enabled.ts';
import { store } from './store.ts';

const ROOT = join(import.meta.dirname, '..', '..');

interface Suite {
  suite: string;
  dir: string;
  startedAt: Date;
  /** Relatórios por pasta relativa à da suíte ('' = a própria pasta). */
  reports: Map<string, Record<string, unknown>>;
}

let current: Suite | undefined;

/** Abre a suíte desta execução (a primeira pasta de relatório criada). */
export function beginSuite(suite: string, dir: string): void {
  if (!persistEnabled() || current) return;
  current = { suite, dir: resolve(dir), startedAt: new Date(), reports: new Map() };
}

/** Anota um relatório gravado (o último gravado na mesma pasta vale). */
export function noteReport(dir: string, report: object): void {
  if (!current) return;
  const rel = relative(current.dir, resolve(dir));
  if (rel.startsWith('..')) return;
  current.reports.set(rel.replace(/\\/g, '/'), JSON.parse(JSON.stringify(report, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))));
}

export interface CaseRow {
  case_id: string;
  title?: string;
  type?: string;
  status: string;
  note?: string;
  error?: string;
  account?: string;
  char_name?: string;
  evidence?: unknown;
  started_at?: string;
  finished_at?: string;
}

const str = (v: unknown) => (typeof v === 'string' ? v : v === undefined || v === null ? undefined : String(v));

function asCase(r: Record<string, unknown>): CaseRow | undefined {
  if (typeof r.id !== 'string' || typeof r.status !== 'string') return undefined;
  return {
    case_id: r.id,
    title: str(r.title),
    type: str(r.type),
    status: r.status,
    note: str(r.note),
    error: str(r.error),
    account: str(r.account),
    char_name: str(r.char),
    evidence: r.evidence,
    started_at: str(r.startedAt),
    finished_at: str(r.finishedAt),
  };
}

/** Relatório principal (o da pasta da suíte, ou o summary do npm run quest) e os casos, sem repetir id. */
export function collect(reports: Map<string, Record<string, unknown>>): { main?: Record<string, unknown>; cases: CaseRow[] } {
  const main = reports.get('') ?? reports.get('summary');
  const byId = new Map<string, CaseRow>();
  for (const [path, r] of reports) {
    if (path === '' || path === 'summary') continue;
    const k = asCase(r);
    if (k) byId.set(k.case_id, k);
  }
  for (const item of Array.isArray(main?.cases) ? main.cases : []) {
    const k = item && typeof item === 'object' ? asCase(item as Record<string, unknown>) : undefined;
    if (k && !byId.has(k.case_id)) byId.set(k.case_id, k);
  }
  return { main, cases: [...byId.values()] };
}

function git(...args: string[]): string | undefined {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || undefined;
  } catch {
    return undefined;
  }
}

/** Grava a execução e os casos. Falhar aqui só avisa: o resultado do teste não muda. */
export async function flushResults(exitCode: number, warn: (msg: string, data: Record<string, unknown>) => void): Promise<number | undefined> {
  const s0 = current;
  current = undefined;
  if (!s0) return undefined;
  try {
    const { main, cases } = collect(s0.reports);
    const s = await store();
    const run = await s.query(
      `INSERT INTO wyd_tests.run (suite, target, git_sha, git_branch, host, args, started_at, finished_at, exit_code, report)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now(), $8, $9) RETURNING id`,
      [s0.suite, gameTarget(), git('rev-parse', 'HEAD'), git('rev-parse', '--abbrev-ref', 'HEAD'), hostname(), process.argv.slice(2), s0.startedAt, exitCode, main ? JSON.stringify(main) : null],
    );
    const runId = Number(run.rows[0].id);
    for (const k of cases) {
      await s.query(
        `INSERT INTO wyd_tests.case_result (run_id, suite, case_id, title, type, status, note, error, account, char_name, evidence, started_at, finished_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [runId, s0.suite, k.case_id, k.title, k.type, k.status, k.note, k.error, k.account, k.char_name, k.evidence === undefined ? null : JSON.stringify(k.evidence), k.started_at ?? null, k.finished_at ?? null],
      );
    }
    return runId;
  } catch (e) {
    warn('histórico não gravado no banco dos testes', { err: e instanceof Error ? e.message : String(e) });
    return undefined;
  }
}
