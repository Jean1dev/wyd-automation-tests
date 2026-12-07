import { describe, expect, it } from 'vitest';
import {
  absorbConsistent, adultBonus, amagoGrowthRate, amagoKey, amagoMountKey, binomialOk, criaGrowthLevel, ITEM, killCounts,
  killThreshold, mountEff, racaoKey, racaoMountKey, readMount,
} from '../../src/world/quests/18-vida-montaria.ts';

describe('vida da montaria', () => {
  it('codifica e lê o estado da montaria', () => {
    const m = { hp: 20000, level: 99, vit: 25, racao: 30, kills: 1 };
    expect(readMount(mountEff(m))).toEqual(m);
    expect(mountEff({ hp: 20000 })[0]).toEqual([0x20, 0x4e]);
    expect(readMount(mountEff({ hp: 0 })).hp).toBe(0);
  });
  it('remapeia a ração como o legado', () => {
    expect(racaoMountKey(ITEM.lobo)).toBe(racaoKey(ITEM.racaoLobo));
    expect(racaoMountKey(ITEM.lobo)).not.toBe(racaoKey(ITEM.racaoJavali));
    expect(racaoMountKey(ITEM.sleipnir)).toBe(9);
    expect(racaoKey(ITEM.racaoUnicornio)).toBe(9);
    expect(racaoKey(ITEM.racaoSleipnir)).not.toBe(9);
    expect(racaoMountKey(ITEM.svadilfari)).toBe(6);
  });
  it('remapeia o Âmago como o legado', () => {
    expect(amagoMountKey(ITEM.svadilfari)).toBe(10);
    expect(amagoKey(ITEM.amagoAndaluzN)).toBe(10);
    expect(amagoKey(ITEM.amagoSvadilfari)).not.toBe(10);
    expect(amagoMountKey(ITEM.criaLobo)).toBe(amagoKey(ITEM.amagoLobo));
    expect(amagoMountKey(ITEM.lobo)).not.toBe(amagoKey(ITEM.amagoPorco));
  });
  it('taxa do Âmago e nível de evolução', () => {
    expect(amagoGrowthRate(5)).toBe(100);
    expect(amagoGrowthRate(105)).toBe(80);
    expect(criaGrowthLevel(ITEM.criaPorco)).toBe(25);
    expect(criaGrowthLevel(ITEM.criaLobo)).toBe(100);
  });
  it('abates da cria', () => {
    expect(killThreshold(ITEM.criaPorco, 1)).toBe(26);
    expect(killThreshold(ITEM.criaLobo, 99)).toBe(144);
    expect(killCounts(1, 3)).toBe(true);
    expect(killCounts(10, 8)).toBe(false);
    expect(killCounts(99, 120)).toBe(true);
    expect(killCounts(100, 120)).toBe(false);
  });
  it('bônus da adulta', () => {
    expect(adultBonus(ITEM.lobo, readMount(mountEff({ level: 10 })))).toEqual({ damage: 225, magicRaw: 27, parry: 80, resist: 32, speed: 6 });
    expect(adultBonus(ITEM.porco, readMount(mountEff({})))).toMatchObject({ damage: 0, speed: 6 });
    expect(adultBonus(ITEM.lobo, readMount(mountEff({ hp: 0 })))).toMatchObject({ damage: 0, speed: 0 });
  });
  it('absorção e amostra', () => {
    expect(absorbConsistent(75, 25)).toBe(true);
    expect(absorbConsistent(75, 0)).toBe(false);
    expect(absorbConsistent(1, 1)).toBe(true);
    expect(binomialOk(40, 50, 0.8)).toBe(true);
    expect(binomialOk(10, 50, 0.8)).toBe(false);
  });
});
