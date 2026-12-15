-- Banco dos testes (WYD_PERSIST_DATABASE_URL). Tudo no schema wyd_tests: o schema public desse
-- banco tem tabelas de jogo (account, character, ...) que não são nossas e não são tocadas.
-- Idempotente: roda a cada conexão (e no npm run persist:migrate).
CREATE SCHEMA IF NOT EXISTS wyd_tests;

-- Contas de teste. fixed_key nulo = conta do pool (reusada pelos casos, um personagem por conta);
-- preenchido = conta fixa do .env (a, b, arch, foema, bm, ht, tk, gm).
CREATE TABLE IF NOT EXISTS wyd_tests.account (
  id            bigserial PRIMARY KEY,
  target        text        NOT NULL,
  name          text        NOT NULL,
  password      text        NOT NULL,
  pin           text        NOT NULL,
  fixed_key     text,
  char_name     text,
  char_class    smallint,
  -- Retrato do personagem logo depois de criado (colunas do character, itens, conta); o reset volta a ele.
  baseline      jsonb,
  status        text        NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'leased', 'broken')),
  leased_by     text,
  leased_until  timestamptz,
  released_at   timestamptz,
  uses          integer     NOT NULL DEFAULT 0,
  broken_reason text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_used_at  timestamptz,
  UNIQUE (target, name)
);
CREATE UNIQUE INDEX IF NOT EXISTS account_fixed_key ON wyd_tests.account (target, fixed_key) WHERE fixed_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS account_pool ON wyd_tests.account (target, char_class, status) WHERE fixed_key IS NULL;

-- Uma execução de suíte (npm run quest -- 03, npm run scenario:guild, ...).
CREATE TABLE IF NOT EXISTS wyd_tests.run (
  id          bigserial PRIMARY KEY,
  suite       text        NOT NULL,
  target      text        NOT NULL,
  git_sha     text,
  git_branch  text,
  host        text,
  args        text[]      NOT NULL DEFAULT '{}',
  started_at  timestamptz NOT NULL,
  finished_at timestamptz,
  exit_code   integer,
  report      jsonb
);
CREATE INDEX IF NOT EXISTS run_suite ON wyd_tests.run (suite, started_at DESC);

-- Um caso de uma execução.
CREATE TABLE IF NOT EXISTS wyd_tests.case_result (
  id          bigserial PRIMARY KEY,
  run_id      bigint      NOT NULL REFERENCES wyd_tests.run (id) ON DELETE CASCADE,
  suite       text        NOT NULL,
  case_id     text        NOT NULL,
  title       text,
  type        text,
  status      text        NOT NULL,
  note        text,
  error       text,
  account     text,
  char_name   text,
  evidence    jsonb,
  started_at  timestamptz,
  finished_at timestamptz
);
CREATE INDEX IF NOT EXISTS case_result_case ON wyd_tests.case_result (suite, case_id, run_id DESC);
