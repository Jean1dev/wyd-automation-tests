# 082 — Grupo: PARTY_DIF 100 no port, 200 no legado

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#543](https://github.com/Jean1dev/w2pp-OpenWYD/issues/543)
**Cenário:** `npm run quest -- 24 --case PT-02 --case PT-08` ([docs/quests/24-grupo-exp.md](../quests/24-grupo-exp.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `484ca66`)

## O que acontece

Depois do #488 (o `MAX_CLEVEL` no nível do Celestial), o PT-02 e o PT-08 passaram a reprovar no sentido oposto: o Go recusa grupos que o legado aceita.

| Caso | Horário (UTC) | Legado | Go |
|---|---|---|---|
| PT-02 | 2026-12-13 00:17:54 | Mortal 10 × Celestial 10 (209): repassa | recusa com o texto 215 |
| PT-08 | 2026-12-13 00:22:28 | Celestial 10 (209) × Mortal 10: repassa e aceita | recusa no convite |

## Legado

`Server.cpp:51` (`PARTY_DIF = 200`), `gameconfig.txt:30` (`partydif 200`), `_MSG_SendReqParty.cpp:69-72` e `_MSG_AcceptParty.cpp:93-96`. O texto 215 diz "diferença de 200 níveis".

## Go

`handler/party.go:13`: `const partyDif = 100` (marcado como "UNVERIFIED").

## Onde corrigir

`partyDif = 200`.
