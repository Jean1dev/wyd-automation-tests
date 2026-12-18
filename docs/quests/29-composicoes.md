# 29 — Composições (Ailyn, Odin, Agatha, Tiny, Alquimia, Compositor)

Os casos vêm da issue [#32](https://github.com/Jean1dev/wyd-automation-tests/issues/32) (29 casos). Esta primeira rodada cobre o **Alquimista Odin**, receitas fixas de 7 itens (`GetMatchCombineOdin`, `GetFunc.cpp:551`; `_MSG_CombineItemOdin.cpp`). O bot manda `MSG_CombineItemOdin` (0x02D2) com os slots nas posições 0..6, sem andar até o NPC (como o Ehre, quest 16).

## Regras do legado confirmadas

- Receitas fixas: Pista de Runas (7× 413 → 5134, resultado em `InvenPos[0]`), Pedra da Fúria (→ 3020), Secretas da Água/Terra/Sol/Vento (→ 5334..5337), Semente de Cristal (421..427 em ordem → 4032). Cada uma tem chance `g_pOdinRate[combine]` e o legado só ignora o sorteio com `LOCALSERVER`.
- **Não existe recusa de receita no Odin.** `GetMatchCombineOdin` devolve 0 para qualquer janela fora das receitas (inclusive com o 747), e o fluxo cai na "composição de sets" (`:132`): a janela é consumida e, no sucesso, o `Item[1]` volta em `InvenPos[1]` com `sIndex = g_pItemList[Item[0]].Extra`. A issue #32 esperava "inválida" nos casos OD-10 e OD-12; o legado não faz isso.

## Resultado de 2026-12-12 (deploy `484ca66`, `npm run quest -- 29`): 29 ✅, 1 ❌

O #541 corrigiu a [~~#535~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/535): Ailyn (AY-01 "Você precisa de 50000000 Gold.", AY-03), Tiny (TN-02), Agatha (AGT-02) e Shany (ALQ-02) recusam com a fala do legado. Odin (OD-03…12) e a alquimia do Hunter (ALQ-01a…l) continuam passando.

| Caso | Resultado |
|---|---|
| CP-03 Compositor com receita errada | ❌ `CombineComplete` 0 sem texto; o legado fala "Há algo de errado na combinação." (`_MSG_CombineItem.cpp:46-52`). É o mesmo defeito da #535, num NPC que o #541 não cobriu: [#544](https://github.com/Jean1dev/w2pp-OpenWYD/issues/544), [finding 083](../findings/083-compositor-sem-fala.md) |

Report: `reports/2026-12-12T22-29-27-917Z-quest-29`.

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

## Alquimia do Hunter (ALQ-01), rodada de 2026-12-11

`MSG_CombineItemAlquimia` (0x02E1 = 225 | CLIENT2GAME) exige `MOB.Class` 3 (Hunter). Receita aceita consome a janela e dá `3200 + combine` em `InvenPos[0]` com chance `(Special[2]+1)/6` num sorteio 0..99; senão 2 (falhou). Fora das 10 receitas: 0 e nada muda. Os casos semeiam `Special[2]` = 100 (chance 16).

| Caso | Resultado |
|---|---|
| ALQ-01a..j (as 10 receitas) | ✅ todas aceitas: 9 falharam no sorteio (CombineComplete 2, janela consumida) e a Poder (g) deu 3206 em `InvenPos[0]` |
| ALQ-01k receita inexistente | ✅ CombineComplete 0, nada muda |
| ALQ-01l receita válida com classe 0 | ✅ CombineComplete 0, nada muda |

Só a Poder chegou ao sucesso; os resultados 3200..3209 das outras nove não foram vistos (a chance é de 16 %). Pendente: repetir com `Special[2]` mais alto ou várias tentativas.

## Ailyn (AY-01, AY-03), rodada de 2026-12-11

`MSG_CombineItemAilyn` (0x03B5): o custo de 50M é testado **antes** da receita. Legado: gold curto → "Você precisa de 50000000 Gold."; receita inválida → "Há algo de errado na combinação."; nos dois CombineComplete 0 e nada consumido.

| Caso | Resultado |
|---|---|
| AY-01 49.999.999 de gold | ❌ CombineComplete 0 e nada consumido, mas **sem a fala** |
| AY-03 receita inválida com 50M | ❌ idem |

Issue no servidor: [w2pp-OpenWYD#535](https://github.com/Jean1dev/w2pp-OpenWYD/issues/535).

## Tiny (TN-02), rodada de 2026-12-11

`MSG_CombineItemTiny` (0x03C0): com menos de 100M o legado diz "Há algo de errado na combinação." e manda CombineComplete 0 (`_MSG_CombineItemTiny.cpp:44-49`).

| Caso | Resultado |
|---|---|
| TN-02 99.999.999 de gold | ❌ CombineComplete 0 e nada consumido, mas **sem a fala**; mesmo defeito do Ailyn, comentado no #535 |

## Agatha (AGT-02), rodada de 2026-12-11

`MSG_CombineItemAgatha` (0x03BA): receita inválida (aqui `Item[0]` que não é Arch) → "Há algo de errado na combinação." e CombineComplete 0 (`_MSG_CombineItemAgatha.cpp:45-50`).

| Caso | Resultado |
|---|---|
| AGT-02 receita inválida | ❌ CombineComplete 0 e nada consumido, mas **sem a fala**; mesmo defeito do Ailyn e do Tiny, comentado no #535 |

## Shany (ALQ-02), rodada de 2026-12-11

`MSG_CombineItemShany` (0x02C4) recusa Mortal (e Arch abaixo do nível 355) com "Há algo de errado na combinação." e CombineComplete 0.

| Caso | Resultado |
|---|---|
| ALQ-02 Mortal recusado | ❌ CombineComplete 0 e nada consumido, mas **sem a fala**; comentado no #535 (quarto NPC com o defeito) |

## Reteste de 2026-12-18 (tm-server `a9bcdede`, com o #556): 7 ✅

`npm run quest -- 29 --case AGT-01 --case AY-02 --case AY-05 --case OD-01 --case OD-02 --case OD-10 --case OD-12`. Report: `reports/2026-12-18T12-23-12-770Z-quest-29`.

| Caso | Resultado |
|---|---|
| AGT-01 Agatha | ✅ `CombineComplete 1` e "Processo de combinação foi concluído." na 1ª tentativa; sobra o 1221 ([~~#554~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/554) corrigida no #556) |
| AY-02 Ailyn até o sucesso | ✅ duas falhas com "Combinação de item falhou." e o sucesso na 3ª com "Processo de combinação foi concluído."; −50M por tentativa |
| AY-05 Ailyn até uma falha | ✅ "Combinação de item falhou.", −50M, os dois +9 ficam |
| OD-01 Odin, composição celestial | ✅ `CombineComplete 2`, "Falha ao combinar.  91/39", e o 1226 volta à `InvenPos[1]` |
| OD-02 Odin, sets com Lac10×2 | ✅ `CombineComplete 1` e a janela inteira some ([~~#555~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/555) corrigida no #556) |
| OD-10 cristais fora de ordem | ✅ idem, janela vazia |
| OD-12 receita com o 747 | ✅ idem, janela vazia |

Na composição de sets, o aviso de sucesso chega como `" !!!"`. É a string 462 (`_SS_Combin_12Succ`) do `Release/TMsrv/run/Language.txt`, a mesma que o legado manda (`_MSG_CombineItemOdin.cpp:148`). Com isso, os 43 casos da suíte passam.

## Resultado de 2026-12-15 (deploy `3aa2300d`): 9 ✅, 6 ❌

Os opcodes da Agatha, da Ailyn e do Odin já estavam no bot. Os casos que restavam da #32 foram montados com seed no banco: `seedGrid`, `refusal` e `tries` em `q29-composicoes.ts`. Os casos de sorteio (`tries`) repetem a receita até ver o desfecho pedido. Relatórios: `reports/2026-12-15T00-31-19-357Z-quest-29` e `reports/2026-12-15T04-01-36-053Z-quest-29`.

| Caso | Resultado |
|---|---|
| AGT-01 Agatha: Arch +9 + mortal +9 + 4 Pedras da Luz | ❌ chegou `CombineComplete 2`, com o estado igual ao do legado: Arch e pedras consumidas, mortal mantido. Faltou "Combinação de item falhou." (`_MSG_CombineItemAgatha.cpp:122-125`): [#554](https://github.com/Jean1dev/w2pp-OpenWYD/issues/554), [finding 091](../findings/091-combinacao-sorteio-sem-texto.md) |
| AGT-02b Agatha com mortal de ITEMLEVEL 3 | ✅ "Há algo de errado na combinação." e `CombineComplete 0`, nada consumido |
| AY-02 Ailyn até o sucesso (4 tentativas, 50M cada) | ❌ veio `CombineComplete 2` nas 4 tentativas, sem texto ([#554](https://github.com/Jean1dev/w2pp-OpenWYD/issues/554)). Com a chance de 10%, o sucesso não sair em 4 tentativas é normal (0,9⁴ ≈ 66%). O defeito é só o texto |
| AY-04 Ailyn com Esmeralda 2442 num item de grade 5 | ✅ recusa com "Há algo de errado na combinação.", nada consumido. No legado, a gema errada invalida a receita (`GetFunc.cpp:385-396`). A #32 esperava uma taxa extra |
| AY-05 Ailyn até uma falha | ✅ 50M e as joias perdidos, os dois +9 intactos. O texto da falha também falta (#554) |
| CP-01 Compositor: Maça_Gótica + Diamante + sacrifício +9 | ✅ 3 falhas e 1 sucesso (2475) em 4 tentativas. O Compositor do legado não manda texto no sorteio |
| CP-02 Compositor com sacrifício +6 | ✅ recusa com texto, nada consumido |
| CP-04 Compositor com sacrifício de ITEMLEVEL menor | ✅ recusa com texto, nada consumido |
| OD-01 Odin, composição celestial (3802 + 1226 +15 + 542 + secretas) | ❌ veio `CombineComplete 2` e o 1226 voltou à `InvenPos[1]`, igual ao legado. Faltou "Falha ao combinar.  r/c" (`_MSG_CombineItemOdin.cpp:232-235`): #554 |
| OD-02 Odin, composição de sets com Lac10×2 + 1101 +10 + secretas | ❌ veio `CombineComplete 1`, mas o 413 da `InvenPos[1]` ficou. No legado, `Extra(413) = 0` apaga o item (`:138`): [#555](https://github.com/Jean1dev/w2pp-OpenWYD/issues/555), [finding 092](../findings/092-odin-composicao-extra-zero.md) |
| OD-10 cristais fora de ordem | ❌ mesmo caso do OD-02 (sobrou 21:421). Em 2026-12-11 o caso passava porque esperava o comportamento do Go. Agora espera o do legado: #555 |
| OD-12 receita com 747 | ❌ idem (sobrou 21:422): #555 |
| OD-11 Capa celestial +3 → +4 | ✅ `CombineComplete 1`, capa 4006 sanc 4, janela consumida |
| OD-11b Capa celestial com a capa +9 | ✅ `CombineComplete 0`, nada consumido (`:86-90`) |
| ALQ-04 Lindy com o 1º Lac em pilha de 9 | ✅ `CombineComplete 0`, inventário e nível intactos depois do relog |

Com isso, todos os casos da #32 foram rodados, exceto ALQ-03 e TN-01, descartados abaixo com motivo.

Suíte: `src/scenarios/quests/q29-composicoes.ts`. Constantes: `src/world/quests/29-composicoes.ts`. Comando: `npm run quest -- 29`.

## Odin, refino +11→+12 (OD-03 e OD-04), rodada de 2026-12-11

Receita `combine 2` (`GetMatchCombineOdin`): 2× Lac 413 com quantidade ≥ 10, item com sanc > +10 e ≤ +15 (posição de armadura/arma) e 4 slots de Pedras Secretas (5334–5337) ou 3338; antes de refinar, `_MSG_CombineItemOdin.cpp:48-70` exige as **quatro** secretas distintas, senão manda CombineComplete 0 e sai. Taxa `g_pOdinRate[2]` = 100 + 4 secretas, então o sucesso é certo. A sanc de +10 em diante é guardada empacotada (`sancValue`: +11 = 234, +12 = 238), não como o número.

| Caso | Resultado |
|---|---|
| OD-03 +11→+12 com as 4 secretas | ✅ CombineComplete 1; item vira sanc 238 (+12) em InvenPos[2]; o resto da janela consumido |
| OD-04 só 3 secretas distintas (5334 repetida) | ✅ CombineComplete 0 e nada consumido |
| OD-05 item já +15 | ✅ CombineComplete 0 e nada consumido (`:74-78`) |

Correção à issue #32: o legado **não** é "silencioso" no OD-04; ele manda CombineComplete 0 (`:63-66`). O Go faz o mesmo.

## Compositor (CP-03), rodada de 2026-12-11

`MSG_CombineItem` (0x03A6): grid com o item 747 → "Há algo de errado na combinação." e CombineComplete 0 (`_MSG_CombineItem.cpp:50-51`).

| Caso | Resultado |
|---|---|
| CP-03 grid com o 747 | ❌ CombineComplete 0 e nada consumido, mas **sem a fala**; quinto NPC com o defeito do #535. 2026-12-15 00:13 UTC (deploy 3aa2300, #548): ✅ "Há algo de errado na combinação.", CombineComplete 0, gold e grid intactos |

## Dedekinto (ALQ-03): sem oráculo

O legado só traz `GetMatchCombineDedekinto` (`GetFunc.cpp:508`) e os opcodes `_MSG_CombineDedekinto` (230) e `_MSG_CombineDedekinto2` (233). Não existe `Exec_MSG_CombineDedekinto` no fonte, então não há como saber o que o legado responde (fala, consumo, resultado). O caso fica ⏸️ até alguém indicar o fluxo esperado.

## TN-01: receita do Tiny não montável

`GetMatchCombineTiny` (`GetFunc.cpp:248-278`) exige `EF_ITEMTYPE` 4 **e** 5 no mesmo item (`!= 4 || != 5`, sempre verdadeiro), então no legado a receita é sempre inválida. No catálogo (`ItemList.csv`) nenhum item tem `EF_ITEMTYPE` 4 ou 5 (só 28 itens têm esse efeito), então uma receita "válida" nem pode ser montada com itens reais. O caso fica descartado como não testável.
