# 32 — Pista de Runas

Os casos vêm da issue [#35](https://github.com/Jean1dev/wyd-automation-tests/issues/35) (13 casos). Esta rodada cobre só a inscrição pelo Uxmal (PR-01 a PR-03).

## Regras do legado (`_MSG_Quest.cpp`, ramo `UXMAL`)

- `Uxmal` (Merchant 72) em (3293,1693), no continente do Deserto. O bot chega com `save_x/save_y` ao lado dele e o Pergaminho_do_Teleporte 699, como no Urnammu (quest 14).
- Pelo minuto do relógio do **servidor**: 0–15, 20–35 e 40–55 → `_NN_Night_Already` ("Quest em progresso."); 16–19, 36–39 e 56–59 abrem a inscrição.
- Inscrição aberta: exige o líder do grupo (`_NN_Party_Leader_Only`), o item 5134 (`_SN_BRINGITEM` sem ele), consome o 5134 e diz `_NN_TicketUsed` ("Entrada registrada.").

## Resultado de 2026-12-11 (Railway, `npm run quest -- 32`)

| Caso | Resultado |
|---|---|
| PR-01 inscrição aberta (minuto 57) | ✅ "Entrada registrada.", 5134 consumido |
| PR-02 fora da janela (minuto 0) | ✅ "Quest em progresso.", 5134 mantido |
| PR-03 sem o 5134 na janela (minuto 16) | ✅ "Você deve trazer o item Pista_da_Runas." (reteste depois que a primeira rodada foi encerrada por falta de memória) |

| PR-05 já inscrito, 2º 5134 (minuto 36) | ✅ "Quest em progresso." e o item fica (5134 1→1) |

| PR-04 membro não-líder (minuto 16) | ✅ "Uso restrito ao líder do grupo." e o item fica (5134 1→1) |

Pendentes: PR-06 a PR-13 (grupo, salas lotadas, agenda das :20 e :35).

Suíte: `src/scenarios/quests/q32-pista-runas.ts`. Comando: `npm run quest -- 32 --case PR-03` (o caso espera sozinho o minuto UTC certo).
