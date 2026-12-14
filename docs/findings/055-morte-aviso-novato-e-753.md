# 055 — Morte: sem o aviso de nível baixo e o 753 não gasta carga

**Situação (2026-12-13): corrigido** no [#508](https://github.com/Jean1dev/w2pp-OpenWYD/pull/508). Reteste depois do deploy `484ca66`: a quest 23 passa toda, menos os ⏸️ MO-05/MO-09 (`reports/2026-12-13T00-02-49-747Z-quest-23`).
**Issue:** [Jean1dev/w2pp-OpenWYD#492](https://github.com/Jean1dev/w2pp-OpenWYD/issues/492)
**Cenário:** `npm run quest -- 23 --case MO-01 --case MO-08` (casos em [docs/quests/23-morte-hold-pk.md](../quests/23-morte-hold-pk.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

- MO-01 (2026-12-05 23:38 UTC): Mortal nível 34 morto pelo ChaosOrc fora de Armia não perde EXP (certo), mas não recebe "Abaixo de nível 20 não há perda de EXP.".
- MO-08 (23:44–23:45 UTC): `Equip[13]` 753 +1 continua +1 depois de duas mortes (cliente e banco).

## Legado × Go

- Aviso: `MobKilled.cpp:3263-3264` × `death_exp.go:9-11`/`mobai.go:731-739` (só manda texto com perda > 0).
- Carga: `MobKilled.cpp:3485-3503` (−1 de EF_SANC por morte; com 0 o item some) × nenhum tratamento no Go.
