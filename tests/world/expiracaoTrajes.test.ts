import { describe, expect, it } from 'vitest';
import { stampedDays } from '../../src/world/quests/17-expiracao-trajes.ts';

describe('expiração de trajes', () => {
  const now = new Date('2026-12-04T12:00:00Z');
  it('aceita o carimbo de 30 dias com 1 dia de folga', () => {
    expect(stampedDays(new Date('2027-01-03T12:00:00Z'), now)).toBe(true);
    expect(stampedDays(new Date('2027-01-04T06:00:00Z'), now)).toBe(true);
  });
  it('recusa sem data ou fora do prazo', () => {
    expect(stampedDays(undefined, now)).toBe(false);
    expect(stampedDays(new Date('2026-12-11T12:00:00Z'), now)).toBe(false);
  });
});
