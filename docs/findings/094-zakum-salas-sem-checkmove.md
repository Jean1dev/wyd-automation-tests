# 094 — Castelo Zakum: com o castelo livre, qualquer um entra nas salas

**Status:** corrigido no [#559](https://github.com/Jean1dev/w2pp-OpenWYD/pull/559). Verificado no Railway em 2026-12-18 (ZK-05 ✅, tm-server `a9bcdede`).
**Issue:** [Jean1dev/w2pp-OpenWYD#558](https://github.com/Jean1dev/w2pp-OpenWYD/issues/558)
**Cenário:** `npm run quest -- 36 --case ZK-05` ([docs/quests/36-gm-estado-global.md](../quests/36-gm-estado-global.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `3aa2300d`)

## O que acontece

Em 2026-12-15, às 10:56 UTC, o castelo estava livre. Um personagem novo em (2226,1240) deu um passo para (2226,1230), dentro da sala 2. O servidor aceitou o passo e não mandou teleporte.

## Legado

`CCastleZakum::CheckMove` (`_MSG_Action.cpp:238`) teleporta de volta quem não está no `CastleQuestParty`, com ou sem quest em curso. A sala 1 tem o Y invertido e nunca casa.

## Go

`castle.go:72-90` (`castleMoveAllowed`) libera tudo com `level < 0`.

## Onde corrigir

Aplicar o bloqueio das salas também com o castelo livre, usando o último grupo registrado, como no legado.
