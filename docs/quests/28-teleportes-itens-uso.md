# 28 — Teleportes e itens de uso

Teleportes pelo tile (`_MSG_ReqTeleport`), pergaminhos de viagem e os consumíveis mais comuns do `_MSG_UseItem`, mais o `_MSG_SplitItem`. Os casos vieram da pesquisa de cenários não cobertos (issue [#31](https://github.com/Jean1dev/wyd-automation-tests/issues/31)).

## Resumo

| Regra | Legado | Go (main `f0f79bf7`) |
|---|---|---|
| Teleporte Armia → Noatum | 700 de gold, destino (1044–1046, 1724–1726) (`GetTeleportPosition`; `_MSG_ReqTeleport.cpp:33-63`) | ✅ `world/teleport.go:20`, `handler/movement.go:227-305` |
| Gold insuficiente | `_NN_Not_Enough_Money` (`_MSG_ReqTeleport.cpp:62-63`) | ✅ `movement.go:281-284` |
| Clan dono da zona 4 | teleporta de graça: `if (g_pGuildZone[4].Clan == clan) goto label_tel` (`_MSG_ReqTeleport.cpp:34-37`) | ❌ cobra sempre (`movement.go:281-302`) |
| Portal do Vale (2548,1740) | só com a 3916 no `Equip[13]` (`GetFunc.cpp:926`) | ✅ `movement.go:272-276`, `teleport.go:74` |
| Pergaminho do Retorno (Vol 11) | `DoRecall`: spawn da cidade de `MOB.Merchant`; Mortal abaixo do `FREEEXP` (35) vai para (2112,2042) (`Server.cpp:8497-8527`) | ✅ `item.go:901-906`, `character.go:734-738` (cidade pelo `LastCity`) |
| Gema Estelar (Vol 12) | recusa em `att & 4` (lv < 1000), arena e cidade; senão grava SPX/SPY (`_MSG_UseItem.cpp:1361-1419`) | ⚠️ só a cidade (`item.go:914-931`); sem o bit 4 nem a arena |
| Pergaminho do Portal (Vol 13) | recusa ponto salvo no Pesadelo (9,1)/(8,2) e `att & 4`; senão `DoTeleport(SPX,SPY)` (`_MSG_UseItem.cpp:1422-1452`) | ⚠️ só o Pesadelo (`item.go:933-949`); sem o bit 4 |
| Poção (Vol 1) | soma o `EF_HP` no `ReqHp`, `SendSetHpMp`, pilha −1 (`_MSG_UseItem.cpp:101-148`) | ✅ `item.go:1080-1109` |
| `_MSG_SplitItem` | lista 412–420/2390–2419, pilha nova no primeiro slot livre (`_MSG_SplitItem.cpp:20-96`) | ✅ `item.go:291-325` |
| Pílula Orc do chão com a flag | `_NN_Youve_Done_It_Already`, sem +9 (`_MSG_GetItem.cpp:94-126`) | ✅ (quest 07) |
| Poeira de Fada (Vol 7) | os dois ramos do `rand()%2` levam o Exp ao limiar do próximo nível: +1 nível por uso; no cap não sobe e gasta (`_MSG_UseItem.cpp:1002-1060`) | ✅ `item.go:869-890` |
| Barra de Prata (Vol 185) | 4010 = 100Mi, 4011 = 1Bi; passa de 2G → `_NN_Cant_get_more_than_2G` e devolve (`_MSG_UseItem.cpp:4239-4285`) | ✅ `item.go:1207-1222` (recusa com o `NoticeCargoFull`) |
| Pergaminhos Vol 212 | 3221 → (1090,1766)+rand%3, 4149 → (3895,2878)+rand%3, 3220 só o líder (`_MSG_UseItem.cpp:6134-6208`) | ❌ caem no `rejectUnimplementedConsumable` (`item.go:588-592`, `:672-675`); só a 5137 tem caminho |
| Selo das Almas (Vol 206) | sem efeito e fora do Sub-Celestial: `_NN_GOD2CHARONLY_` (`_MSG_UseItem.cpp:5788-5820`) | ❌ `rejectUnimplementedConsumable` |
| Poção Divina (Vol 64–66) | `DivineEnd` = agora + 8/16/31 dias (`_MSG_UseItem.cpp:2129-2172`) | ✅ `item.go:1116-1140` |
| Chocolate do Amor (Vol 204) | `GetEmptyAffect` = −1 lê `Affect[-1]` e escreve nele (`_MSG_UseItem.cpp:6082-6131`) | ✅ recusa com `NoticeCantEatMore` (`item.go:1393-1414`) |
| Contrato (Vol 41–49) | Clan errado → `_NN_Only_same_kingdom`; fora da guerra `_NN_Only_when_castle_war` (`_MSG_UseItem.cpp:1872-1917`) | ❌ `rejectUnimplementedConsumable` |
| Pedido de Caça (Vol 195) | `HuntingScrolls[item−3432][WarpID−1]`, pilha −1 (`_MSG_UseItem.cpp:20-37`, `:2981-3001`) | ✅ `item.go:598-610` |
| Fogos de artifício (Vol 19) | `SendEmotion(100)`, pilha −1 (`_MSG_UseItem.cpp:1710-1723`) | ❌ `rejectUnimplementedConsumable` |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| TP-01 | Teleporte para Noatum | Armia, 1000 de gold, Clan ≠ o da zona 4 | anda até (2117,2101) e manda `_MSG_ReqTeleport` | Noatum (1044–1046, 1724–1726); gold −700 | feliz |
| TP-02 | Gold insuficiente | 699 de gold, Clan ≠ o da zona 4 | idem | `_NN_Not_Enough_Money`; fica no lugar | borda |
| TP-03 | Clan dono da zona 4 | Clan = `guild_zone[4].clan`, 0 de gold | idem | teleporta de graça | controle |
| TP-04 | Pergaminho do Retorno | 410 ×3 no `Carry[10]`, nível 100, `last_city` 0 | anda até o campo (2200,2110) e usa | spawn de Armia (2086–2100, 2093–2107); pilha 2 | feliz |
| TP-05 | Pergaminho do Portal | 3430 ×3; ponto salvo em Erion (2458,2004) | usa no campo de Armia | teleporta para o ponto salvo; pilha 2 | feliz |
| TP-06 | Portal em `att & 4` | idem, `last_city` 1 | usa em (2624,1724), arena murada de Azran (bit 0x04) | `_NN_Cant_Use_That_Here`; pilha 3 | controle |
| TP-07 | Vale sem a Fada | `last_city` 1 (Azran), `Equip[13]` vazio | anda até (2548,1740) e pede o teleporte | não teleporta | controle |
| TP-08 | Portal com ponto no Pesadelo | 3430 ×3; ponto salvo (1200,200) = bloco (9,1) | usa no campo | `_NN_Cant_Use_That_Here`; pilha 3 | borda |
| UI-01 | Poção | 404 ×3 (EF_HP 500), HP 1 | usa | `SetHpMp` com `ReqHp` = HP + 500; HP sobe; pilha 2 | feliz |
| UI-02 | Poção com quantidade 1 | 404 sem `EF_AMOUNT` | usa | slot vazio | borda |
| UI-03 | Split | 413 ×10 | `_MSG_SplitItem` com 3 | pilhas de 7 (no slot) e 3 (slot livre) | feliz |
| UI-04 | Pílula Orc do chão com a flag | `pilula_orc` 1, 470 no inventário | larga aos pés e pega (`_MSG_GetItem`) | não soma +9 de novo | borda |
| UI-05 | Poeira de Fada | 414 ×20, nível 100; depois 414 ×2 no nível 399 | usa 20 vezes; no cap, 1 vez | +1 nível por uso (nível 120); no cap o nível fica e a poeira é gasta | feliz |
| UI-06 | Gema Estelar em `att & 4` | 700 ×2; ponto salvo em Erion, `last_city` 1 | usa em (2624,1724) | `_NN_Cant_Use_That_Here`; pilha 2; ponto salvo não muda | controle |
| UI-07 | Barra de 100Mi | 4010, gold 0 | usa | gold 100.000.000; slot vazio | feliz |
| UI-08 | Barra de 1Bi perto do teto | 4011, gold 1.500.000.000 | usa | recusa (`_NN_Cant_get_more_than_2G`), gold e barra ficam | borda |
| UI-09 | Vale do Deserto | 3221 | usa | teleporte para (1090–1092, 1766–1768); slot vazio | feliz |
| UI-10 | Vale Congelado | 4149 | usa | teleporte para (3895–3897, 2878–2880); slot vazio | feliz |
| UI-11 | Fama da Guild sem ser líder | 3220, sem guilda | usa | recusa, item fica | controle |
| UI-12 | Selo das Almas num Celestial | 3443 sem efeitos, `class_master` 3 | usa | `_NN_GOD2CHARONLY_`; item fica | controle |
| UI-13 | Panqueca de 7 dias | 3358 | usa | affect 34; `DivineEnd` = agora + 8 dias | borda |
| UI-14 | Chocolate com os affects lotados | 32 affects distintos (sem 9/15) no banco; 1739 ×3 | usa | o legado lê `Affect[-1]`; o port não pode cair | borda |
| UI-15 | Contrato de outro reino | 436 (Vol 41, só o Clan 7), Clan 8 | usa | `_NN_Only_same_kingdom`; item fica | controle |
| UI-16 | Pedido de Caça | 3432 ×3 | usa com WarpID 1 | teleporte para (2370,2106); pilha 2 | feliz |
| UI-17 | Fogos | 1728 ×10 | usa | pilha 9 | feliz |

## Viabilidade do bot

- Tudo vem pelo banco: o item no `Carry[10]` (pilha no `EF_AMOUNT` 61), gold, Clan, `last_city` (cidade do spawn do login), `save_x`/`save_y` (ponto da Gema), `pilula_orc` e os affects (tabela `affect`; a Divina guarda o prazo Unix no `time`). O Clan da zona 4 é lido na `guild_zone` (hoje 0).
- O bot anda até o lugar pedido (o servidor não valida o caminho) e manda o `MSG_UseItem` (22 B; o WarpID@20 do Pedido de Caça sai pelo `useItemWarp`) ou o `MSG_SplitItem` 0x02E5 (`splitItem`).
- O efeito é conferido no cliente (teleporte forçado, gold do `UpdateEtc`, `SetHpMp`, nível, `SendAffect`) e no banco depois do relog (pilha, gold, nível, ponto salvo, affects).
- Mensagens: o legado manda o texto do `Language.txt` num `MessagePanel`; o Go às vezes manda o código do `MessageBoxOk` (`handler/notice.go`). O caso aceita o código quando ele é o mesmo `_NN_` (`NoticeCantUseHere` = `_NN_Cant_Use_That_Here`).
- O bit 0x04 foi procurado no `AttributeMap.dat` (1024×1024, `[y/4][x/4]`). O bloco do Campo de Armia (x 2380–2419, y 2076–2119) é área de quest: o servidor manda o `StartTime` e devolve o personagem para Armia. Os casos usam a arena murada de Azran (x 2608–2647, y 1708–1743), que fica dentro da cidade; por isso o UI-06 não separa o bit do teste de cidade.
- A issue esperava ~50% de +1 nível na Poeira de Fada. O legado sobe sempre: os dois ramos do `rand()%2` fazem a mesma coisa (`_MSG_UseItem.cpp:1006-1047`), e o caso usa isso.
- Constantes: `src/world/quests/28-teleportes-itens-uso.ts`. Suíte: `src/scenarios/quests/q28-teleportes-itens-uso.ts`. Comando: `npm run quest -- 28`.

## Divergências suspeitas no Go

Rodada de 2026-12-05 (15:00–15:27 UTC, TP-06/UI-06 às 18:47 UTC): 18 ✅ 7 ❌ de 25.

- Teleporte grátis do Clan dono da zona 4 não existe (TP-03): [w2pp-OpenWYD#477](https://github.com/Jean1dev/w2pp-OpenWYD/issues/477), finding [070](../findings/070-teleporte-clan-zona4.md).
- Pergaminhos Vol 212 sem efeito (UI-09, UI-10; o UI-11 só recusa com o texto errado): [#478](https://github.com/Jean1dev/w2pp-OpenWYD/issues/478), finding [071](../findings/071-pergaminhos-vol212.md).
- Fogos (Vol 19), Selo das Almas (Vol 206) e Contratos (Vol 41–49) caem no `rejectUnimplementedConsumable` (UI-17, UI-12, UI-15): [#479](https://github.com/Jean1dev/w2pp-OpenWYD/issues/479), finding [072](../findings/072-consumiveis-vol19-206-41.md).
- Portal e Gema sem o bit 0x04 do AttributeMap (TP-06): [#484](https://github.com/Jean1dev/w2pp-OpenWYD/issues/484), finding [073](../findings/073-portal-gema-attributemap.md).
- Sem issue: a Barra de 1Bi recusa com o `NoticeCargoFull` em vez do `_NN_Cant_get_more_than_2G` (o Go tem o `NoticeCantGetMore2G`); o Chocolate com os affects lotados recusa com `_NN_CantEatMore` (o legado escreve no `Affect[-1]`).
