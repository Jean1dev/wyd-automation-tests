import { describe, expect, it } from 'vitest';
import {
  amountOf, foldedChance, plainChance, sancGem, sancLevel, sancPity, sancValue, withinBinomial,
} from '../../src/world/quests/21-refinacao-ori-lac.ts';

describe('refinação Ori/Lac', () => {
  it('codifica o EF_SANC como o BASE_SetItemSanc', () => {
    expect(sancValue(0)).toBe(0);
    expect(sancValue(6, 10)).toBe(106);
    expect(sancValue(10, 1)).toBe(231);
    expect(sancValue(11, 1)).toBe(235);
  });
  it('lê nível, sucesso acumulado e jóia', () => {
    expect(sancLevel([[43, 106], [0, 0], [0, 0]])).toBe(6);
    expect(sancPity([[43, 106], [0, 0], [0, 0]])).toBe(10);
    expect(sancLevel([[2, 5], [43, 231], [0, 0]])).toBe(10);
    expect(sancGem([[2, 5], [43, 235], [0, 0]])).toBe(1);
    expect(sancLevel([[2, 5], [43, 235], [0, 0]])).toBe(11);
    expect(sancGem([[43, 8], [0, 0], [0, 0]])).toBe(-1);
    expect(sancLevel([[0, 0], [0, 0], [0, 0]])).toBe(0);
    // A faixa 116..125 vence o EF_SANC.
    expect(sancLevel([[43, 3], [118, 5], [0, 0]])).toBe(5);
  });
  it('lê a pilha', () => {
    expect(amountOf({ index: 413, eff: [[61, 20], [0, 0], [0, 0]] })).toBe(20);
    expect(amountOf({ index: 413, eff: [[0, 0], [0, 0], [0, 0]] })).toBe(1);
    expect(amountOf({ index: 0, eff: [] })).toBe(0);
  });
  it('calcula as chances dos dois sorteios', () => {
    expect(plainChance(15)).toBeCloseTo(0.16);
    expect(plainChance(100)).toBe(1);
    expect(plainChance(0)).toBe(0);
    expect(foldedChance(70)).toBeCloseTo(71 / 115);
    expect(foldedChance(100)).toBe(1);
  });
  it('aceita contagens perto da média da binomial', () => {
    expect(withinBinomial(10, 60, 0.16)).toBe(true);
    expect(withinBinomial(0, 60, 0.16)).toBe(false);
    expect(withinBinomial(30, 60, 0.16)).toBe(false);
  });
});
