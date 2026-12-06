# 076 — Autovenda aceita item EF_NOTRADE

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#490](https://github.com/Jean1dev/w2pp-OpenWYD/issues/490)
**Cenário:** `npm run quest -- 30 --case AT-03` ([docs/quests/30-autovenda-itens-chao.md](../quests/30-autovenda-itens-chao.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Report: `reports/2026-12-05T23-25-47-014Z-quest-30`. Às 23:26:22 UTC, 1101 com `EF_NOTRADE` 1 no baú[0]: a loja abre com o item, sem mensagem.

## Legado

`_MSG_SendAutoTrade.cpp:85-89`: `BASE_GetItemAbility(EF_NOTRADE)` ≠ 0 → "Este item não pode ser movimentado." (`_NN_Cant_MoveItem`, 379) e não abre.

## Go

`handler/autotrade.go:111-112`: `TODO(#115)`, sem checagem. A troca já checa (`trade.go:144`).
