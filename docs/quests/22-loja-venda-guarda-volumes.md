# 22 — Loja, venda e guarda-volumes

Compra e venda na loja de NPC (`MSG_Buy` 0x0379, `MSG_Sell` 0x037A), gold do baú da conta (`MSG_Deposit` 0x0388, `MSG_Withdraw` 0x0387) e itens arrastados para o baú (`MSG_TradingItem` 0x0376 com o `WarpID` do Guarda_Carga). Os casos vieram da pesquisa de cenários não cobertos (issue [#25](https://github.com/Jean1dev/wyd-automation-tests/issues/25)). As flags que o port assume (imposto da cidade) estão em [w2pp-OpenWYD#469](https://github.com/Jean1dev/w2pp-OpenWYD/pull/469) (`docs/migration/flags-legado.md`).

## Resumo

| Regra | Legado (`Source/Code/TMSrv/`) | Go (main `f0f79bf7`) |
|---|---|---|
| Depósito: valor negativo ou maior que o gold | `_NN_Cant_Deposit_That_Much` (`_MSG_Deposit.cpp:34,56`) | ✅ mesmo texto (`handler/cargo.go:49-51`) |
| Depósito/retirada que passa de 2G | texto `_NN_Cant_get_more_than_2G` no MessagePanel (`_MSG_Deposit.cpp:38-53`, `_MSG_Withdraw.cpp:38-52`) | ❌ `notify(NoticeCargoFull)`: MessageBoxOk com o código local 14, sem o texto (`handler/cargo.go:53-55,85-87`, `notice.go:99-103`) |
| Depósito/retirada sem NPC | não exige NPC | ✅ não exige |
| Gold do baú depois do depósito | eco + `SendCargoCoin` (`_MSG_Deposit.cpp:42-47`) | ✅ eco + `MsgUpdateCargoCoin` + `SendEtc` (`cargo.go:98-102`) |
| Baú pelo `MSG_TradingItem` longe do Guarda_Carga ou com `WarpID` de outro NPC | sinal 412 (`SendClientSignal(conn, ESCENE_FIELD, 412)`), nada move (`_MSG_TradingItem.cpp:45-71`) | ⚠️ nada move, mas sem o sinal 412 (`handler/item.go:2594-2596`, `nearCargoGuard` 2698-2704) |
| Exceção do HT com a skill 0x2000 | acessa o baú de qualquer lugar (`_MSG_TradingItem.cpp:45`) | ❌ não portada (fora dos casos) |
| `DestSlot` do baú fora de 0..127 | log de erro e nada move (`_MSG_TradingItem.cpp:101-105,156-160`) | ✅ `itemSlot` devolve nil (`item.go:2686-2691`) |
| Baú por conta | `pUser[conn].Cargo` da conta | ✅ `w.Cargo(AccountID)`, carregado no login da conta (`handler/login.go:90`) |
| Imposto na compra | `+P·CityTax/100` com `0 < CityTax < 30`; metade vira GuildTax (`_MSG_Buy.cpp:104-121`) | ❌ sem imposto (`handler/shop.go:47-51`; documentado em #469) |
| Desconto da guilda dona | `7·Preço/10` (`_MSG_Buy.cpp:129-133`) | ❌ não portado |
| Gold insuficiente | `_NN_Not_Enough_Money` (`_MSG_Buy.cpp:147-151`) | ✅ (`shop.go:93-102`) |
| Slot de destino ocupado | reenvia o slot e recusa (`_MSG_Buy.cpp:159-163`) | ✅ (`shop.go:84-88`) |
| NPC com `Merchant ≠ 1` | `_NN_Only_Merchant_Sells` (`_MSG_Buy.cpp:55-59`) | ✅ (`merchantInView`, `shop.go:127-136`) |
| Compra/venda com troca aberta | `RemoveTrade` e recusa (`_MSG_Buy.cpp:32-43`, `_MSG_Sell.cpp:32-37`) | ❌ sem checagem (`shop.go:56-77,148-175`) |
| Item de guilda 508/446/526–531 sem `GuildLevel` | mensagem 114 (`_MSG_Buy.cpp:179-184`) | ❌ sem checagem; nenhum mercador vende o 508 |
| Preço de venda | `P/4`; `/2` acima de 10.000, `×2/3` acima de 5.000; depois `×(100−CityTax)/100` com taxa 0..30 (`_MSG_Sell.cpp:142-193`) | ✅ a cadeia; ❌ sem imposto (`shop.go:166-172`; #469) |
| Venda de poção (EF_VOLATILE 1) | `_NN_Cant_Sell_Potion` (`_MSG_Sell.cpp:134-140`) | ❌ vende |
| Venda que passa de 2G | gold satura em 2G e o item é apagado, sem aviso (`_MSG_Sell.cpp:216-219`) | ❌ soma sem teto (`shop.go:173`) |
| Venda do equipamento (`MyType 0`) | vende e manda `SendEquip` para `MyPos < 8` (`_MSG_Sell.cpp:74-83,231-232`) | ❌ só `MyType 1` (`shop.go:157-159`) |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| CG-01 | Depositar 1.000 de 1.000 | gold 1.000, baú 0 | `MSG_Deposit` 1.000 | gold 0; baú 1.000; `SendCargoCoin` | feliz |
| CG-02 | Depositar mais que o gold | gold 100 | `MSG_Deposit` 101 | `_NN_Cant_Deposit_That_Much` | controle |
| CG-03 | Depósito que passa de 2G | baú 1.999.999.999 | `MSG_Deposit` 2 | `_NN_Cant_get_more_than_2G` | borda |
| CG-04 | Depositar −1 | gold 100 | `MSG_Deposit` −1 | `_NN_Cant_Deposit_That_Much` | borda |
| CG-05 | Retirada que passa de 2G | gold 2.000.000.000, baú 1 | `MSG_Withdraw` 1 | `_NN_Cant_get_more_than_2G` | borda |
| CG-06 | Inventário → baú | Lactolerium (413) no `Carry[0]`, ao lado do Guarda_Carga (2144,2082) | `MSG_TradingItem` carry 0 → cargo 0, `WarpID` do guarda | item no baú (banco) | feliz |
| CG-07 | Baú longe do guarda | idem, em (2060,2140), a mais de 23 de todo NPC | idem, com o `WarpID` do guarda | sinal 412; nada move | controle |
| CG-08 | `WarpID` de mercador | idem, ao lado da Aki (Merchant 1) | idem, com o `WarpID` da Aki | sinal 412; nada move | controle |
| CG-09 | Baú da conta | A move o item para o baú e sai; B é criado na mesma conta | B abre o Guarda_Carga (`MSG_REQShopList`) | `SendItem` do baú com o item | feliz |
| CG-10 | `DestSlot` 128 | 413 no `Carry[0]`, ao lado do guarda | `MSG_TradingItem` carry 0 → cargo 128 | nada move | borda |
| CG-11 | Gold do baú sem NPC | gold 1.000, em (2060,2140) | Deposit 500 e Withdraw 200 | os dois funcionam: gold 700, baú 300 | borda |
| SH-01 | Compra com imposto | `CityTax` 10 em Armia, sem guilda | compra o Pergaminho do Retorno (410, Price 1.500) na Aki | paga 1.650; o NPC de imposto ganha 37 de EXP | feliz |
| SH-02 | Guilda dona | membro da guilda dona de Armia | idem | paga 7·1.650/10 = 1.155 | feliz |
| SH-03 | Gold = preço − 1 | gold 1.499 | idem | `_NN_Not_Enough_Money`; nada muda | controle |
| SH-04 | Slot ocupado | 413 no `Carry[5]` | compra para o `Carry[5]` | recusa; gold e slot iguais | controle |
| SH-05 | `Merchant ≠ 1` | ao lado do Guarda_Carga (Merchant 2) | `MSG_Buy` com o id do guarda | `_NN_Only_Merchant_Sells` | controle |
| SH-06 | Troca aberta | Lança Escorpião (850) no `Carry[3]`; B ao lado | A abre a troca com B e compra; reabre e vende | as duas recusadas (troca desfeita) | controle |
| SH-07 | Venda Price 40.000 | 850 no `Carry[0]` | vende na Aki | 10.000 → 6.666 → (taxa 10) 5.999 | feliz |
| SH-08 | Venda Price 100.000 | Elmo de Aço (1161) no `Carry[0]` | vende na Aki | 25.000 → 12.500 → (taxa 10) 11.250 | feliz |
| SH-09 | Poção | Poção de Cura (400) no `Carry[0]` | vende | `_NN_Cant_Sell_Potion` | controle |
| SH-10 | Venda que passa de 2G | gold 1.999.999.000; Faca Quimérica (835, Price 20.000 → 5.000) | vende | gold 2.000.000.000; item apagado; sem aviso | borda |
| SH-11 | Item equipado | 1161 no `Equip[1]` | `MSG_Sell` `MyType 0`, `MyPos 1` | gold +12.500 (taxa 0); `SendEquip` | borda |
| SH-12 | `CityTax` 30 | `guildtax 30` em Armia | compra e venda | compra sem imposto; venda com −30% | borda |
| SH-13 | Medalha da Guilda | sem `GuildLevel` | compra o 508 | mensagem 114 | controle |

## Viabilidade do bot

- Gold, baú (`account.cargo_coin`) e itens são semeados pelo banco com o personagem deslogado. O baú é carregado no login da conta, e o logout da criação do personagem grava o baú vazio; por isso o seed do baú espera 6 s antes de escrever.
- O imposto e o dono da cidade (`guild_zone.city_tax`/`charge_guild`) só mudam na guerra de cidades ou com o `/guildtax` do líder da guilda dona, e o tmServer só lê `guild_zone` no boot. No Railway não há dono e a taxa é 0. Por isso SH-01, SH-02 e SH-12 têm `precheck` e ficam ⏸️ enquanto a cidade não tiver dono e taxa. SH-07, SH-08, SH-10 e SH-11 comparam com o legado na taxa lida do banco; o passo do imposto (taxa 10) fica na nota.
- Nenhum mercador vende o 508: as lojas de todos os Merchant 1 de Armia (sondagem de 2026-12-05) e os `Carry` de `Release/TMsrv/run/npc` não têm 508/509/446/526–531. SH-13 fica ⏸️.
- NPCs: Aki (2144,2088), Guarda_Carga (2144,2082), mais guardas em (2102,2116), (2104,2050) e (2185,2142). O ponto "longe" (2060,2140) fica a mais de 23 de todos.
- Constantes e contas do legado: `src/world/quests/22-loja-venda-guarda-volumes.ts`. Suíte: `src/scenarios/quests/q22-loja-venda-guarda-volumes.ts`. Comando: `npm run quest -- 22`.

## Divergências suspeitas no Go

Rodada de 2026-12-05 (`reports/2026-12-05T18-36-22-527Z-quest-22`): 12 ✅, 8 ❌, 4 ⏸️.

- Baú: a recusa de 2G chega sem o texto do legado, e o `TradingItem` negado não manda o sinal 412. Issue [w2pp-OpenWYD#485](https://github.com/Jean1dev/w2pp-OpenWYD/issues/485), finding [050](../findings/050-bau-recusas-sem-texto-e-sinal-412.md).
- Loja: o Go vende poção, ignora a troca aberta e não vende item equipado. Issue [w2pp-OpenWYD#486](https://github.com/Jean1dev/w2pp-OpenWYD/issues/486), finding [051](../findings/051-loja-pocao-troca-equipamento.md).
- Venda que passa de 2G: o Go soma sem teto. É um quirk do legado listado em [w2pp-OpenWYD#468](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468), que ainda espera decisão, por isso não abri issue nova.
- O Go não cobra imposto da cidade na loja de NPC. Isso já está documentado em [#469](https://github.com/Jean1dev/w2pp-OpenWYD/pull/469) e fica só como nota.
