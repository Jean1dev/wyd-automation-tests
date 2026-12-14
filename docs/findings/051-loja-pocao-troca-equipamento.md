# 051 — Loja de NPC: vende poção, ignora troca aberta e não vende item equipado

**Situação (2026-12-13): parcial.** A [#486](https://github.com/Jean1dev/w2pp-OpenWYD/issues/486) foi fechada pelo #510, mas a poção continua sendo vendida (SH-09): ver o [finding 081](081-venda-pocao-efvolatile.md) e a [#542](https://github.com/Jean1dev/w2pp-OpenWYD/issues/542). Reteste: `reports/2026-12-12T23-52-05-754Z-quest-22`.
**Issue:** [Jean1dev/w2pp-OpenWYD#486](https://github.com/Jean1dev/w2pp-OpenWYD/issues/486)
**Origem:** quest 22 (SH-06, SH-09, SH-11), `reports/2026-12-05T18-36-22-527Z-quest-22`
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

- Poção (`EF_VOLATILE` 1): o Go vende (a Poção de Cura rendeu 37). O legado recusa com `_NN_Cant_Sell_Potion` (`_MSG_Sell.cpp:134-140`).
- Troca aberta: o Go compra e vende normalmente (`handler/shop.go:56-77,148-163`). O legado desfaz a troca e recusa (`_MSG_Buy.cpp:32-43`, `_MSG_Sell.cpp:32-37`).
- `MSG_Sell` com `MyType 0` (equipamento): o Go ignora, porque só aceita `MyType 1` (`shop.go:157-159`). O legado vende e manda `SendEquip` (`_MSG_Sell.cpp:74-83,231-232`).

Fora desta issue: a venda que passa de 2G (SH-10) soma sem teto no Go. O legado satura em 2G. Esse quirk está na [#468](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468). O imposto da cidade na loja está documentado na [#469](https://github.com/Jean1dev/w2pp-OpenWYD/pull/469).

## Como verificar

`npm run quest -- 22 --case SH-06 --case SH-09 --case SH-11`
