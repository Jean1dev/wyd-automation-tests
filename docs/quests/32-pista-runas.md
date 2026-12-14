# 32 — Pista de Runas

Os casos vêm da issue [#35](https://github.com/Jean1dev/wyd-automation-tests/issues/35) (13 casos). Esta rodada cobre só a inscrição pelo Uxmal (PR-01 a PR-03).

## Regras do legado (`_MSG_Quest.cpp`, ramo `UXMAL`)

- `Uxmal` (Merchant 72) em (3293,1693), no continente do Deserto. O bot chega com `save_x/save_y` ao lado dele e o Pergaminho_do_Teleporte 699, como no Urnammu (quest 14).
- Pelo minuto do relógio do **servidor**: 0–15, 20–35 e 40–55 → `_NN_Night_Already` ("Quest em progresso."); 16–19, 36–39 e 56–59 abrem a inscrição.
- Inscrição aberta: exige o líder do grupo (`_NN_Party_Leader_Only`), o item 5134 (`_SN_BRINGITEM` sem ele), consome o 5134 e diz `_NN_TicketUsed` ("Entrada registrada.").

## Resultado de 2026-12-13 (deploy `484ca66`, `npm run quest -- 32`): 11 ✅, 0 ❌, 1 ⏸️

Rodada de 16:25 a 18:36 UTC. PR-01..10 e PR-12 passam como em 2026-12-11. Os textos são os do legado ("Entrada registrada.", "Quest em progresso.", "Uso restrito ao líder do grupo.", "Há muitos jogadores."), assim como a sala 6 no PR-07, a entrada em (3350,1622) e a saída em (3294,1701). O PR-11 continua ⏸️: o bot semeado morre no primeiro golpe do Lich_Inferno. A metade dos timers (#530) não mudou os minutos UTC da Pista.

## Resultado de 2026-12-11 (Railway, `npm run quest -- 32`)

| Caso | Resultado |
|---|---|
| PR-01 inscrição aberta (minuto 57) | ✅ "Entrada registrada.", 5134 consumido |
| PR-02 fora da janela (minuto 0) | ✅ "Quest em progresso.", 5134 mantido |
| PR-03 sem o 5134 na janela (minuto 16) | ✅ "Você deve trazer o item Pista_da_Runas." (reteste depois que a primeira rodada foi encerrada por falta de memória) |

| PR-05 já inscrito, 2º 5134 (minuto 36) | ✅ "Quest em progresso." e o item fica (5134 1→1) |

| PR-04 membro não-líder (minuto 16) | ✅ "Uso restrito ao líder do grupo." e o item fica (5134 1→1) |

| PR-06 sala 0 com 2 líderes, o 3º (sanc 0) | ✅ "Há muitos jogadores." e o item fica (5134 1→1); os dois líderes de enchimento receberam "Entrada registrada." |
| PR-07 5134 sanc 7 com a sala 0 cheia | ✅ vai para a sala 6: "Entrada registrada." e o item é consumido (5134 1→0) |

Regra (`_MSG_Quest.cpp:1333-1370`): a sala vem da sanc do 5134 (acima de 6 vale 6); a sala 0 comporta 2 líderes e as outras 3.

| PR-08 inscrito no bloco (25,13), às :20:00 | ✅ inscrito às :16, teleportado para (3350,1622) = `PistaPos[0][0]`, como o legado |
| PR-10 dentro da Pista na saída (:15/:35/:55) | ✅ entrou em (3350,1622) às :40 e saiu em (3294,1701) às :55, como o legado (`ProcessSecMinTimer.cpp:1151`, a saída roda em :15, :35 e :55) |
| PR-12 inscrito que faz relog antes das :20 | ✅ não teleportou. **Ressalva:** o bot voltou em (2098,2099), fora do bloco (25,13), então o caso prova só "não teleporta", não que o nome do líder deixou de bater. Vale o mesmo para o PR-09 |
| PR-09 inscrito, fora do bloco (25,13) às :40 | ✅ andou até (3291,1655) (bloco y=12), não teleportou e o 5134 já estava consumido. **Ressalva:** o `walkTo` do bot atualiza a posição localmente, sem confirmação do servidor; o servidor pode ter recusado o passo |

| PR-11 matar o Lich na sala 0 | ⏸ bloqueado: rodado no Railway, o bot (nível 99, sem equipamento, HP 3000) morreu no 1º golpe do Lich_Inferno depois do teleporte das :20. Precisa de um personagem equipado e de vários abates (a runa sai em 20%) |

Pendentes: PR-11 (precisa de personagem equipado) e PR-13 (3 grupos, bug do legado em `ProcessSecMinTimer.cpp:1275`).

Suíte: `src/scenarios/quests/q32-pista-runas.ts`. Comando: `npm run quest -- 32 --case PR-03` (o caso espera sozinho o minuto UTC certo).
