// Banco dos testes (WYD_PERSIST_DATABASE_URL, schema wyd_tests): manutenção e consultas.
//
// Uso:
//   npm run persist:migrate                       # cria/atualiza as tabelas
//   npm run persist:import-env                    # guarda as contas fixas do .env (WYD_ACCOUNT, _B, _ARCH, ...)
//   npm run persist:accounts                      # pool e contas fixas deste WYD_TARGET (sem senhas)
//   npm run persist:history -- 03 [--case CV-06] [--limit 10]   # últimos resultados (quest NN ou nome da suíte)
//   npm run persist:release [-- --all]            # devolve ao pool as contas com empréstimo vencido (--all: todas)
import { mask } from '../src/bot/account.ts';
import { loadConfig } from '../src/config.ts';
import { gameTarget } from '../src/persist/enabled.ts';
import { FIXED_KEYS, envSuffix, putFixed } from '../src/persist/fixed.ts';
import { closeStore, store } from '../src/persist/store.ts';

const [cmd, ...rest] = process.argv.slice(2);
const opt = (f: string) => { const i = rest.indexOf(f); return i >= 0 ? rest[i + 1] : undefined; };

async function migrate(): Promise<void> {
  const s = await store(); // a abertura aplica o esquema
  const r = await s.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'wyd_tests' ORDER BY 1");
  console.log(`schema wyd_tests: ${r.rows.map((x) => x.table_name).join(', ')}`);
}

async function importEnv(): Promise<void> {
  for (const k of FIXED_KEYS) {
    if (!process.env[`WYD_ACCOUNT${envSuffix(k)}`]?.trim()) continue;
    try {
      const cfg = loadConfig(k);
      await putFixed(k, { account: cfg.account, password: cfg.password, pin: cfg.pin });
      console.log(`${k}\t${mask(cfg.account)}\tguardada`);
    } catch (e) {
      console.log(`${k}\tignorada: ${e instanceof Error ? e.message : e}`);
    }
  }
}

async function accounts(): Promise<void> {
  const s = await store();
  const r = await s.query(
    `SELECT fixed_key, name, char_name, char_class, status, uses, leased_by, leased_until, last_used_at, broken_reason
     FROM wyd_tests.account WHERE target = $1 ORDER BY fixed_key NULLS LAST, char_class, status, id`,
    [gameTarget()],
  );
  console.log(`target ${gameTarget()}: ${r.rowCount} contas`);
  for (const x of r.rows) {
    const who = x.fixed_key ? `fixa:${x.fixed_key}` : `pool:classe ${x.char_class}`;
    const lease = x.status === 'leased' ? ` até ${x.leased_until?.toISOString()} (${x.leased_by})` : '';
    const broken = x.status === 'broken' ? ` (${x.broken_reason})` : '';
    console.log(`${who}\t${mask(x.name)}\t${x.char_name ?? '-'}\t${x.status}${lease}${broken}\tusos ${x.uses}\túltimo uso ${x.last_used_at?.toISOString() ?? '-'}`);
  }
}

async function history(): Promise<void> {
  const what = rest.find((a, i) => !a.startsWith('--') && !['--case', '--limit'].includes(rest[i - 1]));
  if (!what) throw new Error('uso: npm run persist:history -- <NN | suíte> [--case ID] [--limit N]');
  const suite = /^\d{2}$/.test(what) ? `quest-${what}` : what;
  const limit = Number(opt('--limit') ?? 10);
  const s = await store();
  const runs = await s.query(
    'SELECT id, started_at, exit_code, git_sha, git_branch FROM wyd_tests.run WHERE suite = $1 AND target = $2 ORDER BY started_at DESC LIMIT $3',
    [suite, gameTarget(), limit],
  );
  if (!runs.rowCount) {
    console.log(`nenhuma execução de ${suite} em ${gameTarget()}`);
    return;
  }
  const ids = runs.rows.map((x) => Number(x.id));
  const cases = await s.query(
    `SELECT run_id, case_id, status, note, error FROM wyd_tests.case_result WHERE run_id = ANY($1::bigint[]) ${opt('--case') ? 'AND case_id = $2' : ''} ORDER BY case_id`,
    opt('--case') ? [ids, opt('--case')] : [ids],
  );
  for (const run of runs.rows) {
    console.log(`\n# run ${run.id}  ${run.started_at.toISOString()}  saída ${run.exit_code ?? '?'}  ${run.git_branch ?? ''}@${(run.git_sha ?? '').slice(0, 7)}`);
    for (const k of cases.rows.filter((x) => Number(x.run_id) === Number(run.id))) {
      console.log(`${k.case_id}\t${k.status}${k.note ? `\t${k.note}` : ''}${k.error ? `\terro: ${k.error}` : ''}`);
    }
  }
}

async function release(): Promise<void> {
  const s = await store();
  const r = await s.query(
    `UPDATE wyd_tests.account SET status = 'free', leased_by = NULL, leased_until = NULL, released_at = now()
     WHERE target = $1 AND status = 'leased' ${rest.includes('--all') ? '' : 'AND leased_until < now()'} RETURNING name`,
    [gameTarget()],
  );
  console.log(`${r.rowCount} conta(s) devolvida(s) ao pool${r.rowCount ? `: ${r.rows.map((x) => mask(x.name)).join(', ')}` : ''}`);
}

const CMDS: Record<string, () => Promise<void>> = { migrate, 'import-env': importEnv, accounts, history, release };

const fn = cmd ? CMDS[cmd] : undefined;
if (!fn) {
  console.error(`uso: tsx scripts/persist.ts ${Object.keys(CMDS).join('|')}`);
  process.exit(2);
}
try {
  await fn();
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await closeStore();
}
