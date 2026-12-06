# 046 — Poeira refina item no inventário, no baú e o rosto

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#481](https://github.com/Jean1dev/w2pp-OpenWYD/issues/481)
**Cenário:** `npm run quest -- 21 --case RF-09 --case RF-10 --case RF-19`
**Servidor:** tmServer Go (main `f0f79bf7`)

## O que acontece

| Caso | Horário (UTC, 2026-12-05) | Destino | Legado | Go |
|---|---|---|---|---|
| RF-09 | 14:58:10 | Espada_Curta no `Cargo[0]` | `_NN_Only_To_Equips`, poeira volta | refina para +1, poeira gasta |
| RF-10 | 18:28:40 | rosto (`Equip[0]`, item 1) | `_NN_Only_To_Equips` | o rosto vira +1 (`43:1`) |
| RF-19 | 14:59:41 | Espada_Curta no `Carry[1]` | `_NN_Only_To_Equips` (só selados refinam no inventário) | refina para +1 |

## Comportamento esperado (legado)

`_MSG_UseItem.cpp:169-334`: no inventário, só os selados refinam. `:338`: rosto, baú e `Equip[12..14]` dão `_NN_Only_To_Equips`.

## Onde corrigir

`handler/refine.go:125-200` (`refineItem`) não olha o `DestType`/`DestPos`.
