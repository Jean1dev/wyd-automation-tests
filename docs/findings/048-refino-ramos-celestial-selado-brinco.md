# 048 — Faltam os ramos de refino do Celestial, do selado e do brinco +9

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#483](https://github.com/Jean1dev/w2pp-OpenWYD/issues/483)
**Cenário:** `npm run quest -- 21 --case RF-12 --case RF-13 --case RF-14`
**Servidor:** tmServer Go (main `f0f79bf7`)

## O que acontece

Report: `reports/2026-12-05T18-28-34-741Z-quest-21`.

| Caso | Horário (UTC) | Item | Legado na falha | Go |
|---|---|---|---|---|
| RF-12 | 18:30:58 | 1005 Machado_Vanaheim +8 (`EF_MOBTYPE 3`), Lac | volta a +0 | falhou e ficou +8 com sucesso 1 |
| RF-13 | 18:31:05 | 1234 selado +8 no inventário, Lac | destruído | falhou e ficou +8 com sucesso 1 (também no banco) |
| RF-14 | 18:31:22 | 591 Brinco +9 no `Equip[8]`, Lac | 15 % sobe; na falha, destruído | recusa com `_NN_Cant_Refine_More` |

## Comportamento esperado (legado)

`_MSG_UseItem.cpp`:

- `:385-512` (Celestial): `g_pCelestialRate`, `rand() % 115` dobrado; na falha, `BASE_SetItemSanc(dest, 0, 0)`.
- `:225-330` (selado no inventário): mesma taxa; na falha, `BASE_ClearItem`.
- `:716-799` (brinco +9..+14 com Lac): 15 %; na falha, `BASE_ClearItem`.

## Onde corrigir

`handler/refine.go`. O comentário em `:121-124` já registra que esses ramos ficaram de fora.
