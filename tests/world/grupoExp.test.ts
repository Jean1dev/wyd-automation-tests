import { describe, expect, it } from 'vitest';
import {
  CM, expApplyMortal, goLevelOk, inHalfGrid, legacyAcceptOk, legacyInviteOk, legacyMemberExp, sameText, SEED, TEXT,
} from '../../src/world/quests/24-grupo-exp.ts';

const mortal = (level: number) => ({ classMaster: CM.MORTAL, level });
const celestial = (level: number) => ({ classMaster: CM.CELESTIAL, level });

describe('grupo: nível no legado', () => {
  it('PT-02: Mortal 10 convida Celestial 11 (210) recusa e Celestial 10 (209) passa', () => {
    expect(legacyInviteOk(mortal(SEED.pt02.leader), celestial(SEED.pt02.celestialRefused))).toBe(false);
    expect(legacyInviteOk(mortal(SEED.pt02.leader), celestial(SEED.pt02.celestialAccepted))).toBe(true);
    expect(legacyAcceptOk(mortal(SEED.pt02.leader), celestial(SEED.pt02.celestialAccepted))).toBe(true);
  });
  it('PT-03: mesmo ClassMaster passa em qualquer diferença', () => {
    expect(legacyInviteOk(mortal(1), mortal(250))).toBe(true);
    expect(legacyAcceptOk(mortal(1), mortal(250))).toBe(true);
  });
  it('PT-08: líder Celestial 10 e Mortal 9: o convite passa (+199) e o aceite recusa (+200)', () => {
    expect(legacyInviteOk(celestial(10), mortal(SEED.pt08.mortalRefused))).toBe(true);
    expect(legacyAcceptOk(celestial(10), mortal(SEED.pt08.mortalRefused))).toBe(false);
    expect(legacyInviteOk(celestial(10), mortal(SEED.pt08.mortalAccepted))).toBe(true);
    expect(legacyAcceptOk(celestial(10), mortal(SEED.pt08.mortalAccepted))).toBe(true);
  });
  it('Go: nível cru com diferença < 100 aceita os pares que o legado recusa', () => {
    expect(goLevelOk(mortal(10), celestial(11))).toBe(true);
    expect(goLevelOk(celestial(10), mortal(9))).toBe(true);
    expect(goLevelOk(mortal(10), { classMaster: CM.ARCH, level: 110 })).toBe(false);
  });
});

describe('grupo: EXP do membro no legado', () => {
  it('GetExpApply do Mortal', () => {
    expect(expApplyMortal(295, 3, 3)).toBe(295);
    expect(expApplyMortal(295, 5, 3)).toBe(Math.trunc((295 * 66 + 1) / 100));
  });
  it('EXP de um Porco para um membro nível 3 com os defaults do port', () => {
    const alive = legacyMemberExp({ exp: 295, level: 3 }, 3, { doubleMode: false, newbieEvent: false, kefraLive: false });
    const dead = legacyMemberExp({ exp: 295, level: 3 }, 3, { doubleMode: false, newbieEvent: false, kefraLive: true });
    // 450*295/33 = 4022; ×0,6 = 2413; ÷2 = 1206; −15% = 1026.
    expect(alive).toBe(1026);
    expect(dead).toBe(2052);
  });
  it('HALFGRID de 16 tiles', () => {
    expect(inHalfGrid({ x: 100, y: 100 }, { x: 116, y: 84 })).toBe(true);
    expect(inHalfGrid({ x: 100, y: 100 }, { x: 117, y: 100 })).toBe(false);
  });
  it('textos tolerantes a acento', () => {
    expect(sameText('O grupo esta cheio.', TEXT.partysFull)).toBe(true);
  });
});
