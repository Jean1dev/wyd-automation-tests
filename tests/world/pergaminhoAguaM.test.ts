import { describe, expect, it } from 'vitest';
import {
  binomPmf, binomTwoSided, bossDistributionOk, classifyBoss, ENTRANCE, inEntrance, inRoom, RETURN, ROOM, scrollOf,
} from '../../src/world/quests/25-pergaminho-agua-m.ts';

describe('pergaminho da Água M', () => {
  it('entrada é o quadrado 4×4 de (1964..1967, 1772..1775)', () => {
    expect(inEntrance(ENTRANCE.x, ENTRANCE.y)).toBe(true);
    expect(inEntrance(1964, 1772)).toBe(true);
    expect(inEntrance(1967, 1775)).toBe(true);
    // O /agua deixa em (1966,1770) e o retorno é (1965,1769): os dois fora do quadrado.
    expect(inEntrance(1966, 1770)).toBe(false);
    expect(inEntrance(RETURN.x, RETURN.y)).toBe(false);
  });

  it('salas ±8 e a central ±12', () => {
    expect(inRoom(0, 1250, 3682)).toBe(true);
    expect(inRoom(0, 1258, 3690)).toBe(true);
    expect(inRoom(0, 1259, 3682)).toBe(false);
    expect(inRoom(9, 1226, 3658)).toBe(true);
    expect(ROOM[8]).toEqual(ROOM[9]);
  });

  it('pergaminho de cada sala: 777..784', () => {
    expect(scrollOf(0)).toBe(777);
    expect(scrollOf(7)).toBe(784);
  });

  it('classifica o chefe pelos mobs da sala central', () => {
    expect(classifyBoss(['Cav._Mortal_', 'Tauron___', 'Tauron___'])).toBe(18);
    expect(classifyBoss(['Cav. Mortal', ...Array(7).fill('Tauron')])).toBe(19);
    expect(classifyBoss(['Gargula_Sabio_', 'Gargula_'])).toBe(20);
    expect(classifyBoss(Array(10).fill('Hidra_Dourada_'))).toBe(21);
    expect(classifyBoss(['Elfo_Negro_'])).toBeUndefined();
  });

  it('binomial', () => {
    let s = 0;
    for (let k = 0; k <= 20; k++) s += binomPmf(20, k, 0.4);
    expect(s).toBeCloseTo(1, 9);
    expect(binomTwoSided(20, 8, 0.4)).toBe(1);
    expect(binomTwoSided(20, 0, 0.4)).toBeLessThan(0.001);
  });

  it('aceita 8/2/2/8 e recusa um gerador só', () => {
    expect(bossDistributionOk({ 18: 8, 19: 2, 20: 2, 21: 8 }).ok).toBe(true);
    expect(bossDistributionOk({ 18: 7, 19: 3, 20: 1, 21: 9 }).ok).toBe(true);
    expect(bossDistributionOk({ 18: 20, 19: 0, 20: 0, 21: 0 }).ok).toBe(false);
    expect(bossDistributionOk({ 18: 8, 19: 2, 20: 2, 21: 7 }, 1).ok).toBe(false);
  });
});
