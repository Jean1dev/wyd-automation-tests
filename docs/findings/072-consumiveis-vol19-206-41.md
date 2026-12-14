# 072 — Fogos, Selo das Almas e Contratos de reino caem no rejectUnimplementedConsumable

**Situação (2026-12-13): corrigido** no [#515](https://github.com/Jean1dev/w2pp-OpenWYD/pull/515). Reteste depois do deploy `484ca66`: a quest 28 passa toda, menos o UI-04 (⏸️, #487) (`reports/2026-12-12T22-17-40-325Z-quest-28`).
**Issue:** [Jean1dev/w2pp-OpenWYD#479](https://github.com/Jean1dev/w2pp-OpenWYD/issues/479)
**Cenário:** `npm run quest -- 28 --case UI-12 --case UI-15 --case UI-17`; caso de teste [#31](https://github.com/Jean1dev/wyd-automation-tests/issues/31)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Report: `reports/2026-12-05T14-59-59-466Z-quest-28`.

| Caso | Horário (UTC) | Situação | Legado | Go |
|---|---|---|---|---|
| UI-17 | 15:26:33 | 1728 ×10 | emoção 100, pilha 9 | `MessageBoxOk` 39, pilha 10 |
| UI-12 | 15:24:46 | 3443 num Celestial | "Somente personagem Celestial." | `MessageBoxOk` 39 (`_NN_Cant_Use_That_Here`) |
| UI-15 | 15:25:53 | 436 (só Clan 7) com Clan 8 | "Somente para o mesmo Reino." | `MessageBoxOk` 39 |

## Comportamento esperado (legado)

`_MSG_UseItem.cpp:1710-1723` (Vol 19), `:5788-5820` (Vol 206), `:1872-1917` (Vol 41–49).

## Comportamento atual (Go)

Sem `case` para esses Vol: `handler/item.go:588-592` → `rejectUnimplementedConsumable`.
