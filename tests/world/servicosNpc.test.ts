import { describe, expect, it } from 'vitest';
import {
  CARBUNCLE_AFFECTS, carbuncleLegacyOk, CLASS_MASTER, CURANDEIRO_SPOT, curandeiroLegacy, governmentLegacy, ITEM, mestreHabReset,
  sapphireValue, SAY, scoreBonus, type Stats,
} from '../../src/world/quests/19-servicos-npc.ts';

describe('Mestre de Habilidade', () => {
  it('MH-01: FOR +150 perde 100 e o ScoreBonus sobe 100', () => {
    const s: Stats = [158, 4, 7, 6];
    const r = mestreHabReset(0, s);
    expect(r).toEqual([58, 4, 7, 6]);
    expect(scoreBonus(0, 99, r) - scoreBonus(0, 99, s)).toBe(100);
  });
  it('MH-07: atributos na base não mudam', () => {
    expect(mestreHabReset(0, [8, 4, 7, 6])).toEqual([8, 4, 7, 6]);
  });
  it('MH-08: FOR +250 em duas visitas sobra +50', () => {
    expect(mestreHabReset(0, mestreHabReset(0, [258, 4, 7, 6]))).toEqual([58, 4, 7, 6]);
  });
  it('safiras: 697 vale 1 e 4131 vale 10', () => {
    expect(sapphireValue([{ index: ITEM.pacoteSafiras }, { index: ITEM.safira }, { index: 1 }])).toBe(11);
  });
  it('textos com o custo', () => {
    expect(SAY.wantStatInit(30).test('100 pontos de atributos serão redistribuídos se trouxer 30 safiras.')).toBe(true);
    expect(SAY.needSapphire(30).test('Você precisa de 30 safiras.')).toBe(true);
  });
});

describe('Carbuncle', () => {
  it('Mortal 99 recebe, 100 e Celestial não', () => {
    expect(carbuncleLegacyOk(CLASS_MASTER.MORTAL, 99)).toBe(true);
    expect(carbuncleLegacyOk(CLASS_MASTER.MORTAL, 100)).toBe(false);
    expect(carbuncleLegacyOk(CLASS_MASTER.CELESTIAL, 5)).toBe(false);
  });
  it('quatro affects com o Time do legado', () => {
    expect(CARBUNCLE_AFFECTS.map((a) => a.time)).toEqual([64, 604, 604, 604]);
  });
});

describe('Governo', () => {
  it('GV-01: teto 150', () => expect(governmentLegacy(100, 140)).toEqual({ curKill: 0, pk: 150, converted: true }));
  it('GV-02: 99 não converte', () => expect(governmentLegacy(99, 75).converted).toBe(false));
  it('GV-03: uma conversão por clique', () => expect(governmentLegacy(250, 75)).toEqual({ curKill: 150, pk: 95, converted: true }));
});

describe('Curandeiro', () => {
  it('pontos de cada caso', () => {
    expect(curandeiroLegacy(CURANDEIRO_SPOT.cura.x, CURANDEIRO_SPOT.cura.y)).toBe('cura');
    expect(curandeiroLegacy(CURANDEIRO_SPOT.aproxime.x, CURANDEIRO_SPOT.aproxime.y)).toBe('aproxime');
    expect(curandeiroLegacy(CURANDEIRO_SPOT.fora.x, CURANDEIRO_SPOT.fora.y)).toBe('village');
  });
});
