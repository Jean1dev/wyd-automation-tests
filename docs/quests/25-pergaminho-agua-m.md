# 25 — Pergaminho da Água M

Os pergaminhos da Água (M) levam o líder e o grupo da entrada, em Azran, para as salas da Zona Elemental. Cada sala tem 60 s. Quem limpa a sala ganha o pergaminho da próxima, e o timer cai para 30 s. A Evocação_Neses(M) abre a sala central com um dos quatro chefes. Os casos vêm da [#28](https://github.com/Jean1dev/wyd-automation-tests/issues/28).

## Resumo

| Regra | Legado | Go (main `f0f79bf7`) |
|---|---|---|
| Itens | 777–784 `Pergaminho_da_Água(M)LV1..LV8` (Vol 21–28), 785 `Evocação_Neses(M)` (Vol 30) (`ItemList.csv`); nenhum item tem Vol 29 | `item.go:386` (Vol 21–30) → `useWaterScroll` (`water.go:88`) |
| Origem | quadrado da entrada (`TargetX/4 == 491`, `TargetY/4 == 443`) ou dentro de qualquer sala; o Vol 29 não vale da entrada (`_MSG_UseItem.cpp:1730-1754`) | `waterOriginAllowed` (`water.go:45-55`) ✅ |
| Fora da origem | `_NN_Cant_Use_That_Here` "Não está disponível nesta área." por `SendClientMessage` (MessagePanel) e `SendItem` (`:1750-1754`) | ❌ `MessageBoxOk` com o código local 39 (`NoticeCantUseHere`, `water.go:81`, `notice.go:99`) e `SendItem` |
| Só o líder | `_NN_Party_Leader_Only` "Uso restrito ao líder do grupo." (`:1756-1761`) | ❌ "Somente o líder do grupo pode usar o pergaminho." por `MessageChat` (`water.go:94-96`) |
| Sala ocupada | `GetUserInArea` → `_NN_Someone_is_on_quest` "Outros jogadores já estão realizando esta quest." (o texto não tem `%s`) (`:1765-1776`) | ❌ "<nome> e mais N jogador(es) estão nesta sala." por `MessageChat`; também recusa a sala vazia com timer ativo (`water.go:98-114`) |
| Entrada | `WaterClear1 = 30` (salas 0–7) ou 15, `DoTeleport` para `WaterScrollPosition[1][Vol-21]` (`Server.cpp:355-366`), `_MSG_StartTime` = `WaterClear1*2`, duas `GenerateMob(10 + sala)` (`:1778-1800`) | ✅ (`water.go:120-174`) |
| Chefe da sala central | `rand()%10`: < 4 gerador 18, < 5 19, < 6 20, senão 21 (`:1801-1815`) | ✅ (`water.go:146-158`) |
| Timer | −1 a cada 4 ticks de 500 ms, ou seja 60 s (central 30 s); no fim, `ClearAreaTeleport` para (1965,1769) (`ProcessSecMinTimer.cpp:1574-1596`, `Server.cpp:4086`) | ❌ −1 a cada 4 ticks de 1 s (`water.go:177-180`, `world/tick.go:13`): 120 s (central 60 s) |
| Sala limpa | último mob do gerador: `WaterClear1` ≤ 15 (StartTime 30), pergaminho `778 + sala` ao líder (`MobKilled.cpp:1565-1604`) | ✅ (`waterMobKilled`, `water.go:232-262`) |
| Portal da entrada | `_MSG_ReqTeleport.cpp:25-29`: no quadrado da entrada, `_NN_Only_By_Water_Scroll` "Requer o uso do Pergaminho da Água para entrar na Zona Elemental." | ❌ calado (`movement.go:227`) |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| AQ-01 | Líder solo entra na sala 1 | 777 no `Carry[0]`, em (1965,1773) | `UseItem` | teleporte para (1250,3682); `StartTime` 60; os `Elfo_Negro_` das duas `GenerateMob`; item consumido | feliz |
| AQ-02 | Membro não-líder | grupo com outra conta nova; o membro, com o 777, na entrada | `UseItem` do membro | "Uso restrito ao líder do grupo."; item devolvido | controle |
| AQ-03 | Sala ocupada | A na sala 3 (779); B na entrada com outro 779 | `UseItem` de B | "Outros jogadores já estão realizando esta quest."; item devolvido | borda (multi-bot) |
| AQ-04 | Longe da entrada | 777 em Armia | `UseItem` | "Não está disponível nesta área."; item devolvido | controle |
| AQ-05 | Limpar a sala | sala 1, nível 399 com Hrotti(Anct) | matar os mobs da sala | `StartTime` ≤ 30 e o 778 | feliz |
| AQ-06 | Fim do timer | sala 1 | esperar | teleporte para (1965,1769) ~60 s depois | feliz |
| AQ-07 | Vol 29 na entrada | — | — | negado | borda (⏸️: não há item com Vol 29) |
| AQ-08 | Portal da entrada | em (1965,1773), sem pergaminho | `ReqTeleport` | "Requer o uso do Pergaminho da Água…"; sem teleporte | borda |
| AQ-09 | Distribuição do chefe | 20 × 785 | 20 usos da entrada, esperando o timer de cada um | ≈ 40/10/10/40 nos geradores 18/19/20/21 (p-valor binomial ≥ 1% em cada); `StartTime` 30 | borda (estat.) |

Notas sobre a issue:

- AQ-03: a issue esperava o nome de A no texto. No `Language.txt`, o `_NN_Someone_is_on_quest` não tem `%s`: o `sprintf` recebe o nome, mas o texto não o usa.
- AQ-07: a issue fala em "Vol 29/139/169", mas nenhum item da `ItemList.csv` tem esses Vol. A sala central só abre com a Evocação (Vol 30/140/170), que vale na entrada.
- AQ-08: a issue pede o teleporte "na sala", mas o legado só responde `_NN_Only_By_Water_Scroll` no quadrado da entrada (`posx/4 == 491 && posy/4 == 443`). Dentro da sala, `GetTeleportPosition` não acha tile e nada acontece. O caso pede o teleporte na entrada.

## Viabilidade do bot

- Personagem nível 399 com 40 000 de HP (`max_hp` semeado), para aguentar a sala. Pergaminhos semeados no `Carry[0..]`.
- O `/agua` do Go deixa o bot em (1966,1770), fora do quadrado da entrada. O bot anda até (1965,1773).
- O timer do Go continua depois do logout, e cada caso é uma conta nova. Se a sala ainda estiver ocupada pelo caso anterior, o caso tenta de novo a cada 15 s, por até 3 min.
- AQ-05: os 25 `Elfo_Negro_` da sala 1 são nível 399, com 7500 de HP e AC 1130. O bot (dano 3836, Hrotti(Anct) +9) mata cada um em 3 golpes, um a cada 1,1 s: leva ~100 s para limpar a sala. Isso só cabe no timer de 120 s do Go (ver AQ-06). Nos 60 s do legado, o caso precisaria de um grupo.
- AQ-09: a sala central fica ocupada a cada uso, 30 s no legado e 60 s no Go, então os 20 usos levam uns 25 min. O chefe é lido pelos `CreateMob` da sala: `Cav._Mortal_` com até 6 mobs é o 18, com 8 é o 19, `Gargula_Sabio_` é o 20 e `Hidra_Dourada_` é o 21.
- Constantes: `src/world/quests/25-pergaminho-agua-m.ts`. Suíte: `src/scenarios/quests/q25-pergaminho-agua-m.ts`. Comando: `npm run quest -- 25`.

## Divergências suspeitas no Go

- O timer das salas dura o dobro: 120 s, com o cliente mostrando 60 (AQ-06). Issue [w2pp-OpenWYD#473](https://github.com/Jean1dev/w2pp-OpenWYD/issues/473), finding [065](../findings/065-agua-timer-em-dobro.md).
- Os textos de recusa não são os do legado. Fora da origem vai um `MessageBoxOk` com código local. O líder e a sala ocupada recebem textos próprios por `MessageChat`, no lugar de `MessagePanel` (AQ-02, AQ-03, AQ-04). Issue [w2pp-OpenWYD#474](https://github.com/Jean1dev/w2pp-OpenWYD/issues/474), finding [066](../findings/066-agua-textos-de-recusa.md).
- O portal da entrada não responde `_NN_Only_By_Water_Scroll` (AQ-08). Issue [w2pp-OpenWYD#475](https://github.com/Jean1dev/w2pp-OpenWYD/issues/475), finding [067](../findings/067-agua-portal-da-entrada.md).
- Uma sala vazia com o timer ainda correndo é recusada ("Esta sala está em uso"). O legado só olha quem está dentro (`GetUserInArea`). Está na #474, sem caso próprio.
