# 093 — Castelo Zakum: os portões nascem abertos e a chave nunca é pedida

**Status:** corrigido no #559 e no [#562](https://github.com/Jean1dev/w2pp-OpenWYD/pull/562). Verificado no Railway em 2026-12-18, às 13:02 UTC (ZK-01, ZK-03 e ZK-04 ✅, tm-server `4c525cef`). Histórico: o [#559](https://github.com/Jean1dev/w2pp-OpenWYD/pull/559) portou o `OpenCastleGate` e o trancamento no boot, mas no Railway (2026-12-18, `a9bcdede`) nada mudou: o `EF_KEYID` não é lido do catálogo. Veja o [finding 095](095-ef-keyid-fora-do-catalogo.md) e a [#561](https://github.com/Jean1dev/w2pp-OpenWYD/issues/561).
**Issue:** [Jean1dev/w2pp-OpenWYD#557](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557)
**Cenário:** `npm run quest -- 36 --case ZK-01 --case ZK-03 --case ZK-04` ([docs/quests/36-gm-estado-global.md](../quests/36-gm-estado-global.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `3aa2300d`)

## O que acontece

Em 2026-12-15, entre 10:55 e 10:56 UTC, o bot mandou `MSG_UpdateItem(10027, 1)` no portão principal (757, (2240,1270)) e `MSG_UpdateItem(10028, 1)` no portão interno (758, (2248,1246)). Nos dois casos não veio nada: nenhum eco do `UpdateItem`, nenhum texto e nenhum `StartTime`. O Emblema_do_Dragão (751, `EF_QUEST` 0) ficou no inventário (ZK-01). Sem a chave, o servidor não mandou o `_NN_No_Key` (ZK-03). A sonda com `State` 3 nos ids de 1 a 400 também não trouxe o `NoticeNoKey`.

## Legado

Os portões com `EF_KEYID` < 15 nascem trancados (`Server.cpp:7961-7979`) e voltam a trancar no timer (`ProcessSecMinTimer.cpp:2652-2690`). O `CCastleZakum::OpenCastleGate` (`CCastleZakum.cpp:73-185`) roda antes de olhar o estado:
- sem a chave, manda "Você não possui uma chave.";
- com o Emblema_do_Dragão, consome a chave, gera os mobs, manda `StartTime` e abre o portão.

## Go

`main.go:600` semeia os portões com `StateOpen`, e nada os tranca. `gate.go:48` só confere a chave com o portão trancado ou com `State` 3 no pedido.

## Onde corrigir

Trancar no boot os portões com chave e portar o timer que os tranca de novo. Antes disso, corrigir o nível 0 do `CastleQuest.txt`: os geradores 6058–6105 são NPCs das cidades ou não existem no `NPCGener.txt` (detalhes na issue).
