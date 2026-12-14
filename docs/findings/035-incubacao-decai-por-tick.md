# 035 — A incubação do ovo (INCUDELAY) acaba em segundos

**Status:** corrigido no [#470](https://github.com/Jean1dev/w2pp-OpenWYD/pull/470). Reteste de 2026-12-13 (deploy `484ca66`): a quest 18 passa nos casos de incubação (`reports/2026-12-13T15-22-37-163Z-quest-18`).
**Issue:** [Jean1dev/w2pp-OpenWYD#466](https://github.com/Jean1dev/w2pp-OpenWYD/issues/466). O PR #470 move a contagem para o passo horário.
**Cenário:** `npm run quest -- 18 --case MT-02` ([docs/quests/18-vida-montaria.md](../quests/18-vida-montaria.md)), caso de teste [#21](https://github.com/Jean1dev/wyd-automation-tests/issues/21)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

O caso MT-02 (2026-12-05 23:35:51 UTC) semeou o Ovo de Lobo 2302 no `Equip[14]` com `INCUDELAY` 3 (efeito 84 no `stEffect[2]`). No login o item já chegou com `[[84,0]]`. O PO usado em seguida chocou o ovo: "Obteve sucesso na refinação. | Incubação sucedida.", e o ovo virou a Cria de Lobo 2332. No legado, o PO devolveria `_NN_Incu_Wait_More` ("Incubação não está pronta.").

## Comportamento esperado (legado)

O `INCUDELAY` cai 1 por hora, no bloco horário do `RegenMob` (`Server.cpp:4883-4894`, ao lado do +1 de PK). O PO num ovo com `INCUDELAY` > 0 é recusado e devolvido (`_MSG_UseItem.cpp:842-847`).

## Comportamento atual (Go)

O `tickIncubation` (`handler/mobai.go:484, 505-520`) roda a cada passo do regen dos jogadores, não por hora. Um atraso de 0–9 passa em segundos, e a trava do choco (`refine.go:183`) nunca chega a recusar.
