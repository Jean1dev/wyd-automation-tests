# 13 — Destravas do Celestial: Lv40, Lv90, Arcana, Reset e os adds do Sub-Celestial

Depois de virar Celestial, o personagem passa por travas de nível e por bônus permanentes:

- **Lv40:** o Alquimista Odin combina 2 Pergaminhos Selados, o Selo Mágico e quatro runas.
- **Lv90:** com a Pedra da Fúria (3020) e 500 de Fama, o personagem usa a pedra no nível exibido 90.
- **Arcana:** o Celestial exibido ≥ 200 usa a Pedra da Fúria com as quatro Pedras Secretas e ganha a Cythera Arcana.
- **Reset:** depois da Arcana, a mesma pedra tira 20M de exp, até 3 vezes.
- **Adds do Sub-Celestial:** automáticos nos níveis 120, 150, 180 e 199 do Sub-Celestial. Eles aumentam a AC e o HP do diadema.

## Resumo

| Destrava | Gatilho | Requisitos (legado) | Recompensa | Legado | Go |
|---|---|---|---|---|---|
| Lv40 | `MSG_CombineItemOdin`, receita 4: 4127, 4127, 5135 Selo_Mágico, 5113 Fehu, 5129 Mannaz, 5112 Thurisaz, 5110 Ansuz | Celestial; armazenado 39; `Lv40 == 0` | `Celestial.Lv40 = 1`, com chance `g_pOdinRate[4]` | `_MSG_CombineItemOdin.cpp:80, :530-555` | ✅ `combine_odin.go:223` |
| Lv90 | uso da 3020 | Celestial; armazenado ≥ 89; `Lv90 == 0`; `Fame ≥ 500` | Fama −500 sempre; ~87 % de chance: `Lv90 = 1` e um 3502 Cythera_Mística | `_MSG_UseItem.cpp:3470-3690` | ❌ (a 3020 não é volátil no Go) |
| Arcana | uso da 3020 | Celestial/CS/Sub; armazenado ≥ 199; `Fame ≥ 500`; `QuestInfo.Circle == 0`; 5334–5337 no inventário | as 4 pedras e 500 de Fama somem; ~87 %: Equip[1] = 3507 Cythera_Arcana (se vazio) e `Circle = 1` | mesmo trecho | ❌ (só pelo `/arcana`) |
| Reset | uso da 3020 | `Circle == 1`; `Celestial.Reset < 3`; `Fame ≥ 500` | Fama −500; Exp −20M; nível recalculado; `Reset++` | mesmo trecho | ❌ |
| Adds do Sub | automático ao subir | Sub-Celestial com BaseScore 120/150/180/199 e o Equip[1] | AC +30/35/45/50 e HP +40/50/60/70 no diadema; flags `Add120..Add200` | `Server.cpp:9794-9850` | não verificado |

