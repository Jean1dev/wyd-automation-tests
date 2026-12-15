// Vira o estado do Kefra no mundo com o /gm kefra do tmServer (w2pp-OpenWYD#450/#451), para os
// casos da quest 14 que dependem dele (SC-12…SC-15).
//
// Uso: npm run gm:kefra -- derrotado|vivo|status
//
// Exige a conta de GM no .env (WYD_ACCOUNT_GM/WYD_PASSWORD_GM, npm run account:create -- --gm)
// com account.role 'moderator' ou 'admin' no banco: o servidor ignora em silêncio o /gm de quem
// não é GM. Com WYD_DATABASE_URL, confere o kefra_state antes e depois.
//
// Cuidado: o estado é global. Com o Kefra vivo o EXP de PvE de todos cai pela metade, e derrotado
// abre a cidade; volte ao estado anterior ao fim dos testes.
import { Logger } from '../src/client/logger.ts';
import { resolveConfig } from '../src/config.ts';
import { createCharacter, enterWorld, login } from '../src/bot/session.ts';
import { sleep } from '../src/bot/util.ts';
import { loadDbConfig, withDb } from '../src/db/seed.ts';
import { Op } from '../src/protocol/opcodes.ts';
import * as P from '../src/protocol/packets.ts';

const arg = process.argv[2] ?? 'status';
if (!['derrotado', 'vivo', 'status'].includes(arg)) {
  console.error('uso: npm run gm:kefra -- derrotado|vivo|status');
  process.exit(2);
}

const log = new Logger('gm-kefra');
const cfg = await resolveConfig('gm');
const db = process.env.WYD_DATABASE_URL?.trim() ? loadDbConfig() : undefined;
const state = async () => (db ? withDb(db, (d) => d.kefraState()) : undefined);

log.info('kefra_state antes', { state: await state() });

let c = await login(cfg, log);
let name = c.selChars[0]?.name;
if (!name) {
  name = `${cfg.charPrefix}gm${Math.random().toString(36).slice(2, 8)}`;
  await createCharacter(c, name, cfg.charClass, log);
  c.close();
  c = await login(cfg, log);
}
await enterWorld(c, name, log);

const since = c.mark;
c.send(Op.MessageWhisper, P.whisper('gm', arg === 'status' ? 'kefra' : `kefra ${arg}`));
await sleep(3000);
const texts = c.framesSince(since)
  .filter((f) => f.header.type === Op.MessagePanel || f.header.type === Op.MessageChat)
  .map((f) => P.parseText(f.body));
log.info('resposta do /gm kefra', { arg, texts });
c.close();

const after = await state();
log.info('kefra_state depois', { state: after });
if (!texts.length) {
  console.error('sem resposta do servidor: a conta é GM (account.role)?');
  process.exit(1);
}
if (after && arg !== 'status' && after.defeated !== (arg === 'derrotado')) {
  console.error(`kefra_state não mudou para ${arg}`);
  process.exit(1);
}
process.exit(0);
