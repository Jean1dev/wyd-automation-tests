import { describe, expect, it } from 'vitest';
import {
  entryOpen, entryTimer, inMap, inOrigin, parseNig, parseNt, roundMinute, secondsUntilRound,
} from '../../src/world/quests/31-pesadelos.ts';

describe('Pesadelos', () => {
  it('janelas de entrada do legado', () => {
    for (const m of [0, 3, 20, 23, 40, 43]) expect(entryOpen(0, m)).toBe(true);
    for (const m of [4, 10, 19, 24, 39, 44, 59]) expect(entryOpen(0, m)).toBe(false);
    for (const m of [5, 8, 25, 28, 45, 48]) expect(entryOpen(1, m)).toBe(true);
    for (const m of [0, 4, 9, 24, 29, 49, 59]) expect(entryOpen(1, m)).toBe(false);
    for (const m of [10, 13, 30, 33, 50, 53]) expect(entryOpen(2, m)).toBe(true);
    for (const m of [0, 9, 14, 29, 34, 54, 59]) expect(entryOpen(2, m)).toBe(false);
  });

  it('timer = 240 − passados', () => {
    expect(entryTimer(0, 0, 0)).toBe(240);
    expect(entryTimer(0, 21, 30)).toBe(150);
    expect(entryTimer(2, 53, 59)).toBe(1);
    expect(roundMinute(1, 4)).toBe(19);
  });

  it('segundos até um minuto da rodada', () => {
    expect(secondsUntilRound(0, 59, 30, 0)).toBe(30);
    expect(secondsUntilRound(0, 0, 0, 0)).toBe(0);
    expect(secondsUntilRound(0, 2, 0, 4)).toBe(120);
    expect(secondsUntilRound(2, 9, 0, 0)).toBe(60);
    expect(secondsUntilRound(0, 5, 0, 0)).toBe(900);
  });

  it('blocos de origem e do mapa', () => {
    expect(inOrigin(0, 2461, 2003)).toBe(true); // /erion
    expect(inOrigin(1, 2100, 2100)).toBe(true); // /armia
    expect(inOrigin(2, 2500, 1716)).toBe(true); // /azran
    expect(inOrigin(0, 2100, 2100)).toBe(false);
    expect(inMap(0, 1304, 335)).toBe(true);
    expect(inMap(1, 1083, 308)).toBe(true);
    expect(inMap(2, 1204, 152)).toBe(true);
  });

  it('/nig e /nt', () => {
    expect(parseNig('!!140503')).toEqual({ h: 14, m: 5, s: 3 });
    expect(parseNig('x')).toBeUndefined();
    expect(parseNt('Você pode usar isto 26 vezes.')).toBe(26);
  });
});
