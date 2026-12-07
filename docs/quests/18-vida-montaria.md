# 18 — Vida da montaria

Choco do ovo, crescimento da cria por abate, Âmago, ração, Mestre de Montaria, Perzen, bônus da adulta e absorção de dano. Issue [#21](https://github.com/Jean1dev/wyd-automation-tests/issues/21). O resultado esperado vem do legado C++ (oráculo); onde o texto da issue diverge do legado, vale o legado (anotado abaixo).

## Resumo

O estado da montaria mora nos efeitos do item (`Basedef.cpp:1599-1612`): `stEffect[0].sValue` = HP, `stEffect[1].cEffect` = nível, `stEffect[1].cValue` = vitalidade, `stEffect[2].cEffect` = ração, `stEffect[2].cValue` = abates da cria. Ovos 2300–2329, crias 2330–2359, adultas 2360–2389.

| Regra | Legado | Go (main `f0f79bf7`) |
|---|---|---|
| Choco (PO/PL no ovo) | `_MSG_UseItem.cpp:842-917`: `INCUDELAY` > 0 recusa; o `EF_INCUBATE` lido é o da instância (0), então choca no 1º sucesso; vira `+30`, HP 20000, nível 1, vitalidade `rand()%20+10`, ração 30, abates 1. `MountProcess(conn, 0)` é no-op (`Server.cpp:4637-4643`): a cria **não** é invocada no choco | ✅ `refine.go:178-186, 294-325` |
| Abates da cria | `MobKilled.cpp:263-315`: conta se nível da cria < nível do mob e < 100; limiar nível+25/35/45/55/65/75 (2330–2335) ou +100 | ✅ `mobkilled.go:160-230` |
| Ração (Vol 15) | `_MSG_UseItem.cpp:1477-1561`: só no `Equip[14]`, espécie com remapeamento (27→6, 28→9), HP +5000 (teto 30000 e depois o MaxHp do molde), ração +2 (teto 100), som 270; HP 0 devolve | ❌ sem rota ([#453](https://github.com/Jean1dev/w2pp-OpenWYD/issues/453); PR [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472)) |
| Âmago (Vol 16) | `_MSG_UseItem.cpp:1563-1685`: remapeamento 28→21 e 27→10; cura HP 20000/ração 100 **antes** do teto de 120 (exploit); adulta rola `g_pSancRate[2][nível/10]` (80% a partir do 100), falha tira 1 nível com 1/5; cria evolui em 25 (Porco), 50 (Javali), 100 (demais) | ❌ sem rota ([#454](https://github.com/Jean1dev/w2pp-OpenWYD/issues/454); PR #472) |
| Catalisador/Restaurador (Vol 94/93) | `_MSG_UseItem.cpp:5014-5180`: grupo da montaria ≠ grupo do item → `_NN_Mount_Not_Match` | ❌ "não implementado" (PR #472) |
| Mestre de Montaria (Merchant 58) | `_MSG_Quest.cpp:170-235`: viva → `_NN_Cure_animals`; confirm 0 → preço; sem gold → `_NN_Not_Enough_Money`; cura: −Price, vitalidade −`rand()%3`, HP 20, ração 5; vitalidade ≤ 0 → `_NN_Cure_failed` e o slot 14 é apagado | ❌ sem rota ([#457](https://github.com/Jean1dev/w2pp-OpenWYD/issues/457); PR [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471)) |
| Perzen (grade 7/8/9) | `_MSG_Quest.cpp:2398-2425`: troca `Carry[0]` do NPC por `Carry[1]` com 30 dias; sem o item → `SendSay(_SN_BRINGITEM)` | ✅ troca (`misc.go:1251`); sem o item só loga |
| Bônus da adulta | `Basedef.cpp:1614-1633`: só `idx >= 2362` com HP > 0: dano (nv+20)·750/100, magia (nv+15)·110/100, evasão 80, resist. 32; velocidade 6 para 2360–2390 viva (`:4678-4696`) | ✅ combate (`mount.go:88-126`); velocidade 6 para **qualquer** item no slot 14 (`item.go:2496`) |
| Absorção | mob: jogador recebe 3D/4 (mín. 1), montaria perde D−3D/4 (`Server.cpp:10030-10039, 10115`); jogador: montaria perde metade (`_MSG_Attack.cpp:1629`) | ❌ ([#456](https://github.com/Jean1dev/w2pp-OpenWYD/issues/456); PR #472) |
| Tirar a cria do slot 14 | `_MSG_TradingItem.cpp:425-426` → `MountProcess(conn, Mount)` apaga o pet | ✅ `item.go:840` |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| MT-01 | PO choca o ovo | Ovo de Porco 2300 no `Equip[14]`, PO 412 no `Carry[20]` | UseItem PO → slot 14 | 2330, HP 20000, nv 1, vit 10–29, ração 30, abates 1; PO gasto; texto de choco | feliz |
| MT-02 | Ovo esperando | Ovo de Lobo 2302 com `INCUDELAY` 3 | UseItem PO | `_NN_Incu_Wait_More`, PO devolvido, ovo igual | controle |
| MT-03 | Javali `INCUBATE` 1 | Ovo de Javali 2301 | UseItem PO | choca no 1º sucesso (2331) | borda |
| MT-05 | Cria sobe por abate | Cria de Porco nv 1, abates 24 | cria mata 2 mobs de nível > 1 | nv 2 no limiar 26 (= 26º abate contando de 0), abates 1, `_NN_Mount_Level` | feliz |
| MT-06 | Mob fraco não conta | Cria nv 10, abates 5 | cria mata mob de nível ≤ 10 | contador igual | controle |
| MT-07 | Cria nv 99 | Cria de Porco nv 99, abates 123 (a de Lobo não foi invocada no login) | cria mata mobs do Campo de Treino | sem ganho (mob de nível < 99) | borda |
| MT-08 | Âmago evolui a cria | Cria de Lobo 2332 nv 99 | Âmago 2392 | 2362, nv 0, vit 100–119 | feliz |
| MT-09 | Limiar do Porco | Cria de Porco nv 24 | Âmago 2390 | 2360, vit 25–44 | borda |
| MT-10 | Espécie errada | Lobo 2362 | Âmago de Porco | `_NN_Mount_Not_Match`, devolvido | controle |
| MT-11 | Svadilfari | 2387 nv 5 | Âmago 2417, depois 2400 | 2417 recusado; 2400 aceito (nv 6, HP 20000, ração 100) | borda |
| MT-12 | Teto 120 | Lobo nv 120, HP 100, ração 10 | Âmago 2392 | `_NN_Cant_Upgrade_More`, Âmago volta, HP curado (≤ MaxHp) e ração 100 | borda |
| MT-13 | Estatística | Lobo nv 105 | 50 Âmagos (2 rodadas de 25) | ~80% sucesso, ~1/5 das falhas perde 1 nv, nunca > 120 | borda |
| MT-14 | HP 0 | Lobo HP 0 | Âmago | devolvido sem efeito | controle |
| MT-15 | Ração | Lobo HP 1000, ração 50 | Ração de Lobo 2422 (pacote 5) | HP 6000, ração 52, pacote 4, som 270 (abaixo do MaxHp 7000 do molde do Lobo) | feliz |
| MT-16 | Ração errada | Lobo | Ração de Javali 2421 | `_NN_Mount_Not_Match`, devolvida | controle |
| MT-17 | Sleipnir | 2388 | Ração 2432, depois 2429 | 2432 recusada; 2429 aceita (28→9) | borda |
| MT-18 | Alvo fora do 14 | Lobo | Ração com DestType 1 | devolvida, sem efeito | controle |
| MT-19 | Ração com HP 0 | Lobo HP 0 | Ração | devolvida sem consumo | borda |
| MT-22 | Mestre cura | Lobo morto, vit 20, gold 300000, em Erion | M._de_Montaria (2456,2010): confirm 0, 1 | preço 100000 na fala; −100000, vit −0..2, HP 20, ração 5, `_NN_Cured` | feliz |
| MT-23 | Montaria viva | Lobo vivo | confirm 1 | `_NN_Cure_animals`, gold igual | controle |
| MT-24 | Sem gold | Lobo morto, gold 1000 | confirm 1 | `_NN_Not_Enough_Money` | controle |
| MT-25 | Vitalidade acaba | Cria de Porco morta, vit 1 | cura até vit ≤ 0 (re-semeia HP 0 entre as curas) | `_NN_Cure_failed`, slot 14 apagado, 30000 cobrados | borda |
| MT-27 | Perzen_Normal | Esfera N 4128, em Erion | Perzen_Normal (2467,2010) | mesmo slot vira 3987 com 30 dias | feliz |
| MT-28 | Sem a Esfera | inventário sem esfera | Perzen_Mistico (2133,2080, Armia) | `_SN_BRINGITEM` com o nome da esfera; nada muda | controle |
| MT-29 | Perzen_Arcano | Esfera A 4130, em Azran (o kit inicial já tem uma no `Carry[2]`) | Perzen_Arcano (2480,1705) | a primeira esfera do inventário vira 3987 de 30 dias (não o Gullfaxi 3989: dado do legado, [#468](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468)) | borda |
| MT-30 | Perzen grade 10 | Esfera N, em Noatum | Perzen (1054,1721) | nada (grade 10 não é PERZEN) | controle |
| MT-31 | Bônus do Lobo | Lobo nv 10 no `Carry[20]` | equipar (TradingItem → slot 14) | Δ dano 225, resist. +32, corrida 6 | feliz |
| MT-32 | Porco adulto | Porco 2360 | equipar | corrida 6, sem bônus de combate | borda |
| MT-33 | Absorção | Lobo HP 20000 | apanhar de mob no Campo de Treino | D' = 3D/4 e montaria −(D−3D/4) | feliz |
| MT-34 | Adulta HP 0 | Lobo HP 0 | equipar e apanhar | sem absorção, bônus nem velocidade | controle |
| MT-35 | Cria sai do 14 | Cria de Porco no slot 14 | TradingItem → `Carry[20]` | RemoveMob do pet | borda |
| MT-36 | Catalisador/Restaurador errado | Cria 2333 / adulta 2363 | Catalisador 3345 / Restaurador 3352 | `_NN_Mount_Not_Match`, devolvidos | controle |

Divergências da issue em relação ao legado:
- MT-01/MT-05: o choco e a subida de nível chamam `MountProcess(conn, 0)`, que no legado não faz nada (`IsEqual` fica 1 com `Mount == NULL`). A cria só aparece no login ou ao mover o item no slot 14. O caso não exige o pet.
- MT-05: o choco começa o contador em 1. "26º abate" conta de 0; o caso semeia o contador em 24 e espera a subida no 2º abate.
- MT-07: no legado, a cria nv 99 **ainda ganha** com mob de nível > 99; a guarda `< 100` só trava no 100. Os mobs acima de 99 ficam fora do alcance de um personagem novo, então o caso confere só a guarda "nível do mob".
- MT-08: no legado o pet da cria **não** some na evolução (o `MountProcess(conn, 0)` é no-op). O PR #472 o remove de propósito. Não é critério.
- MT-15: o teto é 30000 e depois o MaxHp do molde (`ProcessAdultMount`), que no Lobo é 7000; por isso o caso parte de HP 1000.
- MT-13: o Go lê as linhas "Âmago" do SancRate.txt (5% no índice 10) por decisão da w2pp-OpenWYD#103; o legado as grava na linha do PO (CReadFiles.cpp:157) e fica com os 80% de Basedef.cpp:68.
- MT-33: no ataque de mob, a montaria perde o absorvido inteiro. Metade é só no ataque de jogador.

## Viabilidade do bot

- Pré-condição pelo banco: montaria no `Equip[14]` com os efeitos (`mountEff`), itens no `Carry[20/21]`. A cidade do login vem de `last_city` (Erion 2, Azran 1). Noatum fica a um teleporte (700 gold) de Armia.
- A cria é reconhecida pelo `CreateMob` com face 315–344 (`Equip[0]` no body@22). Na caça, o bot dá um golpe para provocar o mob e deixa a cria terminar. Quem deu o último golpe sai dos ecos de ataque.
- O score vem do `UpdateScore`: dano, `AttackRun & 15` e resistências. A magia vem do `UpdateEtc@26`, só registrada. A evasão não vai ao cliente.
- Sem os PRs #471/#472 no ar, o `precheck` faz uma sonda com uma conta descartável em Erion. Usa uma ração no Lobo e clica no Mestre com a montaria viva. Os casos dependentes viram ⏸️.
- Constantes: `src/world/quests/18-vida-montaria.ts`. Suíte: `src/scenarios/quests/q18-vida-montaria.ts`. Comando: `npm run quest -- 18`.

## Divergências suspeitas no Go

- Sem as rotas de ração, Âmago, Catalisador/Restaurador, absorção e Mestre (issues #453, #454, #456, #457; PRs #471/#472).
- A velocidade 6 vale para qualquer item no `Equip[14]`, inclusive cria, ovo e adulta morta (`item.go:2496`). No legado, só a adulta viva ou as montarias de prazo têm essa velocidade. O PR #472 corta só a adulta com HP 0.
- O Perzen sem o item não responde (`misc.go:1268`). O legado fala `_SN_BRINGITEM`. Issue [#496](https://github.com/Jean1dev/w2pp-OpenWYD/issues/496) (finding 036).
- O `INCUDELAY` cai a cada passo do regen, não por hora (`mobai.go:484`): o ovo com atraso 3 choca logo no login. Evidência em [#466](https://github.com/Jean1dev/w2pp-OpenWYD/issues/466#issuecomment-7452474523), correção no PR #470 (finding 035).
- A cria invocada segue o dono, mas não ataca. O crescimento por abate nunca acontece. Issue [#498](https://github.com/Jean1dev/w2pp-OpenWYD/issues/498) (finding 037).
- Na caça (MT-05/06/07), o dono é nível 31 sem arma, com Con 200 e HP 3000. O bot só golpeia mobs com HP ≥ 4× o dano dele, para que a cria dê o último golpe.
