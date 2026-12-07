# 19 — Serviços de NPC: Mestre de Habilidade, Carbuncle, Curandeiro, Governo e Líder Aprendiz

Cinco NPCs de serviço que não fazem parte de uma cadeia de quest. Os casos vêm da issue [#22](https://github.com/Jean1dev/wyd-automation-tests/issues/22). O oráculo é o legado (`Source/Code/TMSrv/_MSG_Quest.cpp`), e o caminho é escolhido pelo `MOB.Merchant`, o byte 17 do template (`:32-153`).

## Resumo

| Regra | Legado | Go (main `f0f79bf7`) |
|---|---|---|
| Mestre de Habilidade (`MESTREHAB`, byte 31), `Mestre_Haby` (2148,2068) | `:1746-1893`: com confirm 0, fala `_DN_Want_Stat_Init` com `StatSapphire`. Recusa com qualquer item em `Equip[1..7]` (`_NN_Cant_with_armor`). Cobra 30 safiras (697 vale 1, 4131 vale 10) ou um Retorno da Habilidade 3336. Cada atributo perde `min(acima da base, 100)`. Depois recalcula o ScoreBonus, aplica o affect 44 e manda `_NN_Stat_Initialized` | ✅ `handler/mestrehab.go:42-109`, com `statSapphire` 30 fixo (`:17`, flags-legado [#469](https://github.com/Jean1dev/w2pp-OpenWYD/pull/469)) |
| Carbuncle (`CARBUNCLE_WIND`, byte 120) | `:2365-2396`: aceita Mortal ou Arch com `CurrentScore.Level < 100`; os outros ouvem `_NN_Level_Limit2`. Aplica `SetAffect(41/43/44/45, 400, 100)` e diz `_SN_CARBUNCLEMSG`. Os templates `Ajudante`, `Ajudante_` e `Ajudante__` têm o byte 120 e `SkillBar` ≠ 255. Por isso, no NPCGener, o "Carbuncle" são eles: `[3812]` (2130,2035), `[3813]` e `[3814]`. O template `Carbuncle_Wind` não é gerado | ❌ o byte 120 cai no `newbieHelperBuff` (`handler/newbiequest.go:53-81`). Ele só atende Mortal com nível abaixo de 35 (FREEEXP), responde "Apenas mortais iniciantes podem receber esta ajuda." e aplica outros tempos (delay 200, nível 200, e velocidade 2/20/600) |
| Duração do buff | Time = `(AffectTime/4 + 1) × 400 / 100` (`Server.cpp:9230`), o que dá 64 para a skill 41 (tipo 2) e 604 para as skills 43/44/45 (tipos 11/9/15). O Time cai 1 a cada 8 s (`ProcessSecMinTimer.cpp:1651-1655`). Ao contrário do que diz o comentário "400 da 128 segundos", o tipo 2 dura ~512 s e os outros ~80 min | ver CB-04 |
| Curandeiro (`CURANDEIRO`, byte 200), (2126,2114) | `:2717-2748`: fora de Armia (`BASE_GetVillage` ≠ 0) responde `_NN_OnlyVillage`. Com a checagem bugada `(X<2116 && X<2136) \|\| (Y<2123 && X<2100)`, responde "Aproxime-se". Nos outros casos enche HP e MP de graça e diz "HP e MP cheios com Sucesso!" | ❌ sem rota (`misc.go:305`, issue [#461](https://github.com/Jean1dev/w2pp-OpenWYD/issues/461)). A correção é o PR [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) |
| Governo (`GODGOVERNMENT`, byte 68), `GodGovernment` (1054,1717), Noatum | `:2566-2597`: com `CurKill ≥ 100`, faz PK +20 (teto 150) e CurKill −100, uma conversão por clique. Abaixo disso, `_NN_MOREKILLPOINT` (`Deus_Governante` tem o byte 99 e não é gerado) | ❌ sem rota (issue [#460](https://github.com/Jean1dev/w2pp-OpenWYD/issues/460)). A correção é o PR [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) |
| Líder Aprendiz (`LIDER_APRENDIZ`, 100 grade 5), (1705,1724) | `:2625-2662`: exige Arch (`_SN_NEEDCLASS`), `BaseScore.Level` 99–149 (`_NN_Level_Limit2`) e `Equip[15]` vazio (`_NN_Youve_Done_It_Already`). Põe o 4006 no `Equip[15]` | ✅ `handler/liderapprentice.go:45-71` (#397) |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| CB-01 | Mortal nível 99 | Mortal armazenado 99 | `MSG_Quest` no Ajudante (2130,2035) | affects tipos 2/11/9/15, nível 100; "Sente-se mais forte agora %s?" | feliz |
| CB-02 | Mortal nível 100 | Mortal armazenado 100 | clicar | `_NN_Level_Limit2`, sem buff | borda |
| CB-03 | Celestial de nível baixo | `class_master` 3, armazenado 10 | clicar | `_NN_Level_Limit2`, sem buff | controle |
| CB-04 | Duração até expirar | Mortal armazenado 30 (abaixo do FREEEXP, para o Go também aplicar) | clicar e acompanhar o `SendAffect` | Time 64/604/604/604; o tipo 2 some em ~512 s (8 s por unidade) | borda |
| CU-01 | Cura em Armia | HP 60, MP 10, gold 1000 | clicar em (2120,2125) | HP/MP cheios, gold igual | feliz |
| CU-02 | Fora de Armia | idem | guarda o id e clica do campo de treino (2100,2046), Y < 2052 | `_NN_OnlyVillage` | controle |
| CU-03 | X = 2115 | idem | clicar de (2115,2125) | "Aproxime-se" | borda |
| GV-01 | Teto 150 | CurKill 100, PK 140 | teleporte para Noatum e clicar | PK 150, CurKill 0 | borda |
| GV-02 | Faltam kills | CurKill 99 | clicar | `_NN_MOREKILLPOINT`, nada muda | controle |
| GV-03 | Uma conversão por clique | CurKill 250, PK 75 | clicar uma vez | PK 95, CurKill 150 | feliz |
| LA-01 | Arch 120 sem capa | Arch armazenado 120 | `MSG_Quest` no Lider_Aprendiz | 4006 no `Equip[15]` (banco também) | feliz |
| LA-02 | Mortal | Mortal 120 | clicar | "Somente personagem Arch." | controle |
| LA-03 | Arch 150 | Arch armazenado 150 | clicar | `_NN_Level_Limit2` | borda |
| LA-04 | Arch com capa | Arch 120, 4006 no `Equip[15]` | clicar | `_NN_Youve_Done_It_Already` | controle |
| MH-01 | Reset com 30 safiras | TK armazenado 99, FOR base+150, `Equip[1..7]` vazio, 30 × 697 | confirm 1 | FOR −100, ScoreBonus +100, safiras 0, affect 44, `_NN_Stat_Initialized` | feliz |
| MH-02 | Só cotação | idem | confirm 0 | `_DN_Want_Stat_Init` com 30; nada muda | controle |
| MH-03 | Arma equipada | idem e 3766 no `Equip[6]` | confirm 1 | `_NN_Cant_with_armor`; nada muda | controle |
| MH-04 | 29 safiras | 2 × 4131 e 9 × 697 | confirm 1 | `_DN_Need_D_Sapphire2` (30); nada muda | controle |
| MH-05 | Pacotes | 3 × 4131 | confirm 1 | reset; os 3 pacotes somem | borda |
| MH-06 | Retorno da Habilidade | 3336 e nenhuma safira | confirm 1 | reset; o 3336 some | feliz |
| MH-07 | Atributos na base | base do TK e 30 safiras | confirm 1 | nada reduz; as safiras somem | borda |
| MH-08 | Duas visitas | FOR base+250, 6 × 4131 | confirm 1 duas vezes | −100 em cada visita; sobra +50 | borda |

## Viabilidade do bot

- Toda a pré-condição vem do banco: nível, `class_master`, atributos e `score_bonus` coerente, safiras, armas, `cur_kill` (coluna nova em `CHAR_COLUMNS`) e `pk_point`. O efeito é conferido de duas formas. Na hora: fala, `SendAffect`, HP/MP e `Equip[15]`. Depois do relog: no banco.
- O NPC é achado perto da posição do NPCGener, pelo nome ou pelo não-jogador mais perto. No CU-02, o bot guarda o id do Curandeiro e clica de fora de Armia, como o cliente pode fazer.
- Governo e Curandeiro: o `precheck` consulta o estado do PR [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471). Enquanto ele não estiver mergeado, os casos ficam ⏸️. Se o NPC não responder nada (o PR mergeado, mas sem deploy), a nota aponta isso. Depois do deploy, pule a consulta com `WYD_ASSUME_471=1`.
- Constantes: `src/world/quests/19-servicos-npc.ts`. Suíte: `src/scenarios/quests/q19-servicos-npc.ts`. Comando: `npm run quest -- 19`.

## Divergências suspeitas no Go

- Carbuncle: o byte 120 vai para um buff de novato do Go (`newbiequest.go:53-81`), não para o `CARBUNCLE_WIND`. A faixa (Mortal/Arch abaixo de 100), as falas e os tempos ficam diferentes do legado. Issue [w2pp-OpenWYD#497](https://github.com/Jean1dev/w2pp-OpenWYD/issues/497), finding [040](../findings/040-carbuncle-buff-de-novato.md).
- Governo e Curandeiro: sem rota até o #471 (issues #460 e #461).
