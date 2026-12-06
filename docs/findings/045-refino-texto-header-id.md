# 045 — Textos da refinação saem com o HEADER.ID do conn

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480)
**Cenário:** `npm run quest -- 21` ([docs/quests/21-refinacao-ori-lac.md](../quests/21-refinacao-ori-lac.md)); caso de teste [#24](https://github.com/Jean1dev/wyd-automation-tests/issues/24)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Reports: `reports/2026-12-05T14-55-36-197Z-quest-21` e `reports/2026-12-05T18-28-34-741Z-quest-21`.

Todos os textos da refinação (sucesso, falha, "não pode ser mais refinado", "somente com armas e armaduras") chegam num `MSG_MessagePanel` com `HEADER.ID` igual ao conn (1 ou 2), e não 0. Isso aparece em todos os casos com texto: RF-01 a RF-17 e o RF-19. A regra do item está certa em RF-01 a RF-08, RF-11, RF-15 e RF-17. Nesses casos, só o ID reprova.

O texto de `_NN_Only_To_Equips` também perde a palavra "equipadas" (RF-07).

## Comportamento esperado (legado)

`SendClientMessage` zera o `HEADER.ID` (`Source/Code/TMSrv/SendFunc.cpp:27-43`). O cliente 7662 só mostra o painel com ID 0 (`TMScene.cpp:1371`, citado em `handler/notice.go:105-108`).

## Onde corrigir

`sendRefineMessage` (`handler/refine_feedback.go:31-33`) deve usar `sendClientMessage`. O commit `ab210eb9` já previa essa mudança.
