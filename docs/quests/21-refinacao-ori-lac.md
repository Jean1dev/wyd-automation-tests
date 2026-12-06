# 21 — Refinação Ori/Lac e bloqueios

A Poeira de Oriharucon (412, `EF_VOLATILE 4`) e a Poeira de Lactolerium (413, `EF_VOLATILE 5`) sobem o refino (`EF_SANC`) do item sobre o qual são arrastadas. Ori vai até +6 e Lac até +9. Há ramos próprios para os selados, os Celestiais, as pedras de boss e os brincos +9 ou mais. O caso de teste é a [#24](https://github.com/Jean1dev/wyd-automation-tests/issues/24).

## Resumo

| Regra | Legado | Go (main `f0f79bf7`) |
|---|---|---|
| HP 0 | `SendHpMode` e `SendItem` da fonte, nada muda (`_MSG_UseItem.cpp:65-79`) | ✅ ignora (`handler/item.go:479`) |
| Destino no inventário | só os selados (1234–1237, 1369–1372, 1519–1522, 1669–1672, 1901–1910, 1714) refinam. Os outros itens recebem `_NN_Only_To_Equips` (`_MSG_UseItem.cpp:169-334`) | ❌ refina qualquer item do inventário (`handler/refine.go:125-200` não olha o `DestType`) |
| Rosto, baú, `Equip[12..14]` | `_NN_Only_To_Equips` (`_MSG_UseItem.cpp:338`) | ❌ sem a trava |
| Destino com `EF_VOLATILE` | `_NN_Only_To_Equips` (`:181`, `:358`) | ✅ (`refine.go:143`), mas o texto não tem a palavra "equipadas" |
| Destino com `EF_NOSANC` | `_NN_Cant_Refine_More` (`:188`, `:365`) | ✅ (`refine.go:147`) |
| Ori em +6 ou mais, +9, +11 ou mais | `_NN_Cant_Refine_More` (`:203`, `:802`) | ✅ (`refine.go:152-163`) |
| +0 com 3 adicionais | `_NN_Cant_Refine_More` (`:814-840`) | ✅ (`refine.Bootstrap`, `refine.go:173`) |
| Taxa | `g_pSancRate[Ori/Lac][nível+1]` + 5/4/3/2/1 por ponto de sucesso acumulado (`Basedef.cpp:68,122,2243`), com `SancRate.txt` por cima. Lac: +5 80 %, +6 e +7 70 %, +8 10 %. +10 é 15 % | ✅ (`refine/rate.go`) |
| Falha comum | o item fica; o sucesso acumulado sobe com 75 % de chance (`:943-959`) | ✅ (`refine.go:240-258`) |
| +10 → +11 | 15 %, mantém a jóia; a falha não mexe no item (`:857`, `:961`) | ✅ |
| Celestial (`EF_MOBTYPE 3`) | `g_pCelestialRate` com `rand() % 115` dobrado, até +15. Na falha volta a +0 (`:385-512`) | ❌ caminho comum: +9 trava e a falha não zera |
| Selado no inventário | `g_pCelestialRate`, até +9. Na falha o item some (`:225-330`) | ❌ caminho comum: a falha não destrói |
| Brinco +9..+14 no `Equip[8]` com Lac | 15 %. Na falha o brinco some (`:716-799`) | ❌ +9 recusa com `_NN_Cant_Refine_More` |
| Pedras de boss 1752–1759 | ramo próprio (`:515-713`), inalcançável: elas têm `EF_NOSANC 1` e o teste de `:365` vem antes | ✅ recusa (mesmo efeito) |
| Pedra de Spinner 575 em armadura de outro `UniqueType` | `_NN_Only_Level1_Armor + Type` (224) e `SendItem` da pedra (`:1097-1210`) | ❌ `notify(NoticeCantRefineMore)` (`MessageBoxOk` com código interno, `item.go:1453-1455`) |
| Textos | `SendClientMessage` com `HEADER.ID 0` (`SendFunc.cpp:27-43`); o cliente 7662 só mostra esse | ❌ `sendRefineMessage` usa `w.Send`, que põe o conn no `HEADER.ID` (`refine_feedback.go:31-33`). O próprio commit `ab210eb9` registra que o cliente descarta esse painel |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| RF-01 | Ori na arma +0 equipada | 862 Espada_Curta +0 no `Equip[6]`; 1 Ori | `UseItem` Ori → `Equip[6]` | +1 (`EF_SANC 1`); poeira gasta; `_NN_Refine_Success`; `SendItem` do destino | feliz |
| RF-02 | Ori na arma +5 | arma +5; pilha de 2 Ori | `UseItem` | +6 (PO 6 = 100 %); pilha 1 | feliz |
| RF-03 | Ori na arma +6 | arma +6; Ori | `UseItem` | `_NN_Cant_Refine_More`; Ori fica | controle |
| RF-04 | Lac na arma +6 | arma +6 com sucesso acumulado 10; Lac | `UseItem` | +7 (70 % + 3 × 10 = 100 %) | feliz |
| RF-05 | Lac na arma +9 | arma +9; Lac | `UseItem` | `_NN_Cant_Refine_More`; nada gasto | controle |
| RF-06 | +0 com 3 adicionais | arma com efeitos 2/3/4 (nenhum 43) | `UseItem` Ori | `_NN_Cant_Refine_More`; poeira devolvida | borda |
| RF-07 | Destino é poção | 400 no `Carry[1]` | `UseItem` | `_NN_Only_To_Equips` | controle |
| RF-08 | Destino `EF_NOSANC` | 1742 no `Equip[10]` | `UseItem` | `_NN_Cant_Refine_More` | controle |
| RF-09 | Destino no baú | Espada_Curta +0 no `Cargo[0]` | `UseItem` com `DestType 2` | `_NN_Only_To_Equips`; item do baú igual | borda |
| RF-10 | Destino é o rosto | rosto do personagem no `Equip[0]` | `UseItem` | `_NN_Only_To_Equips` | borda |
| RF-11 | Lac em +10 | Espada_Curta +10 (jóia 1) no `Equip[6]` e no `[7]`; 60 Lac | 60 usos, ressemeia quando os dois chegam a +11 | sucesso ~16 % (`rand() % 100 <= 15`) vira +11 com a jóia; a falha não muda o item | feliz (estat.) |
| RF-12 | Celestial +8 até falhar | 1005 Machado_Vanaheim +8 no `Equip[6]`; Lac | `UseItem` até a primeira falha | a falha volta o item a +0 | borda (estat.) |
| RF-13 | Selado +8 até falhar | 1234 +8 no `Carry[1]`; Lac | `UseItem` até falhar (ressemeia se chegar a +9) | a falha destrói o selado | borda (estat.) |
| RF-14 | Brinco +9 até falhar | 591 Brinco_de_Athena +9 no `Equip[8]`; Lac | `UseItem` até falhar | a falha destrói o brinco | borda (estat.) |
| RF-15 | Pedra do Lorde Orc 1752 | 1752 no `Equip[11]`; Ori | `UseItem` | `_NN_Cant_Refine_More` (EF_NOSANC); pedra e poeira ficam | feliz |
| RF-16 | Spinner em armadura errada | 575 no `Carry[0]`; 1179 Armadura_Dourada(N) (nUnique 6) no `Carry[1]` | `UseItem` | texto 224 "Disponível somente para Aço, Sombrio, Águia, Metal."; pedra devolvida | controle |
| RF-17 | Falha acumula sucesso | arma +8 com sucesso 0; Lac | até 30 usos, ressemeia no sucesso | nas falhas o nível fica e o sucesso acumulado sobe 0 ou 1, ~75 % das vezes | borda (estat.) |
| RF-18 | HP 0 | HP 0 no banco; arma +0; Ori | `UseItem` | ignorado: nada muda, sem texto | controle |
| RF-19 | Arma no inventário (extra) | Espada_Curta +0 no `Carry[1]`; Ori | `UseItem` | `_NN_Only_To_Equips`; nada muda | controle |

Todos os textos são conferidos com o `HEADER.ID 0` do `SendClientMessage`.

Notas sobre a issue #24:

- O RF-01 da issue põe a arma "no inventário". No legado isso é recusado (`_MSG_UseItem.cpp:169-334`). O caso usa a arma equipada, e o inventário virou o RF-19.
- RF-04: com o `SancRate.txt` (PL 7 = 70), o +6 com Lac não é 100 %. O caso semeia sucesso acumulado 10 para chegar a 100 %.
- RF-15: o ramo das pedras de boss é inalcançável no legado (EF_NOSANC); o esperado é a recusa, como no AR-06 da quest 09.
- RF-16: a 575 é a Pedra de Spinner (Type 0); a Adamantita é a 578. O caso segue a 575 da issue.
- RF-17: com Lac, o +3 é 100 % e não falha. O caso usa +8 (10 %).

## Viabilidade do bot

- Tudo é semeado pelo banco com o personagem deslogado. Os itens de equipamento, inventário e baú vão por `putItem` e `putCargoItem`, e o HP por `setCharacter`.
- Para usar a poeira, o bot manda `MSG_UseItem` com `SourType 1`/`SourPos` da poeira e `DestType`/`DestPos` do destino (`P.useItemOn`).
- O cliente não recebe o slot da poeira quando ela é gasta. Por isso a pilha é conferida no banco depois do relog, e os casos repetidos contam o uso localmente.
- Constantes e cálculos: `src/world/quests/21-refinacao-ori-lac.ts`. Suíte: `src/scenarios/quests/q21-refinacao-ori-lac.ts`. Comando: `npm run quest -- 21`.

## Divergências suspeitas no Go

Rodada no Railway em 2026-12-05: 1 ✅ e 18 ❌. Reports: `reports/2026-12-05T14-55-36-197Z-quest-21` e `reports/2026-12-05T18-28-34-741Z-quest-21`.

- Os textos da refinação saem com o `HEADER.ID` do conn, e o `_NN_Only_To_Equips` perde a palavra "equipadas". Isso derruba todos os casos com texto, inclusive aqueles em que a regra do item bate com o legado (RF-01 a RF-08, RF-11, RF-15, RF-17). Issue [w2pp-OpenWYD#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480), finding [045](../findings/045-refino-texto-header-id.md).
- Falta a trava de destino: o Go refina item no inventário, no baú e o rosto (RF-09, RF-10, RF-19). Issue [#481](https://github.com/Jean1dev/w2pp-OpenWYD/issues/481), finding [046](../findings/046-refino-destino-fora-do-equipamento.md).
- A Pedra de Spinner usada em armadura de outro tipo não manda texto (RF-16). Issue [#482](https://github.com/Jean1dev/w2pp-OpenWYD/issues/482), finding [047](../findings/047-spinner-sem-texto-224.md).
- Faltam os ramos do Celestial, do selado e do brinco +9: a falha não zera nem destrói, e o brinco +9 é recusado (RF-12, RF-13, RF-14). Issue [#483](https://github.com/Jean1dev/w2pp-OpenWYD/issues/483), finding [048](../findings/048-refino-ramos-celestial-selado-brinco.md).
