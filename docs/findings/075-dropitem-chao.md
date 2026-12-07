# 075 — DropItem leva o item para o chão

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#487](https://github.com/Jean1dev/w2pp-OpenWYD/issues/487)
**Cenário:** `npm run quest -- 30 --case CH-01` ([docs/quests/30-autovenda-itens-chao.md](../quests/30-autovenda-itens-chao.md)); caso de teste [#33](https://github.com/Jean1dev/wyd-automation-tests/issues/33)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Report: `reports/2026-12-05T18-33-49-385Z-quest-30`. Às 18:34:01 UTC, 1101 no `Carry[0]`, `DropItem` aos pés → `CNFDropItem`; depois do relog o `Carry[0]` está vazio.

## Esperado

O dono decidiu que não haverá itens largados no chão (comentário na #33). O legado de referência roda com `DropItem 0` (`Server.cpp:686,1460`): `_MSG_DropItem.cpp:52-53` sai sem efeito depois das travas de troca e autovenda.

## Go

`handler/item.go:30-74` não tem o gate (o #469 registra `isDropItem` ≡ 1).

## Onde corrigir

Sair sem efeito depois das travas de `dropItem` (ou pôr atrás de uma flag com default `false`).
