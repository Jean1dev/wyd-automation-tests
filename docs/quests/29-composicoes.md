# 29 — Composições (Ailyn, Odin, Agatha, Tiny, Alquimia, Compositor)

Os casos vêm da issue [#32](https://github.com/Jean1dev/wyd-automation-tests/issues/32) (29 casos). Esta primeira rodada cobre o **Alquimista Odin**, receitas fixas de 7 itens (`GetMatchCombineOdin`, `GetFunc.cpp:551`; `_MSG_CombineItemOdin.cpp`). O bot manda `MSG_CombineItemOdin` (0x02D2) com os slots nas posições 0..6, sem andar até o NPC (como o Ehre, quest 16).

## Regras do legado confirmadas

- Receitas fixas: Pista de Runas (7× 413 → 5134, resultado em `InvenPos[0]`), Pedra da Fúria (→ 3020), Secretas da Água/Terra/Sol/Vento (→ 5334..5337), Semente de Cristal (421..427 em ordem → 4032). Cada uma tem chance `g_pOdinRate[combine]` e o legado só ignora o sorteio com `LOCALSERVER`.
- **Não existe recusa de receita no Odin.** `GetMatchCombineOdin` devolve 0 para qualquer janela fora das receitas (inclusive com o 747), e o fluxo cai na "composição de sets" (`:132`): a janela é consumida e, no sucesso, o `Item[1]` volta em `InvenPos[1]` com `sIndex = g_pItemList[Item[0]].Extra`. A issue #32 esperava "inválida" nos casos OD-10 e OD-12; o legado não faz isso.

## Resultado da rodada de 2026-12-11 (Railway)

`npm run quest -- 29`: 9 ✅, 0 ❌.

| Caso | Resultado |
|---|---|
| OD-06 Pista de Runas | ✅ 5134 em `InvenPos[0]` |
| OD-07 Pedra da Fúria | ✅ 3020 |
| OD-08a..d Secretas | ✅ 5334, 5335, 5336, 5337 |
| OD-09 Semente de Cristal | ✅ 4032 |
| OD-10 cristais fora de ordem | ✅ composição de sets (janela consumida, resultado em `InvenPos[1]`) |
| OD-12 receita com 747 | ✅ idem |

Todos deram `CombineComplete` 1 na primeira tentativa; o caso aceita 2 (falha no sorteio) como "receita aceita".

## Pendentes (ainda na #32)

AGT-01/02, ALQ-01..04, AY-01..05, CP-01..04, OD-01..05 e OD-11, TN-01/02. Faltam os opcodes de combinação da Agatha, da Alquimia, da Ailyn, do Compositor e do Tiny em `src/protocol/opcodes.ts`, além das regras de cada um.

Suíte: `src/scenarios/quests/q29-composicoes.ts`. Constantes: `src/world/quests/29-composicoes.ts`. Comando: `npm run quest -- 29`.
