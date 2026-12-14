# 081 — Venda de poção: a recusa do #510 nunca dispara

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#542](https://github.com/Jean1dev/w2pp-OpenWYD/issues/542) (a [#486](https://github.com/Jean1dev/w2pp-OpenWYD/issues/486) foi fechada pelo #510, mas a correção não chega à produção)
**Cenário:** `npm run quest -- 22 --case SH-09` ([docs/quests/22-loja-venda-guarda-volumes.md](../quests/22-loja-venda-guarda-volumes.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `484ca66`)

## O que acontece

Em 2026-12-13T00:01:25Z, a Poção de Cura (400, `EF_VOLATILE 1`) foi vendida na Aki: o gold foi de 0 para 37, o Carry[0] ficou vazio e não veio nenhum texto. O legado responde "Poções não podem ser vendidas." e não vende.

## Legado

`_MSG_Sell.cpp:134-140` (`BASE_GetItemAbility(Item, EF_VOLATILE) == 1`).

## Go

`handler/shop.go:207` confere o `d.itemAbility(*item, efVolatile)`. O `itemAbility` (`item.go:2069`) lê o `itemEffects`, que só tem os efeitos do `efName` (`content/catalog.go:93`), e o `EF_VOLATILE` não está lá. Para as poções do catálogo, o resultado é sempre 0.

## Onde corrigir

`d.itemVolatiles[int(item.Index)] == 1`, como em `item.go:535` e `refine.go:150`.
