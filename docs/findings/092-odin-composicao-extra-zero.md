# 092 — Odin, composição de sets: com `Extra` 0 o Go devolve o item base

**Status:** corrigido no [#556](https://github.com/Jean1dev/w2pp-OpenWYD/pull/556). Verificado no Railway em 2026-12-18 (OD-02, OD-10 e OD-12 ✅, tm-server `a9bcdede`).
**Issue:** [Jean1dev/w2pp-OpenWYD#555](https://github.com/Jean1dev/w2pp-OpenWYD/issues/555)
**Cenário:** `npm run quest -- 29 --case OD-10 --case OD-12 --case OD-02` ([docs/quests/29-composicoes.md](../quests/29-composicoes.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `3aa2300d`)

## O que acontece

Em 2026-12-15, entre 04:01:37 e 04:03:25 UTC, OD-10, OD-12 e OD-02 deram `CombineComplete 1`, e o `Item[1]` ficou na `InvenPos[1]` com a sanc zerada (21:421, 21:422, 21:413).

## Legado

`_MSG_CombineItemOdin.cpp:138` faz `Carry[InvenPos[1]].sIndex = g_pItemList[Item[0].sIndex].Extra` sem checagem. Com `Extra` 0, o slot fica vazio e a janela inteira some.

## Go

`handler/combine_odin.go:172-176` só troca o índice com `extra > 0`. Sem isso, devolve o item base.

## Onde corrigir

Copiar o legado (gravar `world.Item{}`) ou documentar a proteção como divergência intencional.
