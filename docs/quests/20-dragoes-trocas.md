# 20 — Dragões e trocas: Dragão de Azran, Dragão Dourado, Guarda Real de evento e Jeffi sem Círculo

Quatro NPCs de troca que não fazem parte de uma cadeia de quest. Os casos vêm da issue [#23](https://github.com/Jean1dev/wyd-automation-tests/issues/23). O oráculo é o legado (`Source/Code/TMSrv/_MSG_Quest.cpp`), e o caminho é escolhido pelo `MOB.Merchant`, o byte 17 do template.

Dependências do servidor, todas fechadas: [#458](https://github.com/Jean1dev/w2pp-OpenWYD/issues/458) (Azran), [#459](https://github.com/Jean1dev/w2pp-OpenWYD/issues/459) (Dourado) e [#462](https://github.com/Jean1dev/w2pp-OpenWYD/issues/462) (Guarda Real).

## Resumo

| NPC | Merchant | Posição (NPCGener) | Legado |
|---|---|---|---|
| `Dragao_de_Azran` | 62 (`ARZAN_DRAGON`) | (2486,1687) | `:1397-1469`: exige 2M de gold e, **por slot**, 10× 1721, 2× 1722, 4× 1723, 1× 1724 e 1× 1725. Consome o gold e os materiais (no máximo as quantidades pedidas) e entrega o Griupan 1726 com `EF_SANC` 0..3. Sem gold: `_NN_snowimp_need_2MGold`; sem material: `_NN_Need_5_materials` |
| `Dragao_Dourado` | 4 (`GOLD_DRAGON`) | (2068,2068) | `:1471-1625`: primeiro o mapa de tesouro e a tabela `g_pTreasure`. Depois, com os 7 cristais 421–427 (um de cada), zera os 3 efeitos do `Equip[6]` e aplica `SetItemBonus` (nível `25·7/10` + `ReqLvl`). Recusa arma sem arma (`_NN_Equip_Weapon_To_Enchant`), arma com sanc (`_NN_Only_Nomal_Weapons`) e menos de 7 cristais (`_NN_Gather_7_Clistals`) |
| `Guarda_da_Sorte` (Guarda Real de evento 1) | 100, grade 30 (`GUARDA_REAL_EVT1`) | (2098,2101) | `:2664-2709`: troca uma Bolsa da Sorte 4104 por 4007 com `EF_AMOUNT` 1 (66%) ou 3. O ramo `_rd < 33` para 2 é inalcançável. Sem 4104: `_SN_BRINGITEM` |
| `Jeffi`, sem Círculo no `Equip[13]` | 12 (`JEFFI`) | (2517,1727), Azran | `:560-606` e `Combine` (`Server.cpp:9448`): a cada 10 Restos de Ori 419 (ou Lac 420) entrega 1 Poeira 412 (413), contando a pilha pelo `EF_AMOUNT`. Cobra **uma vez só** 1M de gold e põe o affect 44. Menos de 10: `_NN_Need_10_Particle`; sem gold: `_NN_Need_1000000_Gold` |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| AZ-01 | Griupan | 2M; 10/2/4/1/1 materiais em slots separados | `MSG_Quest` no Dragão de Azran | −2M; 18 slots consumidos; Griupan 1726 +0..+3; `_NN_snowimp_create_success` | feliz |
| AZ-02 | Excesso de Bolas de Neve | como AZ-01 com 11 × 1721 | clicar | consome 10; sobra 1 | borda |
| AZ-03 | Bolas empilhadas | 10 × 1721 num slot (`EF_AMOUNT` 10) | clicar | `_NN_Need_5_materials` (conta por slot) | borda |
| AZ-04 | Sem o Chapéu | falta o 1724 | clicar | `_NN_Need_5_materials` | controle |
| AZ-05 | Gold curto | 1.999.999 | clicar | `_NN_snowimp_need_2MGold` | controle |
| DD-01 | Encanto de arma | cristais 421–427; arma sanc 0 no `Equip[6]` | clicar no Dragão Dourado | efeitos refeitos; cristais consumidos | feliz |
| DD-02 | Arma +1 | idem com `EF_SANC` 1 | clicar | `_NN_Only_Nomal_Weapons` | controle |
| DD-03 | Sem arma | 7 cristais, sem `Equip[6]` | clicar | `_NN_Equip_Weapon_To_Enchant` | controle |
| DD-04a | Mapa do Tesouro completo | peças 788..793 nos slots 0, 1, 9, 10, 18, 19 | clicar no Dragão Dourado | peças consumidas; `_NN_Treasure_Map`; nenhum prêmio | controle |
| DD-04b | Peça avulsa | 1 × 788 | clicar | a peça vira o 485; `_NN_Congratulations` | borda |
| DD-04c | `g_pTreasure` vazio | 1 × 485, sem cristais | clicar | nenhuma troca; `_NN_Gather_7_Clistals` | controle |
| DD-05 | `+trsource/+trrate` | GM configura 2 entradas | clicar | prêmio ou `_NN_Next_Chance`; bug `Rate[1]` com índice do slot | borda (descartado) |
| GR-01 | Sorteio | 28 × 4104 | clicar 28 vezes | 4007 com quantidade 1 (~66%) ou 3; **nunca 2** | borda (estat.) |
| GR-02 | Sem a bolsa | sem 4104 | clicar | `_SN_BRINGITEM` | controle |
| JF-01 | Poeira de Ori | 10 × 419; 1M | clicar no Jeffi | +1 × 412; −1M | feliz |
| JF-02 | Ori e Lac juntos | 20 × 419 + 10 × 420; 1M | clicar | 2 × 412 + 1 × 413; **só −1M** | borda |
| JF-03 | Falta resto | 9 × 419; 1M | clicar | `_NN_Need_10_Particle`; nada muda | controle |
| JF-04 | Falta gold | 10 × 419; 999.999 | clicar | `_NN_Need_1000000_Gold` | controle |
| JF-05 | Pilha de Ori | 419 com `EF_AMOUNT` 10 | clicar | conta como 10 e converte | borda |

## Viabilidade do bot

- Toda a pré-condição vem do banco (gold, itens do inventário e do `Equip[6]`). O efeito é conferido pelo cliente (fala do NPC, gold, `SendItem`) logo depois do clique.
- O DD-04 da issue ("mapa de tesouro com `g_pTreasure` vazio") virou três casos, porque o clique no Dragão Dourado passa primeiro pelo `CombineTreasureMap` (`Server.cpp:9337-9435`, peças 788..793) e só depois pela tabela `g_pTreasure` (`_MSG_Quest.cpp:1479-1546`).
- DD-05 fica descartado: a tabela `g_pTreasure` só se preenche pelos comandos de GM `+trsource/+trtarget/+trrate` do legado (`imple.cpp:857-918`). O Go não tem esses comandos e mantém a tabela zerada, como o `gameconfig.txt` de referência (`golddragon.go`, comentário de `goldDragonTreasure`). Em produção o ramo não é alcançável nem no legado sem um GM.
- Azran e Jeffi ficam longe de Armia: o bot vai pelo Grifo até o Jardim dos Deuses e anda a rota de `08-circulo-divino`.
- O inventário base tem 30 slots (`BASE_CARRY_SLOTS`); por isso o GR-01 usa 28 bolsas.
- Constantes: `src/world/quests/20-dragoes-trocas.ts`. Suíte: `src/scenarios/quests/q20-dragoes-trocas.ts`. Comando: `npm run quest -- 20`.

## Resultado

Rodada de 2026-12-15 (deploy `3aa2300d`, `npm run quest -- 20 --case DD-04a --case DD-04b --case DD-04c`): 3 ✅. Report: `reports/2026-12-15T00-14-37-746Z-quest-20`.

| Caso | Resultado |
|---|---|
| DD-04a mapa completo | ✅ 00:14:58 UTC: "Mapa do tesouro está concluído.", as seis peças somem e nada é entregue |
| DD-04b peça avulsa | ✅ 00:15:16 UTC: "Parabéns!", o 788 do slot 0 vira 485 |
| DD-04c `g_pTreasure` vazio | ✅ 00:15:33 UTC: "Consiga 7 cristais, daí fale comigo.", o 485 fica |
| DD-05 | descartado (sem `+trsource/+trrate` no Go; ver "Viabilidade do bot") |
| GR-01, GR-02 | cobertos pelo reteste da [#50](https://github.com/Jean1dev/wyd-automation-tests/issues/50) ([PR #51](https://github.com/Jean1dev/wyd-automation-tests/pull/51)), depois do deploy da correção da [w2pp-OpenWYD#534](https://github.com/Jean1dev/w2pp-OpenWYD/issues/534) |

Rodada de 2026-12-12/13 (deploy `484ca66`): AZ-01…05 e DD-01…03 ✅; DD-04/05 ⏸️ (#36). O `Jeffi` agora aparece, então os JF rodam sem a trava: JF-01…05 ✅ (03:07–03:15 UTC, `reports/2026-12-13T03-05-13-691Z-quest-20`). A `Guarda_da_Sorte` continua sem aparecer perto de (2098,2101): GR-01/02 seguem ⏸️ pela [#534](https://github.com/Jean1dev/w2pp-OpenWYD/issues/534), que fica aberta só por ela. Para rodar os GR depois da correção: `WYD_ASSUME_534=1 npm run quest -- 20 --case GR-01 --case GR-02`.

Reteste de 2026-12-15 (deploy 3aa2300, depois do fechamento da [~~#534~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/534)): a `Guarda_da_Sorte` aparece e a trava `WYD_ASSUME_534` saiu da suíte. GR-01 ✅ (00:18 UTC: 28 cliques, 22× quantidade 1, 6× quantidade 3, nunca 2) e GR-02 ✅ ("Você deve trazer o item Bolsa_da_Sorte.", gold intacto).

Rodada de 2026-12-11 no Railway (`npm run quest -- 20`): 8 ✅, 0 ❌, 7 ⏸️, 2 sem rota.

| Caso | Resultado |
|---|---|
| AZ-01 a AZ-05 | ✅ |
| DD-01 a DD-03 | ✅ (no DD-03 o personagem novo chega com uma arma no `Equip[6]` mesmo com o slot apagado no banco; o bot a guarda no inventário antes do clique) |
| DD-04, DD-05 | ⏸️ precisam de mapa de tesouro e de comandos de GM (#36) |
| GR-01, GR-02 | ⏸️ a `Guarda_da_Sorte` não aparece para o cliente: [w2pp-OpenWYD#534](https://github.com/Jean1dev/w2pp-OpenWYD/issues/534) |
| JF-01 a JF-05 | ⏸️ o `Jeffi` não aparece para o cliente (a quest 08 também falha por isso): [w2pp-OpenWYD#534](https://github.com/Jean1dev/w2pp-OpenWYD/issues/534) |

Desde 2026-12-15 o GR e o JF rodam sem trava: `npm run quest -- 20`.
