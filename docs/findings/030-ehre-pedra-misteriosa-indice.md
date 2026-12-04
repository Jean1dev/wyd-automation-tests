# 030 — Ehre: a Pedra Misteriosa nunca combina (índice ≥ 5000 recusado)

**Situação (2026-12-04): corrigido.** Reteste depois do deploy `b37eef5a` (13:40 UTC) passa: `reports/2026-12-04T13-40-44-519Z-quest-16` e `reports/2026-12-04T13-44-56-799Z-quest-17`.

**Status:** corrigido.
**Issue:** [Jean1dev/w2pp-OpenWYD#445](https://github.com/Jean1dev/w2pp-OpenWYD/issues/445), correção [#446](https://github.com/Jean1dev/w2pp-OpenWYD/pull/446)
**Cenário:** `npm run quest -- 16 --case EH-04` ([docs/quests/16-ehre.md](../quests/16-ehre.md)); caso de teste [#12](https://github.com/Jean1dev/wyd-automation-tests/issues/12)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `0a54fd1a`)

## O que acontece

Report: `reports/2026-12-04T13-02-59-530Z-quest-16/EH-04`.

| Caso | Horário (UTC) | Janela | Legado | Go |
|---|---|---|---|---|
| EH-04 | 13:04:09 | 5110 Ansuz, 5111 Uraz, 413 ×10 | runas somem; 413 vira 4148 ×10 | `CombineComplete 0`; nada muda |
| EH-05 (controle) | 13:04:28 | idem com 413 ×9 | recusa | recusa ✅ |

## Comportamento esperado (legado)

- `Source/Code/TMSrv/GetFunc.cpp:224`: receita 2 com as runas 5110–5133 e a 413 com `BASE_GetItemAmount ≥ 10`.
- A checagem de índice do matcher usa `MAX_ITEMLIST` (o tamanho da ItemList), não o número de itens no chão.

## Comportamento antes da correção (Go)

- `tmserver/internal/combine/match.go:59` (`MatchEhre`): recusa qualquer item com `Index >= world.MaxItem`.
- `world/world.go:28`: `MaxItem = 5000` é o tamanho do `pItem[]` (itens no chão). Todo item de índice ≥ 5000, como as runas 5110–5133, deixa a receita sem match.
- O mesmo limite aparece em `match.go:46` (`validItems`), `match.go:188` e `handler/combine.go:162`.

## Onde corrigir

Trocar o limite pelo tamanho da ItemList nos matchers de combinação.
