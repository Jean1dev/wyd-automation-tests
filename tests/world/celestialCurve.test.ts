import { describe, expect, it } from 'vitest';
import { CEL_CURVE, celExp, celLevel, MAX_CLEVEL, RESET_EXP } from '../../src/world/quests/13-celestial-destravas.ts';

describe('curva do Celestial (g_pNextLevel_2)', () => {
  it('tem as 401 posições do legado, estritamente crescente', () => {
    expect(CEL_CURVE).toHaveLength(MAX_CLEVEL + 202);
    for (let i = 1; i < CEL_CURVE.length; i++) expect(CEL_CURVE[i]).toBeGreaterThan(CEL_CURVE[i - 1]);
  });
  it('bate com as âncoras do nextlevel.go', () => {
    expect(celExp(0)).toBe(0);
    expect(celExp(1)).toBe(20_000_000);
    expect(celExp(40)).toBe(800_000_000);
    expect(celExp(120)).toBe(2_400_000_000);
    expect(celExp(198)).toBe(3_960_000_000);
    expect(celExp(199)).toBe(4_000_000_000);
    expect(celExp(200)).toBe(4_020_000_000);
    expect(CEL_CURVE[400]).toBe(8_200_000_000);
  });
  it('recalcula o nível pela exp, até o MAX_CLEVEL', () => {
    expect(celLevel(celExp(40) - 1)).toBe(39);
    expect(celLevel(celExp(40))).toBe(40);
    expect(celLevel(celExp(120) - 1)).toBe(119);
    // O Reset do w2pp-OpenWYD#442: 2.219.000.000 − 20M cai no 109.
    expect(celLevel(2_219_000_000 - RESET_EXP)).toBe(109);
    expect(celLevel(celExp(199) + 30_000_000 - RESET_EXP)).toBe(199);
    expect(celLevel(9_000_000_000)).toBe(MAX_CLEVEL);
  });
});
