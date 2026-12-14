# 056 — Restart: Mortal abaixo do 35 volta para a última cidade

**Situação (2026-12-13): corrigido** no [#507](https://github.com/Jean1dev/w2pp-OpenWYD/pull/507). Reteste depois do deploy `484ca66`: a quest 23 passa toda, menos os ⏸️ MO-05/MO-09 (`reports/2026-12-13T00-02-49-747Z-quest-23`).
**Issue:** [Jean1dev/w2pp-OpenWYD#493](https://github.com/Jean1dev/w2pp-OpenWYD/issues/493)
**Cenário:** `npm run quest -- 23 --case MO-07` (casos em [docs/quests/23-morte-hold-pk.md](../quests/23-morte-hold-pk.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

MO-07 (2026-12-05 23:44 UTC): Mortal nível 20 com `last_city` 2 morre perto de Erion e o `MSG_Restart` o põe em (2453,2002), Erion. O legado manda para o ponto de novato de Armia (2109..2113, 2039..2043).

## Legado × Go

`Server.cpp:8522-8526` (DoRecall) × `character.go:734-738` (`recall` usa só a `LastCity`). Já citado no doc de flags do #469.
