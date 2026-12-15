import { config as loadEnv } from 'dotenv';
import type { Credentials } from './bot/session.ts';
import { gameTarget, persistEnabled } from './persist/enabled.ts';
import { type FixedKey, envSuffix, getFixed, putFixed } from './persist/fixed.ts';

loadEnv({ quiet: true });

function need(k: string): string {
  const v = process.env[k]?.trim();
  if (!v) throw new Error(`variável ${k} ausente no .env (veja .env.example)`);
  return v;
}

export interface BotConfig extends Credentials {
  charPrefix: string;
  charClass: number;
}

/**
 * Configuração de uma conta do .env. A conta principal usa WYD_ACCOUNT/WYD_PASSWORD/WYD_PIN; a
 * segunda (cenários com dois jogadores) usa WYD_ACCOUNT_B/WYD_PASSWORD_B e WYD_PIN_B, a do
 * cenário do Arch usa WYD_ACCOUNT_ARCH/WYD_PASSWORD_ARCH e WYD_PIN_ARCH, e as dos cenários de
 * skills usam os sufixos _FOEMA, _BM, _HT e _TK, e a de GM (npm run gm:kefra) usa _GM. Os PINs caem no WYD_PIN quando vazios.
 */
export function loadConfig(which: FixedKey = 'a'): BotConfig {
  const sfx = which === 'a' ? '' : `_${which.toUpperCase()}`;
  const pin = sfx && !process.env[`WYD_PIN${sfx}`]?.trim() ? need('WYD_PIN') : need(`WYD_PIN${sfx}`);
  if (!/^\d{6}$/.test(pin)) throw new Error(`WYD_PIN${sfx} deve ter 6 dígitos`);
  return {
    target: gameTarget(),
    clientVersion: Number(process.env.WYD_CLIENT_VERSION ?? 12000),
    account: need(`WYD_ACCOUNT${sfx}`),
    password: need(`WYD_PASSWORD${sfx}`),
    pin,
    charPrefix: process.env.WYD_CHAR_PREFIX?.trim() || 'bot',
    charClass: Number(process.env.WYD_CHAR_CLASS ?? 0),
  };
}

/**
 * Como loadConfig, mas com a persistência ligada (--persist / WYD_PERSIST=1) a conta vem do banco
 * dos testes; se ainda não estiver lá, vem do .env e é guardada. Desligada, é o loadConfig.
 */
export async function resolveConfig(which: FixedKey = 'a'): Promise<BotConfig> {
  if (!persistEnabled()) return loadConfig(which);
  const saved = await getFixed(which);
  if (saved) {
    return {
      target: gameTarget(),
      clientVersion: Number(process.env.WYD_CLIENT_VERSION ?? 12000),
      ...saved,
      charPrefix: process.env.WYD_CHAR_PREFIX?.trim() || 'bot',
      charClass: Number(process.env.WYD_CHAR_CLASS ?? 0),
    };
  }
  let cfg: BotConfig;
  try {
    cfg = loadConfig(which);
  } catch (e) {
    const flag = which === 'a' ? '' : ` --${which === 'b' ? 'second' : which}`;
    throw new Error(`conta fixa "${which}" não está no banco dos testes nem no .env (WYD_ACCOUNT${envSuffix(which)}); crie com npm run account:create --${flag} --persist (${e instanceof Error ? e.message : e})`);
  }
  await putFixed(which, { account: cfg.account, password: cfg.password, pin: cfg.pin });
  return cfg;
}
