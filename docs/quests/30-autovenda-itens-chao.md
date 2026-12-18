# 30 — Autovenda e itens no chão

A autovenda (loja pessoal) vende itens do baú da conta, parado numa cidade; o comprador paga em gold, que vai para o baú do vendedor menos o imposto da cidade. Os casos vieram da pesquisa de cenários não cobertos (2026-12-04) e estão na [#33](https://github.com/Jean1dev/wyd-automation-tests/issues/33). Os valores de `NewbieEventServer`, `isDropItem` e `CityTax` que o port assume estão em `docs/migration/flags-legado.md` ([w2pp-OpenWYD#469](https://github.com/Jean1dev/w2pp-OpenWYD/pull/469), para a [#467](https://github.com/Jean1dev/w2pp-OpenWYD/issues/467)).

**Itens no chão:** o dono decidiu que o jogo não terá itens largados no chão (comentário na #33). O legado de referência roda assim também (`DropItem 0` no `gameconfig.txt`, `Server.cpp:686,1460`). O esperado do `DropItem` é, portanto, "nada acontece". Os casos que dependem de um item no chão (CH-02..CH-04) ficam bloqueados.

## Resumo

| Regra | Legado | Go (main `f0f79bf7`) |
|---|---|---|
| Servidor de novato | sem `NewbieEventServer` recusa com "Recomendado somente no servidor novato." (`_MSG_SendAutoTrade.cpp:46-50`) | abre sempre (divergência documentada no #469; só nota) |
| Só na cidade | `BASE_GetVillage(TargetX, TargetY)` 0..4 e fora do retângulo 2123–2148 × 2139–2157, senão `_NN_OnlyVillage` (`_MSG_SendAutoTrade.cpp:52-69`) | `world.Village` e `inAutoTradeForbiddenRect` (`handler/autotrade.go:70-75`), com `MessageBoxOk` 42 |
| Preço | 1..1999999999; item sem preço ou preço sem item: recusa silenciosa (`:74-83`) | igual (`autotrade.go:96-99`) |
| Lista negra | 508, 509, 522, 526–531, 446, 747, 3993 (`:81-83`) | igual (`autotrade.go:30-33`) |
| `EF_NOTRADE` | `_NN_Cant_MoveItem` (`:85-89`) | ❓ não checa (TODO em `autotrade.go:111-112`) |
| Item declarado = baú | `memcmp`, senão `RemoveTrade` (`:91-95`) | `sameItem` (`autotrade.go:113-116`) |
| Tax | `g_pGuildZone[Village].CityTax` (`:99`), 5 no `Guild.txt` | `world.CityTax` = 5 (`city.go:62`) |
| Compra adulterada | Tax, Price, item e baú conferidos (`_MSG_ReqBuy.cpp:72-88`) | igual (`autotrade.go:198-203`) |
| Baú do vendedor > 2e9 | `_NN_Cant_get_more_than_2G` (`_MSG_ReqBuy.cpp:97-103`) | `MessageBoxOk` 44 (`autotrade.go:209-212`) |
| Inventário cheio | procura até `MAX_CARRY-4` e compara com `MAX_CARRY`: a mensagem `_NN_You_Have_No_Space_To_Trade` nunca sai e o item cai num slot de bolsa (`_MSG_ReqBuy.cpp:105-119`, bug do legado) | `firstFreeTradeSlot` nos slots liberados e `MessageBoxOk` 45 (`autotrade.go:213-217`) |
| Venda | item ao comprador, gold do comprador − preço, baú do vendedor + preço − `(preço/100)×Tax` se preço ≥ 100000 (`_MSG_ReqBuy.cpp:129-163`), `SaveUser` na hora | igual em memória (`autotrade.go:219-232`); o baú vai ao banco no save |
| Em autovenda | `DropItem` e `Sell` do baú: `_NN_CantWhenAutoTrade` (`_MSG_DropItem.cpp:39-43`, `_MSG_Sell.cpp:38-42`) | `DropItem`: `MessageBoxOk` 10 (`item.go:41-44`); `Sell` do baú não existe (`shop.go:157-159`) |
| `DropItem` | com `isDropItem 0` sai depois das travas, sem efeito (`_MSG_DropItem.cpp:52-53`) | sem gate: o item vai para o chão (`item.go:30-74`) |
| Medalha 508 | com `isDropItem 1`: `_NN_Guild_Medal_Cant_Be_Droped` (`:110-145`) | lista negra, retorno silencioso (`item.go:19-25,64-66`) |

As recusas do legado são `SendClientMessage` (`MessagePanel` com o texto do `Language.txt`); o Go manda `MessageBoxOk` com o código do `notice.go` (placeholder, `notice.go:94-103`). Os casos exigem o texto do legado e registram o código do Go.

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| AT-01 | Loja aberta em Armia | 1101 no baú[0] | `SendAutoTrade` preço 1.000 | loja aberta; `Tax` = 5 | feliz |
| AT-02 | Fora da cidade | idem, em (2095,2172) | `SendAutoTrade` | "Apenas na cidade." | controle |
| AT-03 | Item `EF_NOTRADE` | 1101 com `EF_NOTRADE` 1 no baú[0] | `SendAutoTrade` | "Este item não pode ser movimentado." | controle |
| AT-04 | Preço 2.000.000.000 | 1101 no baú[0] | `SendAutoTrade` | recusa silenciosa | borda |
| AT-05 | Item declarado diferente | 1101 no baú[0], declara 1102 | `SendAutoTrade` | recusa | borda |
| AT-06 | Compra | loja com 1101 a 200.000; comprador com 1.000.000 | `ReqTradeList` + `ReqBuy` | comprador com 1101 e 800.000; baú do vendedor + 190.000 (imposto 10.000) | feliz (multi-bot) |
| AT-07 | Price ou Tax adulterados | idem | `ReqBuy` com Price − 1 e com outro Tax | nada muda | controle |
| AT-08 | Baú perto de 2e9 | baú com 1.999.999.500; preço 1.000 | `ReqBuy` | "Não é possível armazenar mais que 2 bilhões de Gold." | borda |
| AT-09 | Inventário cheio | comprador com os 30 slots ocupados | `ReqBuy` | "Não há espaço no inventário para realizar transações." (2026-12-18, depois do #553: ✅ com o texto) | borda |
| AT-10 | Em autovenda | loja aberta, 1102 no Carry[0] | `DropItem` do Carry[0] e `Sell` do baú[0] | "Não é possiível durante a auto venda."; nada sai do lugar | controle |
| AT-11 | Retângulo proibido | em (2135,2148) | `SendAutoTrade` | "Apenas na cidade." | borda |
| CH-01 | `DropItem` | 1101 no Carry[0] | `DropItem` aos pés | nada acontece | controle |
| CH-02 | Pegar item de outro | — | — | ⏸️ sem itens no chão | feliz (multi-bot) |
| CH-03 | Item a 4 células | — | — | ⏸️ sem itens no chão | borda |
| CH-04 | Gold no chão perto de 2e9 | — | — | ⏸️ sem itens no chão | borda |
| CH-05 | Medalha 508 | 508 no Carry[0] | `DropItem` | a medalha fica no inventário | controle |

## Viabilidade do bot

- Baú (`item` com `owner_kind = 'account_cargo'`) e gold do baú (`account.cargo_coin`) semeados pelo banco com o personagem deslogado (`Db.putCargoItem`, `Db.setCargoCoin`).
- A loja aberta é a lista `0x0397` S→C que o dono recebe (com o `Tax`); o comprador pede a lista com `0x039A` e compra com os dados dela (`0x0398`). O vendedor recebe o `UpdateCargoCoin` (`0x0339`). O banco é conferido depois do logout dos dois.
- AT-02 e AT-11 andam até o ponto antes de abrir a loja; o comprador anda até o lado do vendedor.
- Constantes: `src/world/quests/30-autovenda-itens-chao.ts`. Suíte: `src/scenarios/quests/q30-autovenda-itens-chao.ts`. Comando: `npm run quest -- 30`.

## Divergências suspeitas no Go

Rodada de 2026-12-05 no Railway (`reports/2026-12-05T18-33-49-385Z-quest-30` e `reports/2026-12-05T23-25-47-014Z-quest-30`): 6 ✅, 7 ❌, 3 ⏸️.

- **Itens no chão** (CH-01): o `DropItem` leva o item para o chão; o legado de referência e a decisão do dono pedem "nada acontece". [w2pp-OpenWYD#487](https://github.com/Jean1dev/w2pp-OpenWYD/issues/487), finding [075](../findings/075-dropitem-chao.md).
- **`EF_NOTRADE`** (AT-03): a loja abre com o item. [w2pp-OpenWYD#490](https://github.com/Jean1dev/w2pp-OpenWYD/issues/490), finding [076](../findings/076-autovenda-ef-notrade.md).
- **Textos de recusa** (AT-02, AT-08, AT-09, AT-10, AT-11; e o "O item foi vendido." do AT-06): o comportamento está certo, mas o aviso é `MessageBoxOk` com o código do `notice.go`, e o `Sell` do baú em autovenda não responde. [w2pp-OpenWYD#491](https://github.com/Jean1dev/w2pp-OpenWYD/issues/491), finding [077](../findings/077-autovenda-textos-de-recusa.md).
- **Sem issue (divergência documentada no #469):** a autovenda abre sem `NewbieEventServer`; o legado recusaria com "Recomendado somente no servidor novato.".
