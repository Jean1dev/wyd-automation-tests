// Liga/desliga a persistência dos testes (banco próprio, WYD_PERSIST_DATABASE_URL), sempre opcional:
//   --persist        liga nesta execução
//   --no-persist     desliga nesta execução, mesmo com WYD_PERSIST=1
//   WYD_PERSIST=1    liga por padrão (no .env)
// Desligada, os testes fazem exatamente o que faziam antes: conta nova no portal a cada caso.
import { config as loadEnv } from 'dotenv';

loadEnv({ quiet: true });

const TRUE = /^(1|true|on|yes|sim)$/i;

export function persistEnabled(argv: readonly string[] = process.argv.slice(2), env: NodeJS.ProcessEnv = process.env): boolean {
  if (argv.includes('--no-persist')) return false;
  if (argv.includes('--persist')) return true;
  return TRUE.test(env.WYD_PERSIST?.trim() ?? '');
}

/** Servidor de jogo dos testes: as contas valem por servidor. */
export function gameTarget(env: NodeJS.ProcessEnv = process.env): string {
  return env.WYD_TARGET?.trim() || 'reseau.proxy.rlwy.net:56950';
}
