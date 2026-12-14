# 083 — Compositor: recusa sem a fala do legado

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#544](https://github.com/Jean1dev/w2pp-OpenWYD/issues/544) (o mesmo defeito da [#535](https://github.com/Jean1dev/w2pp-OpenWYD/issues/535), que o #541 corrigiu na Ailyn, no Tiny, na Agatha e na Shany)
**Cenário:** `npm run quest -- 29 --case CP-03` ([docs/quests/29-composicoes.md](../quests/29-composicoes.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `484ca66`)

## O que acontece

Em 2026-12-12T22:33:25Z, o `MSG_CombineItem` com o 747 no grid respondeu `CombineComplete 0`, não consumiu nada e não mandou texto. O legado manda antes "Há algo de errado na combinação.".

## Legado

`_MSG_CombineItem.cpp:46-52`.

## Go

`handler/combine.go:121-124` só chama `sendCombineComplete(..., combineInvalid)`.

## Onde corrigir

`d.sendClientMessage(w, s, msgWrongCombination)` antes do `CombineComplete`.
