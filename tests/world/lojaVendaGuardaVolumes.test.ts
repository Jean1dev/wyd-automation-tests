import { describe, expect, it } from 'vitest';
import {
  legacyBuyPrice, legacyCoinAfterSell, legacyDeposit, legacySellPrice, legacySellSteps, legacyWithdraw, MAX_COIN, PRICE, ITEM,
} from '../../src/world/quests/22-loja-venda-guarda-volumes.ts';

describe('quest 22: loja (_MSG_Buy.cpp / _MSG_Sell.cpp)', () => {
  it('compra com CityTax 10 cobra P + P·10/100 e o GuildTax é metade do imposto (SH-01)', () => {
    expect(legacyBuyPrice(1500, 10)).toEqual({ price: 1650, guildTax: 75 });
  });

  it('membro da guilda dona paga 7·(P+tax)/10 (SH-02)', () => {
    expect(legacyBuyPrice(1500, 10, true).price).toBe(1155);
  });

  it('CityTax 0 ou 30 não cobra imposto na compra (SH-12)', () => {
    expect(legacyBuyPrice(1500, 0).price).toBe(1500);
    expect(legacyBuyPrice(1500, 30).price).toBe(1500);
  });

  it('venda de Price 40.000 com taxa 10: 10.000 → 6.666 → 5.999 (SH-07)', () => {
    expect(legacySellSteps(PRICE[ITEM.lancaEscorpiao], 10)).toEqual([10_000, 6666, 5999]);
  });

  it('venda de Price 100.000 com taxa 10: 25.000 → 12.500 → 11.250 (SH-08)', () => {
    expect(legacySellSteps(PRICE[ITEM.elmoAco], 10)).toEqual([25_000, 12_500, 11_250]);
  });

  it('venda sem imposto (taxa 0) e com 30', () => {
    expect(legacySellPrice(40_000, 0)).toBe(6666);
    expect(legacySellPrice(40_000, 30)).toBe(4666);
    expect(legacySellPrice(20_000, 0)).toBe(5000);
  });

  it('venda satura o gold em 2G (SH-10)', () => {
    expect(legacyCoinAfterSell(1_999_999_000, 5000)).toBe(MAX_COIN);
    expect(legacyCoinAfterSell(100, 5000)).toBe(5100);
  });
});

describe('quest 22: baú (_MSG_Deposit.cpp / _MSG_Withdraw.cpp)', () => {
  it('depósito', () => {
    expect(legacyDeposit(1000, 0, 1000)).toBe('ok');
    expect(legacyDeposit(100, 0, 101)).toBe('cantDeposit');
    expect(legacyDeposit(10, 1_999_999_999, 2)).toBe('cant2G');
    expect(legacyDeposit(10, 0, -1)).toBe('cantDeposit');
  });

  it('retirada', () => {
    expect(legacyWithdraw(MAX_COIN, 1, 1)).toBe('cant2G');
    expect(legacyWithdraw(0, 5, 6)).toBe('cantWithdraw');
    expect(legacyWithdraw(0, 5, 5)).toBe('ok');
  });
});
