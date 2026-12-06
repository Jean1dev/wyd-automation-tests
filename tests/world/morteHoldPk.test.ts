import { describe, expect, it } from 'vitest';
import { deathLoss, expMulti, flagCombos, lostPkField, lostPkKingdom, soloExp } from '../../src/world/quests/23-morte-hold-pk.ts';

describe('morte: perda de EXP do legado', () => {
  it('MO-01: Mortal 34 não perde', () => expect(deathLoss(34, 75, false)).toBe(0));
  it('MO-02: Mortal 35 para mob: 5·(209687−192215)/22', () => expect(deathLoss(35, 75, false)).toBe(5 * Math.trunc(17472 / 22)));
  it('MO-03: Mortal 60 para jogador: (5·faixa/35)/6', () => expect(deathLoss(60, 75, true)).toBe(Math.trunc((5 * Math.trunc(67035 / 35)) / 6)));
  it('PK 11..25 multiplica por 3', () => expect(deathLoss(35, 20, false)).toBe(3 * 794));
});

describe('CP do matador', () => {
  it('PK-01: vítima 75 → −9', () => expect(lostPkField(75)).toBe(-9));
  it('PK-02: capa 548/549 → −27 (×3 depois do teto)', () => expect(lostPkField(75, { cape: true })).toBe(-27));
  it('PK-03: vítima Guilty → 0', () => expect(lostPkField(60, { guilty: true })).toBe(0));
  it('PK-06: reinos opostos com vítima 50 → −7 (campo daria −6)', () => {
    expect(lostPkKingdom(50)).toBe(-7);
    expect(lostPkField(50)).toBe(-6);
  });
});

describe('GetExpApply', () => {
  it('XP-03: 60 contra 40 → 34%', () => expect(expMulti(60, 40)).toBe(34));
  it('XP-04: 48 (exibido 49) contra 32 → 67% sem a penalidade; 49 já penaliza', () => {
    expect(expMulti(48, 32)).toBe(67);
    expect(expMulti(49, 32)).toBe(32);
  });
  it('XP-07: teto de 200%', () => expect(expMulti(1, 4)).toBe(200));
  it('soloExp com as flags do port (Kefra vivo, sem evento)', () => {
    const f = flagCombos(false)[0];
    // isExp 1664 → 450·1664/90 = 8320 → ×0,6 = 4992 → teto 1664 → ÷2 = 832 → −15% = 708
    expect(soloExp(4895, 60, 34, f)).toBe(708);
  });
});