As runas vêm da **Pista de Runas** (Uxmal), uma quest secundária que fica fora do mapa e entra aqui só como fonte de itens.

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| CL-01 | Lv40 fora do nível | Celestial exibido 39 | combinação no Odin | recusa; nada some | controle |
| CL-02 | Lv40 | Celestial exibido 40, receita | combinação | itens somem; sucesso: `Lv40` = 1 e o personagem volta a ganhar exp | feliz |
| CL-03 | Lv40 de novo | `Lv40` 1 | combinação | recusa | controle |
| CL-04 | Lv90 sem Fama | Celestial 90, `Fame` < 500 | `MSG_UseItem` na 3020 | recusa; a pedra fica | controle |
| CL-05 | Lv90 | Celestial 90, `Fame` ≥ 500 | `MSG_UseItem` na 3020 | Fama −500; sucesso: `Lv90` = 1 e um 3502 no inventário; falha: `_NN_FAILURE`; a pedra some nos dois casos | feliz |
| CL-06 | Arcana | Celestial 200, `Fame` ≥ 500, 5334–5337, Equip[1] vazio | `MSG_UseItem` na 3020 | pedras e Fama somem; sucesso: 3507 no Equip[1] e `Circle` = 1 | feliz |
| CL-07 | Arcana herdando o `Circle` | Celestial cujo personagem usou o Círculo Divino comum como Arch (`Circle` = 1, arquivo 08) | `MSG_UseItem` na 3020 | cai no ramo Reset, não na Arcana: o `QuestInfo.Circle` é o mesmo campo | borda |
| CL-08 | Reset | `Circle` 1, `Reset` < 3 | `MSG_UseItem` na 3020 | Exp −20M; nível recalculado; `Reset` +1 | feliz |
| CL-09 | Comandos que pulam quest | Celestial exibido 40 sem a receita | `/destravar40` | o legado grava sem checar. O Go grava para o Celestial (`chat.go:452`). Registrar e **não** usar nos cenários | borda |
| CL-10 | Adds do Sub | Sub-Celestial em BaseScore 119 com diadema | subir para 120 | AC +30, HP +40; `Add120` = 1 | feliz |
| CL-11 | BM Celestial aprende skill com nível exigido | BM Celestial recém-evoluído: nível 0, Learn só com o bit 30 da Alma, Special[1] 81 | `MSG_ApplyBonus` 2 da 5053 Proteção Elemental (ItemList nível 81, Special[1] 81) no Mestre_Archi | aprende: o nível exigido não vale fora de Mortal/Arch (`_MSG_ApplyBonus.cpp:192`) e o custo é comparado com 1500 (`:144-147`); o bit persiste no relog e o buff sai | feliz |
| CL-12 | Foema Celestial aprende skill com nível exigido | Foema Celestial nível 0, Special[3] 76 | 5045 Toque de Athena (nível 76, Special[3] 76) no Foema_Ancian | igual ao CL-11 | feliz |
| CL-13 | BM Mortal abaixo do nível da skill | BM Mortal armazenado 80, pontos e Special[1] 81 | 5053 no Mestre_Archi | recusa (requisito); Learn igual | controle |
| CL-14 | BM Celestial sem a maestria | BM Celestial nível 0, Special[1] 80 | 5053 no Mestre_Archi | recusa (requisito): a maestria continua valendo no Celestial | borda |

## Viabilidade do bot

- É a mais cara do mapa. Exige um Celestial, que vem do arquivo 12, além de Fama (500 por uso) e runas da Pista de Runas.
- A Pedra da Fúria (3020) e as Pedras Secretas estão na Evolucao. A Fama e as runas não têm fonte simples.
- **Recomendação:** começar pelos controles (CL-01, CL-03, CL-04) e pelo CL-09, que só precisam de um Celestial, e deixar os casos felizes `blocked` até haver Fama e runas.

## Divergências suspeitas no Go

- Lv90, Arcana e Reset pela Pedra da Fúria não existem. Hoje só saem pelos comandos `/destravar90` e `/arcana`.
- Os adds do Sub-Celestial ainda não foram verificados no Go.

## Reaproveitamento

- O Celestial do cenário do arquivo 12.
- O protocolo do `MSG_CombineItemOdin` ainda não está no `src/protocol`. Copiar o layout do `combine_odin.go`.

## Situação (2026-10-18)

`npm run quest -- 13` no Railway: 6 ✅ 4 ❌. O Celestial (class_master 3, ou 5 no CL-10) nasce no banco com a exp da curva do Celestial do Go (placeholder de `level/nextlevel.go`: `c[L] = 1M·L + 50k·L·(L+1)`), as flags `celestial_lv40/lv90/circle`, a Fama e os itens em slots altos. A receita do Odin vai por `MSG_CombineItemOdin` (0x02D2), sem andar até o NPC (nem o legado nem o Go conferem a distância). "Voltar a ganhar exp" e o level up do Sub são medidos matando um dragão ao norte de Azran.

