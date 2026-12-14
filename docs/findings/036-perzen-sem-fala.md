# 036 — O Perzen sem a esfera não fala `_SN_BRINGITEM`

**Status:** corrigido no [#503](https://github.com/Jean1dev/w2pp-OpenWYD/pull/503). Reteste de 2026-12-13 (deploy `484ca66`): a quest 18 passa nos casos do Perzen (`reports/2026-12-13T15-22-37-163Z-quest-18`).
**Issue:** [Jean1dev/w2pp-OpenWYD#496](https://github.com/Jean1dev/w2pp-OpenWYD/issues/496)
**Cenário:** `npm run quest -- 18 --case MT-28` ([docs/quests/18-vida-montaria.md](../quests/18-vida-montaria.md)), caso de teste [#21](https://github.com/Jean1dev/wyd-automation-tests/issues/21)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Em 2026-12-05 às 23:37:18 UTC, o bot clicou no Perzen_Mistico (Armia, 2133,2080) sem a Esfera da Sorte (M). Nenhuma fala chegou ao cliente. O tm-server registrou `perzen: player lacks input item want=4129`.

## Comportamento esperado (legado)

`_MSG_Quest.cpp:2410-2415`: `SendSay(npcIndex, "Você deve trazer o item %s.")` com o nome do `Carry[0]` do NPC.

## Comportamento atual (Go)

`handler/misc.go:1263-1268` só registra em log e retorna (há um comentário `UNVERIFIED`).

## Observação

A troca do Perzen_Arcano funciona (MT-29). Ele troca a **primeira** Esfera (A) do inventário, e o kit inicial do personagem novo já traz uma no `Carry[2]`, igual ao legado (o laço vai do slot 0 em diante). A Esfera (A) dá o Thoroughbred 3987, não o Gullfaxi: é dado do legado, registrado em [#468](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468).
