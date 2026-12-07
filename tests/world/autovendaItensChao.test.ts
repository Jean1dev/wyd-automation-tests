import { describe, expect, it } from 'vitest';
import { inForbiddenRect, saleSplit, SPOT, village } from '../../src/world/quests/30-autovenda-itens-chao.ts';

describe('quest 30: autovenda', () => {
  it('imposto de 5% só a partir de 100000', () => {
    expect(saleSplit(1000)).toEqual({ tax: 0, net: 1000 });
    expect(saleSplit(99_999)).toEqual({ tax: 0, net: 99_999 });
    expect(saleSplit(100_000)).toEqual({ tax: 5000, net: 95_000 });
    expect(saleSplit(200_050)).toEqual({ tax: 10_000, net: 190_050 });
  });

  it('o retângulo proibido fica dentro de Armia; o ponto de fora não é cidade', () => {
    expect(village(SPOT.forbidden.x, SPOT.forbidden.y)).toBe(0);
    expect(inForbiddenRect(SPOT.forbidden.x, SPOT.forbidden.y)).toBe(true);
    expect(inForbiddenRect(2122, 2148)).toBe(false);
    expect(village(SPOT.outside.x, SPOT.outside.y)).toBe(-1);
    expect(village(2090, 2100)).toBe(0);
  });
});
