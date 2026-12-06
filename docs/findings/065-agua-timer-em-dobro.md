# 065 — Água: o timer das salas dura o dobro

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#473](https://github.com/Jean1dev/w2pp-OpenWYD/issues/473)
**Cenário:** `npm run quest -- 25 --case AQ-06` ([docs/quests/25-pergaminho-agua-m.md](../quests/25-pergaminho-agua-m.md)); caso de teste [#28](https://github.com/Jean1dev/wyd-automation-tests/issues/28)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Report: `reports/2026-12-05T14-51-51-570Z-quest-25/AQ-06.json`. Às 14:53:19 UTC o 777 levou o personagem para (1250,3682), com `StartTime` 60. Ele só voltou para (1965,1769) às 14:55:19, 119,9 s depois.

## Comportamento esperado (legado)

`WaterClear1 = 30`, menos 1 a cada 4 ticks do `TIMER_SEC` de 500 ms (`ProcessSecMinTimer.cpp:1574-1596`, `Server.cpp:4086`), ou seja 60 s. A sala central dura 30 s.

## Comportamento atual (Go)

`tickWater` (`handler/water.go:177-180`) desconta a cada 4 ticks de 1 s (`world/tick.go:13`): 120 s, e 60 s na central.

## Onde corrigir

Descontar a cada 2 ticks de 1 s, ou contar em tempo de parede.
