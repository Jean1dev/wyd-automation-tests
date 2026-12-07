# 067 — Água: o portal da entrada não responde _NN_Only_By_Water_Scroll

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#475](https://github.com/Jean1dev/w2pp-OpenWYD/issues/475)
**Cenário:** `npm run quest -- 25 --case AQ-08` ([docs/quests/25-pergaminho-agua-m.md](../quests/25-pergaminho-agua-m.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Às 14:51:38 UTC (`reports/2026-12-05T14-51-06-757Z-quest-25/AQ-08.json`), um `ReqTeleport` em (1965,1773) não teve resposta: nem teleporte, nem texto.

## Legado

`_MSG_ReqTeleport.cpp:25-29`: no quadrado X/4 == 491, Y/4 == 443, responde `_NN_Only_By_Water_Scroll` "Requer o uso do Pergaminho da Água para entrar na Zona Elemental." e retorna.

## Go

`handler/movement.go:227` `reqTeleport` não trata o quadrado e sai calado.

## Onde corrigir

Tratar o quadrado no início de `reqTeleport`, com `sendClientMessage`.
