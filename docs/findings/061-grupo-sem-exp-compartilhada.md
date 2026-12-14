# 061 — Grupo: kill de mob não reparte EXP

**Situação (2026-12-13): corrigido** no [#502](https://github.com/Jean1dev/w2pp-OpenWYD/pull/502). Reteste depois do deploy `484ca66`: PT-06 e PT-07 passam (`reports/2026-12-13T00-17-11-963Z-quest-24`).
**Issue:** [Jean1dev/w2pp-OpenWYD#489](https://github.com/Jean1dev/w2pp-OpenWYD/issues/489)
**Origem:** quest 24 ([#27](https://github.com/Jean1dev/wyd-automation-tests/issues/27)), caso PT-06
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

`grantExp` (`handler/mobkilled.go:249-264`) dá EXP só ao matador. No Railway, com B a 1–4 tiles de A, os 3 Porcos de A deram A +1164 e B +0. Pelo legado, com as flags do port e o Kefra vivo, B ganharia +1026 por kill.

## Comportamento esperado (legado)

`MobKilled.cpp:405-590`: cada membro vivo a até 16 tiles do matador (`:1272`) ganha EXP pelo próprio nível. O "artefato" `UNK_3 = ClassMaster` (`:411-419`) não restringe nada, porque os tiers 1..5 cabem em `0 < x ≤ MAX_PARTY`. O PARTYBONUS que o #469 diz não estar modelado não muda a parte de cada membro.

## Como verificar

`npm run quest -- 24 --case PT-06 --case PT-07`
