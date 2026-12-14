# 071 — Pergaminhos do Vale do Deserto, Vale Congelado e Fama da Guild sem efeito

**Situação (2026-12-13): corrigido** no [#541](https://github.com/Jean1dev/w2pp-OpenWYD/pull/541). Reteste depois do deploy `484ca66`: UI-09, UI-10 e UI-11 passam (`reports/2026-12-12T22-17-40-325Z-quest-28`).
**Issue:** [Jean1dev/w2pp-OpenWYD#478](https://github.com/Jean1dev/w2pp-OpenWYD/issues/478)
**Cenário:** `npm run quest -- 28 --case UI-09 --case UI-10 --case UI-11`; caso de teste [#31](https://github.com/Jean1dev/wyd-automation-tests/issues/31)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Report: `reports/2026-12-05T14-59-59-466Z-quest-28`.

| Caso | Horário (UTC) | Item | Legado | Go |
|---|---|---|---|---|
| UI-09 | 15:23:45 | 3221 | teleporte para (1090–1092, 1766–1768), item gasto | `MessageBoxOk` 39, item fica |
| UI-10 | 15:24:05 | 4149 | teleporte para (3895–3897, 2878–2880), item gasto | idem |
| UI-11 | 15:24:26 | 3220 sem guilda | "Uso permitido somente ao líder da Guild", item fica | item fica, mas com o `MessageBoxOk` 39 (o caso passa: o critério é a recusa) |

## Comportamento esperado (legado)

`_MSG_UseItem.cpp:6134-6207` (Vol 212 por sIndex).

## Comportamento atual (Go)

`handler/item.go:532` só trata a 5137; o resto vai para o `rejectUnimplementedConsumable` (`item.go:588-592`, `:672-675`).
