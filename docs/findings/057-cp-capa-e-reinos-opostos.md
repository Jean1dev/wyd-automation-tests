# 057 — CP do matador: capa 548/549 e reinos opostos

**Situação (2026-12-13): corrigido** no [#506](https://github.com/Jean1dev/w2pp-OpenWYD/pull/506). Reteste depois do deploy `484ca66`: PK-06 passa (CP 75 → 68, −7) (`reports/2026-12-13T00-02-49-747Z-quest-23`).
**Issue:** [Jean1dev/w2pp-OpenWYD#494](https://github.com/Jean1dev/w2pp-OpenWYD/issues/494)
**Cenário:** `npm run quest -- 23 --case PK-02 --case PK-06` (casos em [docs/quests/23-morte-hold-pk.md](../quests/23-morte-hold-pk.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

- PK-02 (2026-12-05 23:46 UTC): vítima com a capa 548: o matador perde 9 (75 → 66); o legado tira 27 (×3 depois do teto, ver também #468).
- PK-06 (23:49 UTC): matador Clan 7, vítima Clan 8 com PK 50: o matador perde 6 (regra de campo /−25); o legado tira 7 (/−20).

## Legado × Go

`MobKilled.cpp:3281-3330` × `pvpkilled.go:40-45,190-197` ("SameClan" e capa 548/549 não modelados).
