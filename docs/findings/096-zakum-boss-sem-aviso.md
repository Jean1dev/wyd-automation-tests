# 096 — Castelo Zakum: matar o boss não envia o aviso `_SN_CastleQuest_Killed`

**Status:** corrigido no [#565](https://github.com/Jean1dev/w2pp-OpenWYD/pull/565). Verificado no Railway em 2026-12-18, às 16:08 UTC (tm-server `7404db39`): o ZK-06 passa e o aviso chega.
**Issue:** [Jean1dev/w2pp-OpenWYD#564](https://github.com/Jean1dev/w2pp-OpenWYD/issues/564)
**Cenário:** `npm run quest -- 36 --case ZK-06` ([docs/quests/36-gm-estado-global.md](../quests/36-gm-estado-global.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `92bf77e3`, com o #563)

## O que acontece

Em 2026-12-18, às 13:43 UTC, um TK nível 299 com o Martelo_Kaumodaki(Anct) abriu a quest pelo portão principal e matou o `Zakum_Lord` (gerador 4) na sala do trono, em (2239,1190), com 28 golpes. O Prize_0 (5338) chegou ao inventário, mas nenhum texto com "derrotou Boss" chegou ao jogador, que estava dentro da caixa do aviso.

## Legado

`CCastleZakum::MobKilled` (`CCastleZakum.cpp:218-219`) manda `_SN_CastleQuest_Killed` ("%s derrotou Boss da Quest 2 Castelos..", texto 163) por `SendNoticeArea` na caixa 2176,1160–2300,1276. O mesmo bloco manda `_NS_GETEXP` e `_DN_receive_D_gold` ao líder quando o nível tem esses prêmios.

## Go

`castleBossKilled` (`tmserver/internal/handler/castle.go:267-290`) faz `MarkClear`, dá o prêmio e persiste, mas não envia aviso nenhum. O `noticeArea` de `kingdom.go` já serve para a caixa do castelo.
