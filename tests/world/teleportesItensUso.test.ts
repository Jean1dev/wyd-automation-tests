import { describe, expect, it } from 'vitest';
import {
  AFFECT_FILL, amountOf, barFits, divineEndOk, inBox, inPesadelo, legacyCharges, otherClan, PESADELO_SAVE, poeiraLevel,
  SCROLL_DEST, splitResult, splittable, TELEPORT, ERION_SAVE,
} from '../../src/world/quests/28-teleportes-itens-uso.ts';

describe('teleportes e itens de uso', () => {
  it('teleporte de Armia: grátis só para o Clan da zona 4', () => {
    expect(legacyCharges(0, 0)).toBe(false);
    expect(legacyCharges(7, 0)).toBe(true);
    expect(otherClan(0)).toBe(7);
    expect(otherClan(7)).toBe(8);
    expect(inBox({ x: 1046, y: 1726 }, TELEPORT.noatum)).toBe(true);
    expect(inBox({ x: 2117, y: 2101 }, TELEPORT.noatum)).toBe(false);
  });

  it('Pesadelo pelos blocos de 128', () => {
    expect(inPesadelo(PESADELO_SAVE)).toBe(true);
    expect(inPesadelo({ x: 1100, y: 300 })).toBe(true);
    expect(inPesadelo(ERION_SAVE)).toBe(false);
  });

  it('pilhas: quantidade, split e barras', () => {
    expect(amountOf({ index: 413, eff: [[61, 10]] })).toBe(10);
    expect(amountOf({ index: 413, eff: [] })).toBe(1);
    expect(amountOf(undefined)).toBe(0);
    expect(splittable(413)).toBe(true);
    expect(splittable(404)).toBe(false);
    expect(splitResult(10, 3)).toEqual([7, 3]);
    expect(splitResult(3, 3)).toBeUndefined();
    expect(barFits(0, 100_000_000)).toBe(true);
    expect(barFits(1_500_000_000, 1_000_000_000)).toBe(false);
  });

  it('Poeira de Fada sobe 1 nível por uso até o 399', () => {
    expect(poeiraLevel(100, 20)).toBe(120);
    expect(poeiraLevel(399, 1)).toBe(399);
    expect(poeiraLevel(398, 5)).toBe(399);
  });

  it('Divina de 7 dias vence em 8 dias', () => {
    const t = Date.UTC(2026, 11, 5, 12);
    expect(divineEndOk(t / 1000 + 8 * 86400 + 10, t, 8)).toBe(true);
    expect(divineEndOk(t / 1000 + 7 * 86400, t, 8)).toBe(false);
  });

  it('32 affects distintos sem 9, 15, 34 e os que tiram HP', () => {
    expect(new Set(AFFECT_FILL).size).toBe(32);
    for (const t of [9, 15, 20, 22, 23, 34]) expect(AFFECT_FILL).not.toContain(t);
    expect(inBox({ x: 1091, y: 1767 }, SCROLL_DEST.valeDeserto)).toBe(true);
  });
});
