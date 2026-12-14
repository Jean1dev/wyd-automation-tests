# 070 — Teleporte de Armia cobra até do Clan dono da zona 4

**Situação (2026-12-13): corrigido** no [#518](https://github.com/Jean1dev/w2pp-OpenWYD/pull/518). Reteste depois do deploy `484ca66`: a quest 28 passa toda, menos o UI-04 (⏸️, #487) (`reports/2026-12-12T22-17-40-325Z-quest-28`).
**Issue:** [Jean1dev/w2pp-OpenWYD#477](https://github.com/Jean1dev/w2pp-OpenWYD/issues/477)
**Cenário:** `npm run quest -- 28 --case TP-03` ([docs/quests/28-teleportes-itens-uso.md](../quests/28-teleportes-itens-uso.md)); caso de teste [#31](https://github.com/Jean1dev/wyd-automation-tests/issues/31)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Report: `reports/2026-12-05T14-59-59-466Z-quest-28`.

| Caso | Horário (UTC) | Situação | Legado | Go |
|---|---|---|---|---|
| TP-01 | 15:00:12 | Clan 7, 1000 de gold, tile (2117,2101) | Noatum, gold −700 | ✅ (1046,1726), gold 300 |
| TP-02 | 15:00:38 | Clan 7, 699 de gold | `_NN_Not_Enough_Money` | ✅ |
| TP-03 | 15:00:54 | Clan 0 = `guild_zone` 4, 0 de gold | teleporta de graça | "Não possui gold suficiente." e fica |

## Comportamento esperado (legado)

`_MSG_ReqTeleport.cpp:34-37`: `if (g_pGuildZone[4].Clan == clan) goto label_tel;` pula a checagem e a cobrança.

## Comportamento atual (Go)

`handler/movement.go:281-302` cobra sempre; a zona 4 não é lida.

## Onde corrigir

`reqTeleport`: pular gold e cobrança quando `e.Clan` é o Clan da zona 4. Com a `guild_zone` 4 em 0 (hoje), o legado deixa todo personagem de Clan 0 passar de graça.
