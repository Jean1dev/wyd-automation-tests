# 047 — Pedra de Spinner em armadura errada não manda o texto 224

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#482](https://github.com/Jean1dev/w2pp-OpenWYD/issues/482)
**Cenário:** `npm run quest -- 21 --case RF-16`
**Servidor:** tmServer Go (main `f0f79bf7`)

## O que acontece

14:59:05 UTC de 2026-12-05: a 575 sobre a 1179 Armadura_Dourada(N), que tem `UniqueType` 1. Não chega `MessagePanel`; chega só o `SendItem` da 575. A pedra e a armadura ficam.

## Comportamento esperado (legado)

`_MSG_UseItem.cpp:1133-1136` e `:1202-1205`: `SendClientMessage(_NN_Only_Level1_Armor + Type)`, ou seja, "Disponível somente para Aço, Sombrio, Águia, Metal." (texto 224).

## Onde corrigir

`handler/item.go:1453-1455` (`useAdamantita`) usa `notify(NoticeCantRefineMore)`, um `MessageBoxOk` com código interno, sem texto.
