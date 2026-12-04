import { describe, expect, it } from 'vitest';
import { ITEM, mountCostume, SOUL_ORDERS, soulOf } from '../../src/world/quests/16-ehre.ts';

describe('Ehre', () => {
  it('traje de montaria grava 11 + (traje − 4190)', () => {
    expect(mountCostume(ITEM.trajeTigre)).toBe(11);
    expect(mountCostume(ITEM.trajeGalinha)).toBe(20);
  });

  it('reconhece só as 10 ordens da troca de alma', () => {
    expect(SOUL_ORDERS).toHaveLength(10);
    expect(soulOf([2441, 2441, 2441])).toBe(8);
    expect(soulOf([2441, 2442, 2443])).toBe(10);
    expect(soulOf([2441, 2441, 2442])).toBeUndefined();
    expect(soulOf([2443, 2442, 2441])).toBeUndefined();
  });
});