- **Lv40:** funciona como o legado. A 1ª combinação deu certo (40 %), a receita some, `celestial_lv40` = 1 e o 1º kill sobe o Celestial para o 40. Os controles CL-01/CL-03 recusam com CombineComplete 0.
- **Pedra da Fúria (#408):** a 3020 não tem uso no Go (sem volátil, cai no caminho de equipar e sai calada). Lv90, Arcana e Reset não acontecem; só saem por `/destravar90` e `/arcana`. O contador `Celestial.Reset` não existe.
- **Adds do Sub (#409):** o Sub-Celestial sobe para o 120, mas o diadema não ganha EF_AC/EF_HP (`SetCircletSubGod` adiado no Go).
- **Comandos:** `/destravar40` grava o Lv40 sem a receita, como o legado. Os cenários não usam os comandos.
- Informativo (do código, não medido): a Poeira de Fada do Go põe a exp da curva **mortal** também no Celestial (`handler/item.go:877`, `level.NextLevelExp`); o legado usa `g_pNextLevel_2` para os tiers celestiais (`_MSG_UseItem.cpp:1017`). Por isso o bot sobe o Celestial pelo kill, não pela Poeira.

| ID | Resultado | Issue |
|---|---|---|
| CL-01 | ✅ | |
| CL-02 | ✅ | |
| CL-03 | ✅ | |
| CL-04 | ✅ (vácuo: a 3020 não faz nada) | |
| CL-05 | ❌ | [#408](https://github.com/Jean1dev/w2pp-OpenWYD/issues/408) |
| CL-06 | ❌ | [#408](https://github.com/Jean1dev/w2pp-OpenWYD/issues/408) |
| CL-07 | ❌ | [#408](https://github.com/Jean1dev/w2pp-OpenWYD/issues/408) |
| CL-08 | ❌ | [#408](https://github.com/Jean1dev/w2pp-OpenWYD/issues/408) |
| CL-09 | ✅ (registro: o comando pula a quest) | |
| CL-10 | ❌ | [#409](https://github.com/Jean1dev/w2pp-OpenWYD/issues/409) |

## Situação (2026-10-22)

`npm run quest -- 13` no Railway depois do w2pp-OpenWYD#411 (2866b8c): 10 ✅, sem regressão. Os casos agora semeiam e conferem as colunas novas `celestial_reset` e `celestial_add120`.

- **Pedra da Fúria (~~#408~~ corrigida):** a 3020 faz o Lv90 (3502, Fama −500), a Arcana (3507 no Equip[1], `Circle` 1, as quatro Pedras Secretas somem) e o Reset (exp −20M, `celestial_reset` +1). Com `Circle` 1 herdado ela cai no Reset, como o legado. Sem Fama a recusa é a do legado: só o SendItem do slot, calado (o CL-04 deixou de ser vácuo). A chance é 114/115.
- **Adds do Sub (~~#409~~ corrigida):** o Sub-Celestial que sobe para o 120 por kill ganha EF_AC 30 / EF_HP 40 no diadema (cliente e banco) e `celestial_add120` 1.
- O Lv40 do Odin e o `/destravar40` seguem como antes.

| ID | Resultado | Issue |
|---|---|---|
| CL-01 | ✅ | |
| CL-02 | ✅ | |
| CL-03 | ✅ | |
| CL-04 | ✅ (recusa calada do legado) | ~~#408~~ corrigida no #411 |
| CL-05 | ✅ | ~~#408~~ corrigida no #411 |
| CL-06 | ✅ | ~~#408~~ corrigida no #411 |
| CL-07 | ✅ | ~~#408~~ corrigida no #411 |
| CL-08 | ✅ | ~~#408~~ corrigida no #411 |
| CL-09 | ✅ (registro: o comando pula a quest) | |
| CL-10 | ✅ | ~~#409~~ corrigida no #411 |

## Situação (2026-12-04)

Depois do w2pp-OpenWYD#442 (main b37eef5a), o servidor usa a curva real do Celestial, a `g_pNextLevel_2` (`level/nextlevel.go` nextLevel2: `c[L] = 20M·L` até o 198, `c[199] = 4.000M`). O kill do Celestial também segue o GetExpApply: ele conta como nível 399, então mob abaixo de ~203 dá 0 de exp. O teste mudou em três pontos:

- **Curva:** `CEL_CURVE` (as 401 posições, copiadas do Go), `celExp(L) = CEL_CURVE[L]` e `celLevel(exp)` em `src/world/quests/13-celestial-destravas.ts`, com teste em `tests/world/celestialCurve.test.ts`. O placeholder antigo semeava 2.219M no 199 e, com a curva real, o Reset recalculava para o 109.
- **Caça:** os dragões de Azran (nível ~94) não dão mais exp ao Celestial. `huntUntilLevel` agora recebe um `HuntSpot`. O padrão é `CHAOS_ORC`: os ChaosOrc__ do bloco [80] do NPCGener, a leste de Armia, em (2220,2144), a pé, sem Grifo. São nível 290, HP 14520, dano 363 e AC 121, e dão ~80–95 de exp por kill.
- **Exp semeada:** CL-02 em `c[40] − 1` (com o Lv40 vindo do Odin) e CL-10 em `c[120] − 1`. Basta um kill para subir. O CL-08 confere o nível contra `celLevel(exp − 20M)`.

`npm run quest -- 13 --case CL-02 --case CL-08 --case CL-10`, 14:46–14:49 UTC, report `reports/2026-12-04T14-46-32-908Z-quest-13`: os três ✅.

- CL-02: o Odin acertou na 1ª tentativa. O 1º ChaosOrc subiu o personagem para o 40 (exp 799.999.999 → 800.000.094), confirmado no banco.
- CL-08: exp 4.030M → 4.010M, fica no 199, `celestial_reset` 1, Fama −500.
- CL-10: o Sub sobe de 119 para 120 com 1 kill (+81). O diadema ganha EF_AC 30 / EF_HP 40 e `celestial_add120` fica 1.

## Situação (2026-12-04, skills depois da evolução)

Casos novos CL-11…CL-14 para o report de jogador [#16](https://github.com/Jean1dev/wyd-automation-tests/issues/16) (finding 034, w2pp-OpenWYD#439, correção #441). O personagem nasce no banco como Celestial nível 0, com o Learn que a conversão deixa (só o bit 30 da Alma), `skill_bonus` 0 (o servidor deriva os 1500 no login) e a maestria exata da skill na `special`. O bot anda até o mestre da classe, pede a skill por `MSG_ApplyBonus` BonusType 2, reloga, confere o `learned_skill` no banco e conjura o buff em si mesmo.

`npm run quest -- 13 --case CL-11 --case CL-12 --case CL-13 --case CL-14`, 16:12–16:14 UTC, report `reports/2026-12-04T16-12-51-112Z-quest-13`: os quatro ✅.

- CL-11: o BM Celestial aprende a 5053 Proteção Elemental (nível 81, Special[1] 81) no nível 0. O Learn vai de 0x40000000 para 0x40000020 sem aviso e o SkillBonus de 1500 para 1422. Depois do relog o banco tem 0x40000020, e o buff sai com o MP certo (−147) e o affect 25.
- CL-12: a Foema Celestial aprende a 5045 Toque de Athena (nível 76, Special[3] 76): 0x40000000 → 0x40200000, MP −135 e affect 15 depois do relog.
- CL-13: o BM Mortal armazenado 80 recebe reqNotMet na 5053, mesmo com pontos e maestria. O nível exigido continua valendo para o Mortal.
- CL-14: o BM Celestial com Special[1] 80 recebe reqNotMet. A maestria continua valendo no Celestial.

| ID | Resultado | Issue |
|---|---|---|
| CL-11 | ✅ | ~~w2pp-OpenWYD#439~~ corrigida no #441 |
| CL-12 | ✅ | ~~w2pp-OpenWYD#439~~ corrigida no #441 |
| CL-13 | ✅ | |
| CL-14 | ✅ | |
