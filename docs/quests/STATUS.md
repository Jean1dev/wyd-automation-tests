# Status das quests

Situação de cada caso de uso de `docs/quests/`, validado no Railway com `npm run quest -- NN --case ID`. Cada caso roda numa conta nova e recebe a pré-condição pelo banco (`src/db/seed.ts`).

Legenda: ✅ passa · ❌ reprova (com issue) · ⏸️ bloqueado (motivo na nota) · ⏳ pendente.

## Resumo

| # | Quest | Casos | ✅ | ❌ | ⏸️ | ⏳ |
|---|---|---|---|---|---|---|
| [01](#01) | Novato: os quatro treinadores do Campo de Treino | 12 | 12 | 0 | 0 | 0 |
| [02](#02) | Quest 256: as cinco arenas e os troféus | 14 | 14 | 0 | 0 | 0 |
| [03](#03) | Capa Verde (Formatura Aprendiz) | 13 | 13 | 0 | 0 | 0 |
| [04](#04) | Molar do Gárgula | 10 | 10 | 0 | 0 | 0 |
| [05](#05) | Capa do Reino (azul / vermelha) e a borda | 15 | 15 | 0 | 0 | 0 |
| [06](#06) | Terra Mística (Defendendo a Terra Mística) | 11 | 11 | 0 | 0 | 0 |
| [07](#07) | Pílula do Poder Mágico (Conquista do Castelo Orc) | 5 | 3 | 0 | 2 | 0 |
| [08](#08) | Círculo Divino (Jeffi e Shama) | 7 | 7 | 0 | 0 | 0 |
| [09](#09) | Cadeia do Arch: almas, Pedra da Imortalidade, Pedras Arch, Sephirot e Rei | 12 | 12 | 0 | 0 | 0 |
| [10](#10) | Destravas do Arch: Lindy 355/370 e Cristais | 14 | 14 | 0 | 0 | 0 |
| [11](#11) | Alma do Mortal (Kibita) | 7 | 7 | 0 | 0 | 0 |
| [12](#12) | Pedra Ideal e Arch → Celestial | 9 | 9 | 0 | 0 | 0 |
| [13](#13) | Destravas do Celestial: Lv40, Lv90, Arcana, Reset e os adds do Sub-Celestial | 14 | 14 | 0 | 0 | 0 |
| [14](#14) | Sub-Celestial e troca de subclasse (Urnammu) | 15 | 15 | 0 | 0 | 0 |
| [15](#15) | PvP em Armia e duelo 1x1 | 20 | 20 | 0 | 0 | 0 |
| [16](#16) | Combinações do Ehre | 13 | 13 | 0 | 0 | 0 |
| [17](#17) | Expiração de trajes | 5 | 5 | 0 | 0 | 0 |
| [18](#18) | Vida da montaria (choco, cria, Âmago, ração, Mestre, Perzen, bônus, absorção) | 32 | 31 | 1 | 0 | 0 |
| [19](#19) | Serviços de NPC: Mestre de Habilidade, Carbuncle, Curandeiro, Governo e Líder Aprendiz | 22 | 22 | 0 | 0 | 0 |
| [21](#21) | Refinação Ori/Lac e bloqueios | 19 | 19 | 0 | 0 | 0 |
| [22](#22) | Loja, venda e guarda-volumes | 24 | 20 | 0 | 4 | 0 |
| [23](#23) | Morte, Hold e PK | 20 | 18 | 0 | 2 | 0 |
| [24](#24) | Grupo e EXP compartilhada | 8 | 8 | 0 | 0 | 0 |
| [25](#25) | Pergaminho da Água M | 9 | 8 | 0 | 1 | 0 |
| [28](#28) | Teleportes e itens de uso | 25 | 24 | 0 | 1 | 0 |
| [30](#30) | Autovenda e itens no chão | 16 | 13 | 0 | 3 | 0 |
| [31](#31) | Pesadelos | 13 | 13 | 0 | 0 | 0 |
| [36](#36) | GM e estado global | 52 | 18 | 1 | 33 | 0 |
| | **Total** | **436** | **388** | **2** | **46** | **0** |

As quests 20, 26, 27, 29 e 32 guardam o resultado caso a caso no próprio documento, e não entram na tabela acima. Esta é a situação mais recente de cada uma:

| # | Quest | Casos | ✅ | ❌ | ⏸️ | Rodada mais recente | Bloqueados |
|---|---|---|---|---|---|---|---|
| [20](20-dragoes-trocas.md) | Dragões e trocas | 19 | 18 | 0 | 1 | 2026-12-15 (DD-04a..c, GR-01/02) | DD-05 descartado (sem `+trsource/+trrate` no Go) |
| [26](26-kefra-hall.md) | Kefra e Hall | 9 | 7 | 0 | 2 | 2026-12-11 (Kefra vivo) | XP-01/02: pedem alternar o Kefra com `npm run gm:kefra` |
| [27](27-guerra-guilda.md) | Guerra, aliança e gestão de guilda | 24 | 23 | 0 | 1 | 2026-12-18 (GU-07b/c) | GU-06 descartado (não observável); GU-01 é informativo (quirk 20a do #551) |
| [29](29-composicoes.md) | Composições | 43 | 43 | 0 | 0 | 2026-12-18 (AGT-01, AY-02/05, OD-01/02/10/12) | — |
| [32](32-pista-runas.md) | Pista de Runas | 13 | 11 | 0 | 2 | 2026-12-13 | PR-11 (o bot morre no Lich), PR-13 (três grupos) |
| | **Soma** | **108** | **102** | **0** | **6** | | |

<a id="01"></a>
## 01 — Novato: os quatro treinadores do Campo de Treino

[Casos de uso](01-novato-treinadores.md) · `npm run quest -- 01`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| NOV-01 | Passo 1 sem a chave | controle | ✅ |  | 2026-10-26: (17:29 UTC) regressão: Treinador1 sem a chave fala Cheerup1 ("Se não possuir a chave Gremlin Isca…"); nada muda no inventário |
| NOV-02 | Passo 1 | feliz | ✅ | [~~#395~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/395) corrigida no #411 | 2026-10-26: (17:29 UTC) regressão: com a 451, Kit 682 ×20 no inventário, 451 mantida; Kit e newbie_quest 1 no banco depois do relog |
| NOV-03 | Passo 1 de novo | controle | ✅ | [~~#395~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/395) corrigida no #411 | 2026-10-26: (17:30 UTC) regressão: newbie_quest 1 semeado, com a 451: fala Already1 ("Deus te abençoe."), nada muda; flag continua 1 no banco |
| NOV-04 | Pular passo | controle | ✅ | [~~#395~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/395) corrigida no #411 | 2026-10-26: (17:31 UTC) regressão: newbie_quest 1 semeado, Treinador3 com a 453: fala Already3, equipamento igual; flag continua 1 |
| NOV-05 | Passo 2 | feliz | ✅ | [~~#395~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/395) corrigida no #411 | 2026-10-26: (17:32 UTC) regressão: newbie_quest 1 semeado: Lança_Curva com adicionais refeitos ([[60,12],[59,0]]), salvos; newbie_quest 2 no banco |
| NOV-06 | Passo 2 com arma de ReqLvl > 39 | borda | ✅ | [~~#395~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/395) corrigida no #411 | 2026-10-26: (17:33 UTC) regressão: newbie_quest 1 semeado, Lança_do_Vento (ReqLvl 43): arma igual no cliente e no banco, newbie_quest 2 |
| NOV-07 | Passo 3 | feliz | ✅ | [~~#395~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/395) corrigida no #411 | 2026-10-26: (17:34 UTC) regressão: newbie_quest 2 semeado: Equip[1..6] com adicional novo e +3, salvos; broquel (nPos 128) igual; newbie_quest 3 |
| NOV-08 | Passo 3 com slot vazio | borda | ✅ | [~~#395~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/395) corrigida no #411 | 2026-10-26: (17:35 UTC) regressão: newbie_quest 2 semeado, Equip[2] vazio: peças com +3, Equip[2] continua vazio (efeitos zerados); newbie_quest 3 |
| NOV-09 | Passo 4 | feliz | ✅ | [~~#533~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/533) fechada (o NPC aparece desde o deploy 484ca66) | 2026-10-26: (17:36 UTC) regressão: newbie_quest 3 semeado: 524 consumida, recompensa 481 salva; newbie_quest 4 no banco (2026-12-10: reprova: NPC não enviado ao cliente, bot esperou 5 s a 2 tiles do spawn do NPCGener.new.txt; w2pp-OpenWYD#533) (2026-12-12/13 (deploy 484ca66): passa: o Kibita aparece e a recompensa 682 está entre as válidas; reports/2026-12-12T23-10-15-295Z-quest-01) |
| NOV-10 | Acima do nível | controle | ✅ |  | 2026-10-26: (17:36 UTC) regressão: exibido 36 com a 451: fala Already1, nada muda |
| NOV-11 | Flag persiste | borda | ✅ | [~~#395~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/395) corrigida no #411 | 2026-10-26: (17:38 UTC) regressão: passo 2 feito jogando, relog: newbie_quest 2 no banco; Treinador2 de novo fala Already2 ("Você é um cara de sorte."), arma igual |
| NOV-12 | Treinador1 não é Coveiro | controle | ✅ | [~~#395~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/395) corrigida no #411 | 2026-10-26: (17:38 UTC) regressão: exibido 40 com a Vela 4038: Treinador1 fala Already1, sem teleporte, Vela fica |

<a id="02"></a>
## 02 — Quest 256: as cinco arenas e os troféus

[Casos de uso](02-quest256-tickets.md) · `npm run quest -- 02`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| QST-01 | Entrega do ticket | feliz (cenários 2/4) | ✅ | 2026-10-26 17:41 UTC: exibido 40 com a Vela: Vela consumida, teleportado para (2395,2103) e ficou 6 s na arena (QuestFlag 1) |
| QST-02 | Sem ticket / ticket de outro passo | controle (cenários 2/4) | ✅ | 2026-10-26 17:43 UTC: exibido 40 com 4039 e 4041, sem a Vela: o Coveiro recusa (NoticeReqNotMet 15), nada some, sem teleporte |
| QST-03 | Um nível abaixo do mínimo | controle (cenário 4) | ✅ | 2026-10-26 17:44 UTC: exibido 39 com a Vela: o Coveiro recusa (NoticeReqNotMet 15), a Vela fica, sem teleporte |
| QST-04 | Intruso | controle (cenários 2/4) | ✅ | 2026-10-26 17:46 UTC: sem QuestFlag, entrou a pé em (2381,2112) e o guarda mandou para Armia (2092,2093) |
| QST-05 | Reset | feliz (cenários 2/4) | ✅ | 2026-10-26 17:48 UTC: o reset mandou para Armia (2098,2101) 80 s depois da entrada (17:48:58 UTC), dentro do ciclo de 10 min; 79 MSG_StartTime na espera |
| QST-06 | Relogin dentro da arena | borda | ✅ | 2026-10-26 17:50 UTC: relog dentro da arena: voltou em Armia (2088,2099), fora da arena |
| QST-07 | Acima do máximo | controle | ✅ | 2026-10-26 17:52 UTC: exibido 116 (armazenado 115 = máximo exclusivo) com a Vela: recusa (NoticeReqNotMet 15), a Vela fica, sem teleporte |
| QST-08 | Drop do troféu | feliz | ✅ | 2026-10-26 17:53 UTC: exibido 115 com equipamento semeado: a primeira Aparição morta pôs a Caixa_da_Sabedoria 4117 direto no inventário (slot 0) em 1,4 min |
| QST-09 | Usar o troféu | feliz | ✅ | [~~#396~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/396) corrigida no #411 | 2026-10-26 17:54 UTC: exibido 115, 2 Caixas 4117 sem grupo: +33000 exp (30000 + 10 % de líder, como o legado), +10000 gold, sobrou 1; banco coin 11000 / exp 33000 |
| QST-10 | Troféu fora da faixa | controle | ✅ | 2026-10-26 17:54 UTC: exibido 116 com a 4117: recusa (NoticeReqNotMet 15), a Caixa fica no slot, exp e gold iguais |
| QST-11 | Troféu em grupo | borda | ✅ | 2026-10-26 17:54 UTC: grupo pela segunda conta; o membro usou a 4117: membro +30000, líder +3000 (10 %) |
| QST-12 | Ticket com o botão direito | borda | ✅ | 2026-10-26 17:54 UTC: informativo (só no Go): clique direito na Vela ×2 em Armia teleportou para (2397,2102), sobrou 1, ficou na arena (QuestFlag 1) |
| QST-13 | Mestre_Grifo dá a `QuestFlag` | borda | ✅ | 2026-10-26 17:55 UTC: informativo (só no Go): MSG_Quest no Mestre_Grifo no exibido 40, sem ticket, levou para (2399,2103) na arena do Coveiro e ficou (QuestFlag 1) |
| QST-14 | Arch na arena | borda | ✅ | 2026-10-26 17:57 UTC: Arch (class_master 1) no exibido 40: Vela consumida, teleportado para (2398,2103) e ficou na arena |

<a id="03"></a>
## 03 — Capa Verde (Formatura Aprendiz)

[Casos de uso](03-capa-verde.md) · `npm run quest -- 03`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| CV-01 | Teleporte abaixo do nível | controle | ✅ | | 2026-10-26 17:59 UTC: exibido 99: o Diretor recusa (NoticeReqNotMet 15), sem teleporte, ficou em (2244,1597) |
| CV-02 | Teleporte | feliz | ✅ | | 2026-10-26 18:00 UTC: exibido 100: teleportado para (2246,1573), dentro da arena (2026-12-10: reprovou no reteste em lote, mas o teleporte para (2244,1576) está dentro da ARENA e o bot terminou em Armia (2087,2098); provável falha do bot, repetir o caso isolado) (2026-12-12/13 (deploy 484ca66): reprova pelo bot: o teleporte caiu em (2245,1574), dentro da faixa, às 03:40:51 UTC, no mesmo segundo do reset da arena (a cada 10 min no :51), que mandou o bot para Armia 1,5 s depois; repetir fora desse instante; reports/2026-12-13T03-38-51-548Z-quest-03) (2026-12-13 (deploy 484ca66): passa isolado às 18:36 UTC: teleportado para (2245,1574), dentro da arena; a reprovação do lote (03:40:51) caiu no reset da arena, que roda a cada 10 min no segundo :51) |
| CV-03 | Entrega sem emblema | controle | ✅ | | 2026-10-26 18:01 UTC: na arena (teleporte do Diretor) sem o 4080: o Chefe_Treina. recusa (NoticeReqNotMet 15), nada muda, Equip[15] vazio |
| CV-04 | Emblema no inventário, não equipado | controle | ✅ | | 2026-10-26 18:02 UTC: 4080 no inventário (slot 0): o Chefe_Treina. recusa (NoticeReqNotMet 15), o emblema fica, Equip[15] vazio |
| CV-05 | Drop do emblema | feliz | ✅ | | 2026-10-26 18:04 UTC: o 4080 caiu no inventário no 1º kill do Chefe_Taurus (1,1 min) |
| CV-06 | Entrega | feliz | ✅ | | 2026-10-26 18:05 UTC: exibido 101: equipou no Equip[13], entregou; Equip[13] vazio, Equip[15] = 4006, AC 1307→1337; banco igual depois do relog |
| CV-07 | Entrega com capa | controle | ✅ | | 2026-10-26 18:06 UTC: com o 4006 no Equip[15] e o 4080 no Equip[13]: o Chefe_Treina. recusa (NoticeAlreadyDone 47), o emblema fica |
| CV-08 | Acima do nível | controle | ✅ | | 2026-10-26 18:07 UTC: exibido 151 com o 4080 no Equip[13]: o Diretor recusa (15); entrou a pé; o Chefe_Treina. recusa (NoticeReqNotMet 15), nada muda |
| CV-09 | Reset da arena | feliz | ✅ | | 2026-10-26 18:08 UTC: entrou pelo Diretor; o reset mandou para Armia (2094,2097) 8 s depois (18:08:58 UTC), dentro do ciclo de 10 min |
| CV-10 | Arch pelo Lider_Aprendiz | feliz | ✅ | [~~#397~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/397) corrigida no #411 | 2026-10-26 18:11 UTC: Arch armazenado 99 sem capa: Equip[15] = 4006 (banco também), AC 1532→1562 |
| CV-11 | Arch fora da faixa | controle | ✅ | [#397](https://github.com/Jean1dev/w2pp-OpenWYD/issues/397) | 2026-10-26 18:13 UTC: Arch armazenado 98: o Lider_Aprendiz recusa com _NN_Level_Limit2 ("Seu nível não permite o uso disto."), Equip[15] vazio, nada muda |
| CV-12 | Mortal no Lider_Aprendiz | controle | ✅ | [#397](https://github.com/Jean1dev/w2pp-OpenWYD/issues/397) | 2026-10-26 18:15 UTC: Mortal exibido 100: o Lider_Aprendiz recusa com _SN_NEEDCLASS ("Somente personagem Arch."), Equip[15] vazio, nada muda |
| CV-13 | Arch no Diretor | controle | ✅ | | 2026-10-26 18:16 UTC: Arch exibido 100: o Diretor recusa (NoticeReqNotMet 15), sem teleporte |

<a id="04"></a>
## 04 — Molar do Gárgula

[Casos de uso](04-molar-gargula.md) · `npm run quest -- 04`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| MG-01 | Teleporte abaixo do nível | controle | ✅ | | 2026-10-26 18:21 UTC: Mortal exibido 199: a Patrulha__ recusa (NoticeReqNotMet 15), sem teleporte, ficou em (789,4060) |
| MG-02 | Teleporte | feliz | ✅ | | 2026-10-26 18:25 UTC: Mortal exibido 200: teleportado para (817,4060), dentro da arena |
| MG-03 | Arch | controle | ✅ | | 2026-10-26 18:28 UTC: Arch exibido 200: a Patrulha__ recusa (NoticeReqNotMet 15), sem teleporte |
| MG-04 | Drop | feliz | ✅ | | 2026-10-26 18:32 UTC: o 4122 caiu ao matar um Gargula_Inf, 7 kills (6 Servo, 1 Inf) em 4,3 min com a viagem |
| MG-05 | Uso do molar | feliz | ✅ | [~~#398~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/398) corrigida no #411 | 2026-10-26 18:33 UTC: refinação +0 +3 +5 +7 +1 → +6 +6 +6 +7 +6 (banco igual), o 4122 some, "Você concluiu a Quest Molar do Gargula.", molar_gargula 1 no banco, AC 1992→2324 |
| MG-06 | Uso repetido | controle | ✅ | [~~#398~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/398) corrigida no #411 | 2026-10-26 18:33 UTC: molar_gargula 1 semeado: "Você já completou esta Quest.", o 4122 volta ao slot, refinação intacta (banco igual) |
| MG-07 | Uso fora da faixa | controle | ✅ | [#398](https://github.com/Jean1dev/w2pp-OpenWYD/issues/398) | 2026-10-26 18:34 UTC: Mortal exibido 255: "Nível Insuficiente. Isto não pode ser utilizado." (_NN_Level_limit), o 4122 fica, refinação intacta, molar_gargula 0 |
| MG-08 | Slot vazio | borda | ✅ | [~~#398~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/398) corrigida no #411 | 2026-10-26 18:34 UTC: Equip[3] vazio: +0 +3 — +7 +1 → +6 +6 — +7 +6 (banco igual), o 4122 some, molar_gargula 1, AC 1512→1812 |
| MG-09 | Flag persiste | borda | ✅ | [~~#398~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/398) corrigida no #411 | 2026-10-26 18:35 UTC: primeiro uso refinou e gravou molar_gargula 1; relog com as peças em +0: "Você já completou esta Quest.", o 4122 fica, +0 intacto (banco igual) |
| MG-10 | Reset da arena | feliz | ✅ | | 2026-10-26 18:38 UTC: entrou pela Patrulha__; mandado para Armia (2091,2103) 18 s depois, às 18:38:58 UTC |

<a id="05"></a>
## 05 — Capa do Reino (azul / vermelha) e a borda

[Casos de uso](05-capa-real.md) · `npm run quest -- 05`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| CR-01 | Teleporte abaixo do nível | controle | ✅ | | 2026-10-26 18:43 UTC: Mortal exibido 199: o Guarda_Real recusa (NoticeReqNotMet 15), sem teleporte, ficou em (1756,1585) |
| CR-02 | Teleporte | feliz | ✅ | | 2026-10-26 18:45 UTC: Mortal exibido 200: teleportado para (1741,1725), dentro da área dos Cav._Mortal |
| CR-03 | Drop do emblema | feliz | ✅ |  | 2026-10-26 18:49 UTC: o 4081 caiu no inventário (slot 0) na 1ª kill de Cav._Mortal____, 0 mortes, 3,1 min com a viagem |
| CR-04 | Rei abaixo do nível | controle | ✅ |  | 2026-10-26 18:52 UTC: exibido 219 com 4081 e 10 safiras: "Não possui nível suficiente, retorne mais tarde." (_NN_Need_Level); nada muda, banco igual |
| CR-05 | Preço (ask) | feliz | ✅ | | 2026-10-26 18:55 UTC: confirm 0, exibido 220 com o 4081 e 10 safiras: "Sao necessarias 10 safiras." (preço do sapphire_balance); nada muda, banco igual |
| CR-06 | Capa pelo emblema | feliz | ✅ | [~~#399~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/399) corrigida no #411 | 2026-10-26 18:58 UTC: exibido 220, 4081 e sem safiras: Equip[13] vazio, Equip[15] 545, clan 7 (banco igual), "Que a luz de Sephira o ilumine." |
| CR-07 | Sem emblema e sem safira | controle | ✅ |  | 2026-10-26 19:01 UTC: exibido 220 sem 4081 e sem safiras: "Sao necessarias 11 safiras." (preço do sapphire_balance); nada muda, banco igual |
| CR-08 | Rei do outro reino | controle | ✅ |  | 2026-10-26 19:03 UTC: 545 no Rei_Glantuar (exibido 256, 4081 e safiras): sem resposta, como o break do legado; nada muda, banco igual |
| CR-09 | Capa já com borda | controle | ✅ |  | 2026-10-26 19:06 UTC: 543 no Rei_Harabard: "Que a luz de Sephira o ilumine." (_NN_My_King_Bless1, CapeMode 2); nada muda, banco igual |
| CR-10 | Borda antes do nível | controle | ✅ |  | 2026-10-26 19:09 UTC: 545, exibido 255, 4081 e safiras: "Não possui nível suficiente, retorne mais tarde." (_NN_Need_Level); nada muda, banco igual |
| CR-11 | Borda pelo emblema | feliz | ✅ | [~~#399~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/399) corrigida no #411 | 2026-10-26 19:11 UTC: 545, exibido 256, 4081 e sem safiras: Equip[13] vazio, Equip[15] 543, clan 7 (banco igual), Bless1 |
| CR-12 | Pagamento em safiras | feliz | ✅ | [~~#400~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/400) corrigida no #411 | 2026-10-26 19:14 UTC: 2 × 4131 (20 safiras) para o preço 12: as safiras somem (0), Equip[15] 545, clan 7 (banco igual), Bless1 — o Clan pela guilda do líder (pendência do #411) não é coberto |
| CR-13 | Mortal acima de 254 no Guarda | controle | ✅ | | 2026-10-26 19:17 UTC: Mortal exibido 255: o Guarda_Real recusa (NoticeReqNotMet 15), sem teleporte |
| CR-14 | Líder de guilda recebe a capa | feliz | ✅ | [~~#449~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/449) corrigida no #452 | 2026-12-04 19:07 UTC: Mortal exibido 220, clan 0, 4081, líder (guild_level 9) de uma guilda semeada clan 8, Fama 123: Equip[15] 545, clan 7 (banco igual), Bless1; guilda clan 8 → 7, Fama 123 (o ramo Mortal não zera a Fama, como o legado) |
| CR-15 | Membro comum recebe a capa | controle | ✅ |  | 2026-12-04 19:08 UTC: o mesmo com guild_level 1: Equip[15] 545, clan 7; a guilda fica clan 8, Fama 123 |

<a id="06"></a>
## 06 — Terra Mística (Defendendo a Terra Mística)

[Casos de uso](06-terra-mistica.md) · `npm run quest -- 06`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| TM-01 | Sozinho | controle | ✅ |  | 2026-10-26: (19:21 UTC) regressão: Mortal sem grupo, confirm 1: recusa NoticeReqNotMet 15; terra_mistica 0 no banco, inventário igual |
| TM-02 | Ask | controle | ✅ |  | 2026-10-26: (19:23 UTC) regressão: líder de grupo, confirm 0: sem resposta; terra_mistica 0 no banco, inventário igual |
| TM-03 | Membro, não líder | controle | ✅ |  | 2026-10-26: (19:25 UTC) regressão: membro do grupo da conta B, confirm 1: recusa NoticeReqNotMet 15; terra_mistica 0 no banco |
| TM-04 | Aceitar | feliz | ✅ | [~~#401~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/401) corrigida no #411 | 2026-10-26: (19:27 UTC) regressão: líder com a conta B no grupo, confirm 1: terra_mistica 0 → 1 no banco depois do relog (sem fala) |
| TM-05 | Aceitar de novo | controle | ✅ | [~~#401~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/401) corrigida no #411 | 2026-10-26: (19:29 UTC) regressão: terra_mistica 1, líder com membro, confirm 1: recusa NoticeReqNotMet 15; flag segue 1 no banco |
| TM-06 | Recompensa antes da hora | controle | ✅ | [~~#401~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/401) corrigida no #411 | 2026-10-26: (19:30 UTC) regressão: terra_mistica 1 no Cap.Explor.: fala "Todos da cidade agradecem a sua ajuda <nome>.", inventário igual, flag 1 no banco |
| TM-07 | Concluir a missão | feliz | ✅ | [~~#402~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/402) corrigida no #411; [~~#412~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/412) corrigida no #415 | 2026-10-26: (19:34 UTC) regressão: terra_mistica 1 → 2 depois de 20 kills em 3.3 min; "Quest: Você aprova a proteção da cidade." em cp1252 |
| TM-08 | Recompensa | feliz | ✅ | [~~#403~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/403) corrigida no #411 | 2026-10-26: (19:36 UTC) regressão: terra_mistica 2, exibido 101: recebeu o Amuleto_Místico 560 com efeitos [[43,0],[9,17],[9,7]]; terra_mistica 3 no banco |
| TM-09 | Faixa do amuleto | borda | ✅ | [~~#403~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/403) corrigida no #411 | 2026-10-26: (19:37 UTC) regressão: terra_mistica 2, exibido 50: recebeu o Amuleto_de_Prata 553 com efeitos [[43,0],[4,35],[26,13]]; terra_mistica 3 no banco |
| TM-10 | Recompensa repetida | controle | ✅ | [~~#401~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/401) corrigida no #411 | 2026-10-26: (19:39 UTC) regressão: terra_mistica 3 no Cap.Explor.: fala de agradecimento, nenhum amuleto, flag 3 no banco |
| TM-11 | Arch | controle | ✅ |  | 2026-10-26: (19:41 UTC) regressão: Arch líder de grupo, confirm 1: recusa NoticeReqNotMet 15; terra_mistica 0 no banco, inventário igual |

<a id="07"></a>
## 07 — Pílula do Poder Mágico (Conquista do Castelo Orc)

[Casos de uso](07-pilula-orc.md) · `npm run quest -- 07`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| PO-01 | Pegar a pílula | feliz | ⏸️ | [~~#404~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/404) corrigida no #411 | 2026-10-26: (19:42 UTC) regressão: a 470 largada aos pés e pega (MSG_GetItem): "Quest: Seu ponto de skill aumentou por 9.", não volta ao inventário, SkillBonus 147→156; depois do relog 470 ×0, pilula_orc 1 no banco, SkillBonus 156 (2026-12-10: o servidor recusa largar a 470, decisão do dono em w2pp-OpenWYD#487: sem itens largados no chão; o caso precisa ser reescrito) |
| PO-01b | Pegar com a flag já gravada | controle | ⏸️ | [~~#404~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/404) corrigida no #411 | 2026-10-26: (19:43 UTC) regressão: pilula_orc 1 semeado (base 156): a 470 largada e pedida recebe "Você já completou esta Quest.", não volta ao inventário e o mesmo id do chão recusa de novo (continua no chão); SkillBonus 156, flag 1 depois do relog (2026-12-13 (deploy 484ca66): o servidor recusa o DropItem (decisão do dono na #487): o caso agora fica bloqueado, como o PO-01 e o UI-04; reports da quest 07 de 13:27 UTC) |
| PO-02 | Usar a pílula | feliz | ✅ | [~~#404~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/404) corrigida no #411 | 2026-10-26: (19:43 UTC) regressão: MSG_UseItem na 470: SkillBonus 147→156, a 470 consumida; depois do relog 470 ×0, pilula_orc 1 no banco, SkillBonus 156 |
| PO-03 | Segunda pílula | controle | ✅ | [~~#404~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/404) corrigida no #411 | 2026-10-26: (19:43 UTC) regressão: pilula_orc 1 semeado (base 156): a 470 usada não aplica nem é consumida (o slot volta); depois do relog 470 ×1, SkillBonus 156 |
| PO-04 | Persistência | borda | ✅ | [~~#404~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/404) corrigida no #411 | 2026-10-26: (19:44 UTC) regressão: base 147; a 1ª 470 aplica (156); depois do relog SkillBonus 156, pilula_orc 1 no banco, 470 ×1; a 2ª não aplica nem é consumida |

<a id="08"></a>
## 08 — Círculo Divino (Jeffi e Shama)

[Casos de uso](08-circulo-divino.md) · `npm run quest -- 08`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| CD-01 | Purificar sem gold | controle | ✅ | [~~#405~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/405) corrigida no #411 | 2026-10-26: (19:47 UTC) regressão: 447 no Equip[13], gold 999.999: o Jeffi diz "Requer 1000000 gold."; Equip[13] 447 e gold iguais no banco depois do relog |
| CD-02 | Purificar | feliz | ✅ | [~~#405~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/405) corrigida no #411 | 2026-10-26: (19:49 UTC) regressão: 447 no Equip[13], gold 1.005.000: "Processo de combinação foi concluído.", Equip[13] 450 (puro, faixa sorteada) e gold 5.000 no cliente e no banco depois do relog |
| CD-03 | Shama sem círculo puro | controle | ✅ | [~~#405~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/405) corrigida no #411 | 2026-10-26: (19:51 UTC) regressão: 447 no Equip[13], Special [60×4], Learn 0xffffff: a Shaman diz "Requer Círculo Divino Puro para a reiniciar as skills."; nada muda no banco depois do relog |
| CD-04 | Reiniciar | feliz | ✅ | [~~#405~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/405) corrigida no #411 | 2026-10-26: (19:53 UTC) regressão: 448, Special [60×4], Learn 0xffffff: "Skills foram reiniciadas."; SpecialBonus 200, Special [10×4], Learn 0xffff00, Equip[13] vazio, Circle 1 no banco depois do relog |
| CD-05 | Segundo círculo comum | controle | ✅ | [~~#405~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/405) corrigida no #411 | 2026-10-26: (19:55 UTC) regressão: celestial_circle 1 semeado, 448 no Equip[13]: a Shaman diz "Você já completou esta Quest."; o círculo fica, Circle 1 no banco depois do relog |
| CD-06 | Círculo completo depois do comum | borda | ✅ | [~~#405~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/405) corrigida no #411 | 2026-10-26: (19:57 UTC) regressão: Circle 1, 694, Special [120×4]: aceita; SpecialBonus 400, Special [20×4], Learn 0xff00ff, Equip[13] vazio, Circle 1 no banco depois do relog |
| CD-07 | Special abaixo do teto | borda | ✅ | [~~#405~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/405) corrigida no #411 | 2026-10-26: (19:59 UTC) regressão: 450, Special [30,60,60,60]: SpecialBonus 180, Special [0,10,10,10], Learn 0x00ffff, Equip[13] vazio no banco depois do relog |

<a id="09"></a>
## 09 — Cadeia do Arch: almas, Pedra da Imortalidade, Pedras Arch, Sephirot e Rei

[Casos de uso](09-arch-cadeia.md) · `npm run quest -- 09`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| AR-01 | Oráculo sem almas | controle | ✅ |  | 2026-10-26: (20:02 UTC) regressão: 10 safiras, sem almas: RedOracle responde notice 15; inventário e gold iguais no cliente e no banco depois do relog |
| AR-02 | Almas fora de ordem | controle | ✅ |  | 2026-10-26: (20:04 UTC) regressão: 1741 no slot 0, 1740 no 1, 10 safiras: notice 15; nada some no cliente nem no banco depois do relog |
| AR-03 | Sem safiras | controle | ✅ |  | 2026-10-26: (20:06 UTC) regressão: almas em ordem, 9 safiras: notice 15; nada some no cliente nem no banco depois do relog |
| AR-04 | Pedra da Imortalidade | feliz | ✅ |  | 2026-10-26: (20:08 UTC) regressão: almas nos slots 0/1 e 10 × 697: as 12 somem e a 1742 entra no slot 0, no cliente e no banco depois do relog |
| AR-05 | Pacote de safiras | borda | ✅ |  | 2026-10-26: (20:10 UTC) regressão: almas nos slots 0/1 e 1 × 4131: o pacote e as almas somem e a 1742 entra no slot 0, no cliente e no banco depois do relog |
| AR-06 | Refino da pedra de boss | feliz | ✅ |  | 2026-10-26: (20:11 UTC) regressão: 412 sobre a 1752 no inventário e no Equip[11]: "Este item não pode ser mais refinado.", poeira e pedra ficam (cliente e banco) |
| AR-07 | Sephirot (ask) | controle | ✅ |  | 2026-10-26: (20:12 UTC) regressão: 8 Pedras Arch, 30.001.000 de gold, confirm 0 no Cap.Cavaleiros: sem resposta; nada muda no cliente nem no banco |
| AR-08 | Sephirot sem gold | controle | ✅ |  | 2026-10-26: (20:12 UTC) regressão: 8 Pedras Arch, gold 29.999.999, confirm 1: notice 15; pedras e gold iguais no cliente e no banco |
| AR-09 | Sephirot faltando pedra | controle | ✅ |  | 2026-10-26: (20:13 UTC) regressão: 1744–1750 + outra 1750, 30.001.000 de gold, confirm 1: notice 15; nada some no cliente nem no banco |
| AR-10 | Sephirot | feliz | ✅ | [~~#390~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/390) corrigida no #411 | 2026-10-26: (20:13 UTC) regressão: 8 Pedras Arch e 30.001.000 de gold, confirm 1 no Cap.Cavaleiros: pedras e 30M somem, entra a 1760 no Carry[12], gold 1.000 (cliente e banco) |
| AR-11 | Sephirot de cada mestre | feliz | ✅ | [~~#390~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/390) corrigida no #411 | 2026-10-26: (20:15 UTC) regressão: Foema_Ancian deu 1761, Mestre_Archi 1762, ForeLearner 1763 |
| AR-12 | Rei | coberto | ✅ |  | 2026-10-26: (20:17 UTC) regressão: Rei_Glantuar desloga, lista nova com o Arch no slot 1 (SendArchEffect 1); banco: Arch class 0, master 1, nível 0, Equip[0] 6; mortal master 2, nível 299, Equip[0] 1, sem Equip[10]/[11] |

<a id="10"></a>
## 10 — Destravas do Arch: Lindy 355/370 e Cristais

[Casos de uso](10-arch-destravas.md) · `npm run quest -- 10`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| LD-01 | Mortal na Lindy | controle | ✅ |  | 2026-10-26: (20:25 UTC) regressão: Mortal exibido 355 com a receita, ao lado da Lindy (1707,1728): CombineComplete 0; inventário e banco iguais depois do relog, Level355 0 |
| LD-02 | Arch fora do nível | controle | ✅ |  | 2026-10-26: (20:27 UTC) regressão: Arch exibido 354 (armazenado 353) com a receita: CombineComplete 0; inventário e banco iguais, Level355 0 |
| LD-03 | Receita errada | controle | ✅ |  | 2026-10-26: (20:29 UTC) regressão: Arch exibido 355 sem a 4127 (posição 2 vazia): CombineComplete 0; as 413 ficam, banco igual, Level355 0 |
| LD-04 | Destrava 355 | feliz | ✅ |  | 2026-10-26: (20:32 UTC) regressão: Poeira antes recusada ("Conclua a liberacao de nivel na Lindy"); combinação: CombineComplete 1, receita some, banco Level355 1, MaxHp 25000→25200, capa 3192; Poeira depois sobe para exibido 356 (banco nível 355) |
| LD-05 | 355 de novo | controle | ✅ |  | 2026-10-26: (20:34 UTC) regressão: Arch exibido 355 com Level355 1 e a receita: CombineComplete 0; nada some, banco igual (Level370 0) |
| LD-06 | 355 acima do nível | borda | ✅ |  | 2026-10-26: (20:36 UTC) regressão, informativo: Arch exibido 360 sem Level355 — o Go aceita, CombineComplete 1, banco Level355 1, capa 3192 (coerente com archExpLocked ≥ 354) |
| LD-07 | 370 sem Fame | controle | ✅ |  | 2026-10-26: (20:38 UTC) regressão: Arch exibido 370 com Level355 1 e Fame 0: CombineComplete 0; nada some, Level370 0 no banco |
| LD-08 | Destrava 370 | feliz | ✅ |  | 2026-10-26: (20:41 UTC) regressão: Arch exibido 370, Level355 1, Fame 3: CombineComplete 1, receita some, banco Level370 1 e Fame 2 |
| CR-01 | Cristal fora de ordem | controle | ✅ |  | 2026-10-26: (20:41 UTC) regressão: Cristal 0 com o 4107: "Conclua a etapa anterior da quest dos cristais primeiro."; o 4107 volta, banco e score (MaxHp/MaxMp/AC) iguais |
| CR-02 | Etapa 1 | feliz | ✅ |  | 2026-10-26: (20:41 UTC) regressão: 4106 some; banco MaxMp 3000→3080, exp 2150M→2050M, nível igual, Cristal 1 |
| CR-03 | Etapa repetida | controle | ✅ |  | 2026-10-26: (20:42 UTC) regressão: Cristal 1 com outro 4106: "Voce ja concluiu esta etapa da quest dos cristais."; o 4106 volta, banco igual |
| CR-04 | Quatro etapas | feliz | ✅ |  | 2026-10-26: (20:42 UTC) regressão: 4106→4109 em sequência: banco MaxHp 25000→25140, MaxMp 3000→3140, exp −400M, nível igual, Cristal 4; AC do score 613→663; os quatro cristais somem |
| CR-05 | Mortal com cristal | borda | ✅ |  | 2026-10-26: (20:43 UTC) regressão, informativo: Mortal com o 4106 — o Go recusa (#327), "Quest permitida somente a Archs de nivel 356 ou superior."; o 4106 volta, banco igual |
| CR-06 | Exp abaixo de 100M | borda | ✅ |  | 2026-10-26: (20:43 UTC) regressão, informativo: Arch com exp 50M — o Go (#348) zera a exp e recalcula: banco nível 355→0, exp 0, Cristal 1, MaxHp 25000→23935, MaxMp 3000→2725 |

<a id="11"></a>
## 11 — Alma do Mortal (Kibita)

[Casos de uso](11-alma-mortal-kibita.md) · `npm run quest -- 11`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| KB-01 | Abaixo do nível | controle | ✅ | [~~#533~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/533) fechada (o NPC aparece desde o deploy 484ca66) | 2026-10-26: (20:45 UTC) regressão: Mortal exibido 369 com a 5334: notice 15, sem SendArchEffect; banco depois do relog: pedra fica, bit 30 0, capa 545 (2026-12-10: reprova: NPC não enviado ao cliente, bot esperou 5 s a 2 tiles do spawn do NPCGener.new.txt; w2pp-OpenWYD#533) (2026-12-12/13 (deploy 484ca66): passa: o Kibita aparece; reports/2026-12-12T22-40-19-424Z-quest-11) |
| KB-02 | Pedra de outra classe | controle | ✅ | [~~#533~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/533) fechada (o NPC aparece desde o deploy 484ca66) | 2026-10-26: (20:45 UTC) regressão: TK exibido 370 com a 5336 (Sol): notice 15, sem SendArchEffect; banco depois do relog: a pedra fica, bit 30 0, capa 545 (2026-12-10: reprova: NPC não enviado ao cliente, bot esperou 5 s a 2 tiles do spawn do NPCGener.new.txt; w2pp-OpenWYD#533) (2026-12-12/13 (deploy 484ca66): passa: o Kibita aparece; reports/2026-12-12T22-40-19-424Z-quest-11) |
| KB-03 | Alma do Mortal | feliz | ✅ | [~~#533~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/533) fechada (o NPC aparece desde o deploy 484ca66) | 2026-10-26: (20:46 UTC) regressão: TK exibido 370 com a 5334 e capa 545: CNFCharacterLogout + SendArchEffect slot 0; banco: a 5334 some, LearnedSkill 1<<30, capa 3194 (também no cliente) (2026-12-10: reprova: NPC não enviado ao cliente, bot esperou 5 s a 2 tiles do spawn do NPCGener.new.txt; w2pp-OpenWYD#533) (2026-12-12/13 (deploy 484ca66): passa: o Kibita aparece; reports/2026-12-12T22-40-19-424Z-quest-11) |
| KB-04 | Depois do relogin | feliz | ✅ | [~~#533~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/533) fechada (o NPC aparece desde o deploy 484ca66) | 2026-10-26: (20:46 UTC) regressão: Alma concedida e dois relogins: bit 30 continua no banco (LearnedSkill 1<<30), pedra 0, capa 3194 no banco e no cliente (2026-12-10: reprova: NPC não enviado ao cliente, bot esperou 5 s a 2 tiles do spawn do NPCGener.new.txt; w2pp-OpenWYD#533) (2026-12-12/13 (deploy 484ca66): passa: o Kibita aparece; reports/2026-12-12T22-40-19-424Z-quest-11) |
| KB-05 | Repetir | controle | ✅ | [~~#533~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/533) fechada (o NPC aparece desde o deploy 484ca66) | 2026-10-26: (20:47 UTC) regressão: bit 30 já ligado, com outra 5334 e capa 3194: notice 15, sem SendArchEffect; banco: a pedra fica, capa 3194 (2026-12-10: reprova: NPC não enviado ao cliente, bot esperou 5 s a 2 tiles do spawn do NPCGener.new.txt; w2pp-OpenWYD#533) (2026-12-12/13 (deploy 484ca66): passa: o Kibita aparece; reports/2026-12-12T22-40-19-424Z-quest-11) |
| KB-06 | Arch | controle | ✅ | [~~#533~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/533) fechada (o NPC aparece desde o deploy 484ca66) | 2026-10-26: (20:48 UTC) regressão: Arch exibido 370 com a 5334: notice 15, sem SendArchEffect; banco: pedra, bit 30 0 e capa 545 iguais (2026-12-10: reprova: NPC não enviado ao cliente, bot esperou 5 s a 2 tiles do spawn do NPCGener.new.txt; w2pp-OpenWYD#533) (2026-12-12/13 (deploy 484ca66): passa: o Kibita aparece; reports/2026-12-12T22-40-19-424Z-quest-11) |
| KB-07 | Sem reino | borda | ✅ | [~~#533~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/533) fechada (o NPC aparece desde o deploy 484ca66) | 2026-10-26: (20:48 UTC) regressão: Mortal clan 0 com a 5334 e capa 545: CNFCharacterLogout + SendArchEffect slot 0; banco: a 5334 some, bit 30 ligado, capa 3196 (também no cliente) (2026-12-10: reprova: NPC não enviado ao cliente, bot esperou 5 s a 2 tiles do spawn do NPCGener.new.txt; w2pp-OpenWYD#533) (2026-12-12/13 (deploy 484ca66): passa: o Kibita aparece; reports/2026-12-12T22-40-19-424Z-quest-11) |

<a id="12"></a>
## 12 — Pedra Ideal e Arch → Celestial

[Casos de uso](12-celestial.md) · `npm run quest -- 12`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| CE-01 | Pedra Ideal | feliz | ✅ | [~~#406~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/406) corrigida no #411 | 2026-12-04: (16:39 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: Rei: sem SendArchEffect, "Que a luz de Sephira o ilumine."; banco antes slot 0 master 1 nível 355 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 0 [10] 1742 [11] 1760 [15] 0 inv(quest) [20:5334 21:5335 22:5336 23:5337] → depois slot 0 master 1 nível 355… |
| CE-02 | Faltando uma Pedra Secreta | controle | ✅ |  | 2026-12-04: (16:41 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: Rei: SendArchEffect slot 1, CNFCharacterLogout, lista nova; banco antes slot 0 master 2 nível 299 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 0 [10] 1742 [11] 1760 [15] 0 inv(quest) [20:5334 21:5335 22:5336] → depois slot 0 master 2 nível 299 Special… |
| CE-03 | Mortal com as 4 pedras no Rei | borda | ✅ | [~~#406~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/406) corrigida no #411 | 2026-12-04: (16:43 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: Rei: sem SendArchEffect, "Que a luz de Sephira o ilumine."; banco antes slot 0 master 2 nível 299 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 0 [10] 1742 [11] 1760 [15] 0 inv(quest) [20:5334 21:5335 22:5336 23:5337] → depois slot 0 master 2 nível 299… |
| CE-04 | Celestial com armadura | controle | ✅ | [~~#413~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/413) corrigida no #414 | 2026-12-04: (16:44 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): 5338 recusada só com _NN_Cant_with_armor; antes slot 0 master 1 nível 355 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 100 [10] 0 [11] 0 [15] 0 inv(quest) [20:5338 21:1742]; 5338 (slot 20): sem SendArchEffect, "No momento você não p… |
| CE-05 | Arch abaixo do nível | controle | ✅ | [~~#413~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/413) corrigida no #414 | 2026-12-04: (16:44 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): 5338 recusada calada; antes slot 0 master 1 nível 354 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 0 [10] 0 [11] 0 [15] 0 inv(quest) [20:5338 21:1742]; 5338 (slot 20): sem SendArchEffect; banco slot 0 master 1 nível 354 SpecialBonus… |
| CE-06 | Mortal de origem baixo | controle | ✅ | [~~#413~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/413) corrigida no #414 | 2026-12-04: (16:45 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): 5338 recusada calada; antes slot 0 master 1 nível 355 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 0 [10] 0 [11] 0 [15] 0 inv(quest) [20:5338 21:1742]; 5338 (slot 20): sem SendArchEffect; banco slot 0 master 1 nível 355 SpecialBonus… |
| CE-07 | Celestial | feliz | ✅ | [~~#407~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/407) corrigida no #411 | 2026-12-04: (16:46 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: antes slot 0 master 1 nível 355 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 0 [10] 0 [11] 0 [15] 0 inv(quest) [20:5338 21:1742]; esperado Equip[1] 3500 ArchLevel 1 capa 3199; 5338 (slot 20): SendArchEffect slot 0, CNFCharacterLogout; banco slot 0 mas… |
| CE-08 | 1742 com o botão direito | borda | ✅ | [~~#407~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/407) corrigida no #411 | 2026-12-04: (16:46 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: antes slot 0 master 1 nível 355 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 0 [10] 0 [11] 0 [15] 0 inv(quest) [21:1742]; 1742 (slot 21): sem SendArchEffect; banco slot 0 master 1 nível 355 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 0 [10] 0 [… |
| CE-09 | Faixa da Cythera | borda | ✅ | [~~#407~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/407) corrigida no #411 | 2026-12-04: (16:47 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: antes slot 0 master 1 nível 399 SpecialBonus 0 LearnedSkill 0 ArchLevel 0 Equip[1] 0 [10] 0 [11] 0 [15] 0 inv(quest) [20:5338 21:1742]; esperado Equip[1] 3502 ArchLevel 5 capa 3199; 5338 (slot 20): SendArchEffect slot 0, CNFCharacterLogout; banco slot 0 mas… |

<a id="13"></a>
## 13 — Destravas do Celestial: Lv40, Lv90, Arcana, Reset e os adds do Sub-Celestial

[Casos de uso](13-celestial-destravas.md) · `npm run quest -- 13`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| CL-01 | Lv40 fora do nível | controle | ✅ |  | 2026-12-04: (16:47 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: combinação do Odin (2026-12-04T16:47:27.258Z): CombineComplete 0, sem SendItem; banco master 3 nível 38 exp 760000000 Lv40 0 Lv90 0 Circle 0 Reset 0 Add120 0 Fame 0 Equip[1] 0 inv(quest) [20:4127 21:4127 22:5135 23:5113 24:5129 25:5112 26:5110] → master 3 n… |
| CL-02 | Lv40 | feliz | ✅ |  | 2026-12-04: (16:48 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: tentativa 1: combinação do Odin (2026-12-04T16:47:52.105Z): CombineComplete 1, SendItem [20:0 21:0 22:0 23:0 24:0 25:0 26:0]; banco master 3 nível 39 exp 799999999 Lv40 0 Lv90 0 Circle 0 Reset 0 Add120 0 Fame 0 Equip[1] 3500 [0:0,0:0,0:0] inv(quest) [20:412… |
| CL-03 | Lv40 de novo | controle | ✅ |  | 2026-12-04: (16:49 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: combinação do Odin (2026-12-04T16:49:06.645Z): CombineComplete 0, sem SendItem; banco master 3 nível 39 exp 780000000 Lv40 1 Lv90 0 Circle 0 Reset 0 Add120 0 Fame 0 Equip[1] 0 inv(quest) [20:4127 21:4127 22:5135 23:5113 24:5129 25:5112 26:5110] → master 3 n… |
| CL-04 | Lv90 sem Fama | controle | ✅ | [~~#408~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/408) corrigida no #411 | 2026-12-04: (16:49 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): SendItem do slot 27 calado; botão direito na 3020 (2026-12-04T16:49:27.198Z): sem CombineComplete, SendItem [27:3020]; banco master 3 nível 89 exp 1780000000 Lv40 1 Lv90 0 Circle 0 Reset 0 Add120 0 Fame 100 Equip[1] 0 inv(quest) [27:3020]… |
| CL-05 | Lv90 | feliz | ✅ | [~~#408~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/408) corrigida no #411 | 2026-12-04: (16:49 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: sucesso; botão direito na 3020 (2026-12-04T16:49:47.802Z): sem CombineComplete, "Você concluiu a Quest Lv90.", SendItem [27:0 4:3502]; banco master 3 nível 89 exp 1780000000 Lv40 1 Lv90 0 Circle 0 Reset 0 Add120 0 Fame 600 Equip[1] 0 inv(quest) [27:3020] → … |
| CL-06 | Arcana | feliz | ✅ | [~~#408~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/408) corrigida no #411 | 2026-12-04: (16:50 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: sucesso; botão direito na 3020 (2026-12-04T16:50:20.620Z): sem CombineComplete, "Você concluiu a Quest Cythera Arcana.", SendItem [22:0 23:0 24:0 25:0 27:0]; banco master 3 nível 199 exp 4000000000 Lv40 1 Lv90 1 Circle 0 Reset 0 Add120 0 Fame 600 Equip[1] 0… |
| CL-07 | Arcana herdando o `Circle` | borda | ✅ | [~~#408~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/408) corrigida no #411 | 2026-12-04: (16:51 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: botão direito na 3020 (2026-12-04T16:50:54.236Z): sem CombineComplete, "Você concluiu a Quest Reset Celestial.", SendItem [27:0]; banco master 3 nível 199 exp 4030000000 Lv40 1 Lv90 1 Circle 1 Reset 0 Add120 0 Fame 600 Equip[1] 0 inv(quest) [22:5334 23:5335… |
| CL-08 | Reset | feliz | ✅ | [~~#408~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/408) corrigida no #411 | 2026-12-04: (16:51 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: botão direito na 3020 (2026-12-04T16:51:15.789Z): sem CombineComplete, "Você concluiu a Quest Reset Celestial.", SendItem [27:0]; banco master 3 nível 199 exp 4030000000 Lv40 1 Lv90 1 Circle 1 Reset 0 Add120 0 Fame 600 Equip[1] 3507 [0:0,0:0,0:0] inv(quest)… |
| CL-09 | Comandos que pulam quest | borda | ✅ |  | 2026-12-04: (16:51 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: Go grava sem receita, como o legado (não usar nos cenários); /destravar40 (2026-12-04T16:51:34.461Z): CombineComplete 1, sem SendItem; banco master 3 nível 39 exp 780000000 Lv40 0 Lv90 0 Circle 0 Reset 0 Add120 0 Fame 0 Equip[1] 0 inv(quest) [nada] → master… |
| CL-10 | Adds do Sub | feliz | ✅ | [~~#409~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/409) corrigida no #411 | 2026-12-04: (16:52 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado no Equip[1] EF_AC 30 e EF_HP 40 e Add120 1; caça 0.7 min, 1 kills, 0 mortes; cliente nível 119→120, exp 2399999999→2400001839 (1º kill 2026-12-04T16:52:36.618Z ChaosOrc__); diadema no cliente [0:0,3:30,4:40]; banco master 5 nível 119 exp 2399999999… |
| CL-11 | BM Celestial aprende skill com nível exigido | feliz | ✅ | [~~w2pp-OpenWYD#439~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/439) corrigida no #441; report [#16](https://github.com/Jean1dev/wyd-automation-tests/issues/16) | 2026-12-04: (16:53 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: skill 53 Proteção Elemental (item 5053, nível 81, Special[1] 81); cliente antes: nível 0 SkillBonus 1500 Special [0,81,0,0]; aprender 2026-12-04T16:53:01.698Z: Learn 0x40000000→0x40000020, SkillBonus 1500→1422, Special 81, avisos nenhum; banco master 3 níve… |
| CL-12 | Foema Celestial aprende skill com nível exigido | feliz | ✅ | [~~w2pp-OpenWYD#439~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/439) corrigida no #441; report [#16](https://github.com/Jean1dev/wyd-automation-tests/issues/16) | 2026-12-04: (16:53 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: skill 45 Toque de Athena (item 5045, nível 76, Special[3] 76); cliente antes: nível 0 SkillBonus 1500 Special [0,0,0,76]; aprender 2026-12-04T16:53:27.959Z: Learn 0x40000000→0x40200000, SkillBonus 1500→1428, Special 76, avisos nenhum; banco master 3 nível 0… |
| CL-13 | BM Mortal abaixo do nível da skill | controle | ✅ |  | 2026-12-04: (16:54 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado: recusa reqNotMet sem mexer no Learn; skill 53 Proteção Elemental (item 5053, nível 81, Special[1] 81); cliente antes: nível 80 SkillBonus 240 Special [0,81,0,0]; aprender 2026-12-04T16:53:54.005Z: Learn 0x0→0x0, SkillBonus 240→240, Special 81, avi… |
| CL-14 | BM Celestial sem a maestria | borda | ✅ |  | 2026-12-04: (16:54 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado: recusa reqNotMet sem mexer no Learn; skill 53 Proteção Elemental (item 5053, nível 81, Special[1] 81); cliente antes: nível 0 SkillBonus 1500 Special [0,80,0,0]; aprender 2026-12-04T16:54:17.470Z: Learn 0x40000000→0x40000000, SkillBonus 1500→1500,… |

<a id="14"></a>
## 14 — Sub-Celestial e troca de subclasse (Urnammu)

[Casos de uso](14-sub-celestial.md) · `npm run quest -- 14`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| SC-01 | Sub sem Sephirot | controle | ✅ |  | 2026-12-04: (16:54 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): SendItem do slot 20 calado; 5338 (2026-12-04T16:54:40.154Z): SendItem [20:5338]; banco master 3 nível 120 Fame 0 Equip[11] 0 5338 sim sem ficha 2 → master 3 nível 120 Fame 0 Equip[11] 0 5338 sim sem ficha 2 |
| SC-02 | Sub abaixo do nível | controle | ✅ |  | 2026-12-04: (16:55 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): SendItem do slot 20 calado; 5338 (2026-12-04T16:55:01.522Z): SendItem [20:5338]; banco master 3 nível 119 Fame 0 Equip[11] 1762 5338 sim sem ficha 2 → master 3 nível 119 Fame 0 Equip[11] 1762 5338 sim sem ficha 2 |
| SC-03 | Criar o Sub | feliz | ✅ | [~~#410~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410) corrigida no #411 (criação e Urnammu ok; reaberta após o #415 pela classe da 4148, SC-08/09) | 2026-12-04: (16:55 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: 5338 (2026-12-04T16:55:22.889Z): "Que a luz de Sephira o ilumine.", SendItem [20:0]; banco master 3 nível 120 Fame 0 Equip[11] 1762 5338 sim sem ficha 2 → master 4 nível 120 Fame 0 Equip[11] 0 5338 não ficha 2 classe 2 nível 0 AC 230 HP 70 MP 55 SID 8/4/7/6… |
| SC-04 | Sub de novo | controle | ✅ |  | 2026-12-04: (16:55 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): SendItem do slot 20 calado; 5338 (2026-12-04T16:55:44.424Z): SendItem [20:5338]; banco master 4 nível 120 Fame 0 Equip[11] 1762 5338 sim sem ficha 2 → master 4 nível 120 Fame 0 Equip[11] 1762 5338 sim sem ficha 2 |
| SC-05 | Urnammu sem Fama | controle | ✅ |  | 2026-12-04: (16:56 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): "precisa de 2000 pontos de fama"; pergaminho → (3235,1688); Urnammu id 12547 (2026-12-04T16:56:10.270Z): "Você precisa de 2000 pontos de fama."; banco master 4 nível 120 Fame 100 Equip[11] 1763 5338 não sem ficha 2 → master 4 nível 120 Fa… |
| SC-06 | Trocar a subclasse | feliz | ✅ | [~~#410~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410) corrigida no #411 (criação e Urnammu ok; reaberta após o #415 pela classe da 4148, SC-08/09) | 2026-12-04: (16:57 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: Sub criado: ficha 2 classe 2 nível 0 AC 230 HP 70 MP 55 SID 8/4/7/6 pontos 855; pergaminho → (3235,1688); Urnammu id 12547 (2026-12-04T16:57:02.727Z): "Que a luz de Sephira o ilumine."; banco master 4 nível 120 Fame 2500 Equip[11] 1763 5338 não ficha 2 clas… |
| SC-07 | Urnammu para Celestial puro | controle | ✅ |  | 2026-12-04: (16:57 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): "Somente personagem Sub Celestial"; pergaminho → (3235,1688); Urnammu id 12547 (2026-12-04T16:57:28.588Z): "Somente personagem Sub Celestial."; banco master 3 nível 120 Fame 2500 Equip[11] 1763 5338 não sem ficha 2 → master 3 nível 120 Fa… |
| SC-08 | Pedra Misteriosa: Celestial → Sub | feliz | ✅ | [~~#410~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410) corrigida no #426 | 2026-12-04: (16:58 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: 4148 em (2099,2093) (2026-12-04T16:58:05.527Z): SendItem [22:0], Equip [0:1], SetShortSkill ×1; banco master 4 classe 0 nível 120 exp 2400000000 celestial_level 0 sub_celestial_level 0 rosto 1 4148×1; ficha 0 classe 0 nível 0 SID 0/0/0/0 pontos 0; ficha 1 c… |
| SC-09 | Pedra Misteriosa: Sub → Celestial | feliz | ✅ | [~~#410~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410) corrigida no #426 | 2026-12-04: (16:59 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: ida → master 5 classe 2 nível 0; volta: 4148 em (2100,2106) (2026-12-04T16:59:08.858Z): SendItem [22:0], Equip [0:1], SetShortSkill ×1; banco master 5 classe 2 nível 0 exp 0 celestial_level 120 sub_celestial_level 0 rosto 1 4148×1; ficha 0 classe 0 nível 12… |
| SC-10 | Pedra Misteriosa fora da cidade | controle | ✅ |  | 2026-12-04: (16:59 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: pergaminho (2090,2093) → (3235,1688) (2026-12-04T16:59:28.046Z); esperado (legado): SendItem do slot 22 + _NN_OnlyVillage; 4148 em (3235,1688) (2026-12-04T16:59:31.940Z): notice 42, SendItem [22:4148]; banco master 4 classe 0 nível 120 exp 2400000000 celest… |
| SC-11 | Pedra Misteriosa no Celestial puro | controle | ✅ |  | 2026-12-04: (17:00 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): SendItem do slot 22 calado; 4148 em (2090,2093) (2026-12-04T16:59:52.766Z): SendItem [22:4148]; banco master 3 classe 0 nível 120 exp 2400000000 celestial_level 0 sub_celestial_level 0 rosto 0 4148×1; ficha 0 —; ficha 1 — → master 3 class… |
| SC-12 | /kefra com o Kefra vivo | controle | ✅ | [#410](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410) | 2026-12-04: (17:00 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): (2365..2367,3884..3886) + "O kefra ainda esta vivo, precisa ser derrotado"; /kefra (2090,2093) → (2366,3884) (2026-12-04T17:00:11.154Z), "O kefra ainda esta vivo, precisa ser derrotado" |
| SC-13 | Portal do Deserto com o Kefra vivo | controle | ✅ | [#410](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410) | 2026-12-04: (17:00 UTC, deploy 2cf636d6 com #448) reteste/regressão passa: esperado (legado): sem teleporte (KefraLive 0); /kefra (2095,2099) → (2366,3886) (2026-12-04T17:00:18.679Z), "O kefra ainda esta vivo, precisa ser derrotado"; portal (2365,3925) → sem teleporte (2026-12-04T17:00:39.261Z) |
| SC-14 | /kefra com o Kefra derrotado | feliz | ✅ | [~~#410~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410), [~~#450~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/450) corrigida no #451 | 2026-12-04: (18:21 UTC, deploy f0f79bf7) Kefra virado para derrotado com `npm run gm:kefra -- derrotado`: /kefra (2086,2105) → (3251,1696) + "Teleportado para Kefra."; o Urnammu responde "Você precisa de 2000 pontos de fama." (Fama 100). Kefra devolvido a vivo às 18:21:39 (2026-12-10: reteste após mudanças no servidor: bloqueado) (2026-12-13 (deploy 484ca66, Kefra virado de 18:40:18 a 18:41:26 UTC): /kefra leva de (2095,2100) a (3250,1697), "Teleportado para Kefra.") |
| SC-15 | Portal do Deserto com o Kefra derrotado | feliz | ✅ | [~~#410~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410), [~~#450~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/450) corrigida no #451 | 2026-12-04: (18:21 UTC, deploy f0f79bf7) com o Kefra derrotado pelo `gm:kefra`: pergaminho até (2367,3927), portal (2365,3925) → (3252,1704) (2026-12-10: reteste após mudanças no servidor: bloqueado) (2026-12-13 (deploy 484ca66, Kefra derrotado): portal (2365,3925) → (3252,1703), dentro do esperado (3250..3252,1703..1705)) |

<a id="15"></a>
## 15 — PvP em Armia e duelo 1x1

[Casos de uso](15-pvp-duelo.md) · `npm run quest -- 15`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| PV-01 | Arena de Armia, ninguém com K | controle | ✅ |  | 2026-10-26: (12:58 UTC, depois do #429) controle: 5 golpes com dano 0, HP de B 945; ninguém Guilty |
| PV-02 | Arena de Armia, A com K e B sem | controle | ✅ | [~~#420~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/420) corrigida no #425 | 2026-10-26: (12:59 UTC, depois do #429) em (2135,2147), tile `0x40`, A com K e B sem: 5 golpes com dano 0, HP de B 945 |
| PV-03 | Arena de Armia, os dois com K | feliz | ✅ |  | 2026-10-26: (13:00 UTC, depois do #429) o golpe tira HP: 824 (945→200) e 748 (200→0); PKInfo 1 para os dois; ninguém Guilty (cidade) |
| PV-04 | Arena de Armia, sem Guilty | controle | ✅ | [~~#421~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/421) corrigida no #425 | 2026-10-26: (13:00 UTC, depois do #429) o golpe entra (748, 778) e nenhum CreateMob de A ou B chega com `MobName[12]` 0 |
| PV-05 | Arena de Armia, A mata B | feliz | ✅ | [~~#421~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/421) corrigida no #425 | 2026-10-26: (13:01 UTC, depois do #429) B recebe "Na arena não há perda de EXP." e a EXP continua 590000 no banco; A recebe "Seu ponto caos é -9" e fica com `pk_point` 66; B revive em Armia |
| PV-06 | Praça de Armia | borda | ✅ | [~~#421~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/421) corrigida no #425 | 2026-10-26: (13:01 UTC, depois do #429) em (2110,2095), tile `0x01`, o golpe entra (778, 808) e ninguém fica Guilty |
| PV-07 | Campo | feliz | ✅ |  | 2026-10-26: (13:02 UTC, depois do #429) em (2185,2100) o golpe entra (1039) e os dois ficam Guilty (sem regressão) |
| PV-08 | Campo, A sem CP | borda | ✅ | [~~#422~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/422) corrigida no #425 | 2026-10-26: (13:03 UTC, depois do #429) dano 0 e "Você não pode mais derrotar jogadores. (Atual : 10)" a cada golpe |
| PV-09 | K com troca aberta | borda | ✅ | [~~#422~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/422) corrigida no #425 | 2026-10-26: (13:03 UTC, depois do #429) a troca fecha para os dois, PKInfo 1/0 e o texto 331 chega aos dois |
| DU-01 | Declaração | feliz | ✅ |  | 2026-10-26: (13:03 UTC, depois do #429) B recebe 0x039F com Parm1 = A e Parm2 = 0 |
| DU-02 | Aceite | feliz | ✅ | [~~#424~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/424) corrigida no #425 | 2026-10-26: (13:04 UTC, depois do #429) A em (147,4044), B em (189,4044), `StartTime` 240 e "Batalha entre … foi iniciada." aos dois |
| DU-03 | Duelo, alvo sem K | borda | ✅ | [~~#420~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/420) corrigida no #425 | 2026-10-26: (13:05 UTC, depois do #429) A com K e B sem K na arena do duelo: 5 golpes com dano 0 |
| DU-04 | Duelo, A mata B | feliz | ✅ | [~~#427~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/427) corrigida no #429 ([~~#424~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/424) corrigida no #425) | 2026-10-26: (12:57 UTC, depois do #429) os dois em (2572,1752), B com HP 1, "A é o vencedor, B é o perdedor desta partida." e EXP de B 590000 no banco; B agora recebe "Na arena não há perda de EXP." (texto 143, #427 ok). Na regressão (13:06 UTC) igual |
| DU-05 | B sai do jogo | controle | ✅ | [~~#424~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/424) corrigida no #425 | 2026-10-26: (13:07 UTC, depois do #429) B desconecta: A vai para (2572,1752) com "A é o vencedor, B é o perdedor desta partida." |
| DU-06 | B sai da caixa | controle | ✅ | [~~#424~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/424) corrigida no #425 | 2026-10-26: (13:08 UTC, depois do #429) B sai da caixa: A vai para (2572,1752) com o texto do vencedor |
| DU-07 | Arena ocupada | controle | ✅ | [~~#424~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/424) corrigida no #425 | 2026-10-26: (13:09 UTC, depois do #429) o pedido de C chega a D, ninguém é teleportado e os dois recebem "Há uma partida em progresso." |
| DU-08 | Duelo dentro de Armia | borda | ✅ | [~~#424~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/424) corrigida no #425 | 2026-10-26: (13:09 UTC, depois do #429) na praça de Armia, o pedido chega a B e o aceite leva os dois à arena |
| DU-09 | Aceite forjado | controle | ✅ |  | 2026-10-26: (13:10 UTC, depois do #429) sem pedido, o aceite com Parm1 = A não leva ninguém para a arena |
| DU-10 | Fim do tempo | borda | ✅ | [~~#424~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/424) corrigida no #425 | 2026-10-26: (13:15 UTC, depois do #429) empate em 241 s com "Este jogo com … finalizou em empate" aos dois e o muro (`EnvEffect` 32) |
| DU-11 | Alvo com sussurro bloqueado | controle | ✅ | [~~#424~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/424) corrigida no #425 | 2026-10-26: (13:16 UTC, depois do #429) sem repasse e "Não é possível sussurrar para este jogador." para A |

<a id="16"></a>
## 16 — Combinações do Ehre: Ori, Pedra Misteriosa, Traje de montaria, Restauração e Troca de alma

[Casos de uso](16-ehre.md) · `npm run quest -- 16`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| EH-01 | Pacote Oriharucon | feliz | ✅ |  | 2026-12-04: (13:41 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:40:54.236Z: CombineComplete 1, SendItem [20:0 21:0 22:0 22:412]; banco gold 0 alma 0 janela [20:697 21:697 22:847[43:9,0:0,0:0]] → gold 0 alma 0 janela [20:vazio 21:vazio 22:412[61:10,0:0,0:0]] |
| EH-02 | Pacote Oriharucon com item +8 | controle | ✅ |  | 2026-12-04: (13:41 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:41:13.616Z: CombineComplete 0, sem SendItem; banco gold 0 alma 0 janela [20:697 21:697 22:847[43:8,0:0,0:0]] → gold 0 alma 0 janela [20:697 21:697 22:847[43:8,0:0,0:0]] |
| EH-03 | Coroa de Atilla (747) na janela | controle | ✅ |  | 2026-12-04: (13:41 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:41:33.353Z: CombineComplete 0, sem SendItem; banco gold 0 alma 0 janela [20:697 21:697 22:847[43:9,0:0,0:0] 23:747] → gold 0 alma 0 janela [20:697 21:697 22:847[43:9,0:0,0:0] 23:747] |
| EH-04 | Pedra Misteriosa | feliz | ✅ | [~~#445~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/445) corrigida no #446 | 2026-12-04: (13:42 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:41:52.659Z: CombineComplete 1, SendItem [20:0 21:0 22:0 22:4148]; banco gold 0 alma 0 janela [20:5110 21:5111 22:413[61:10,0:0,0:0]] → gold 0 alma 0 janela [20:vazio 21:vazio 22:4148[61:10,0:0,0:0]] |
| EH-05 | Pedra Misteriosa com 9 Lactolerium | borda | ✅ |  | 2026-12-04: (13:42 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:42:11.865Z: CombineComplete 0, sem SendItem; banco gold 0 alma 0 janela [20:5110 21:5111 22:413[61:9,0:0,0:0]] → gold 0 alma 0 janela [20:5110 21:5111 22:413[61:9,0:0,0:0]] |
| EH-06 | Traje de montaria (Tigre Branco) | feliz | ✅ |  | 2026-12-04: (13:42 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:42:30.771Z: CombineComplete 1, SendItem [20:0 21:0 20:2360]; banco gold 1000000 alma 0 janela [20:2360 21:4190] → gold 0 alma 0 janela [20:2360[0:0,0:0,0:11] 21:vazio] |
| EH-07 | Traje de montaria sem 1.000.000 de gold | controle | ✅ |  | 2026-12-04: (13:43 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:42:49.627Z: CombineComplete 0, sem SendItem; banco gold 999999 alma 0 janela [20:2360 21:4190] → gold 999999 alma 0 janela [20:2360 21:4190] |
| EH-08 | Traje de montaria, último traje (Galinha Fofinha) | borda | ✅ |  | 2026-12-04: (13:43 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:43:08.382Z: CombineComplete 1, SendItem [20:0 21:0 20:2360]; banco gold 1000000 alma 0 janela [20:2360 21:4199] → gold 0 alma 0 janela [20:2360[0:0,0:0,0:20] 21:vazio] |
| EH-09 | Restauração do traje de montaria | feliz | ✅ |  | 2026-12-04: (13:43 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:43:27.323Z: CombineComplete 1, SendItem [20:0 21:0 20:2360]; banco gold 1000000 alma 0 janela [20:2360[0:0,0:0,0:11] 21:4899] → gold 0 alma 0 janela [20:2360 21:vazio] |
| EH-10 | Restauração sem 1.000.000 de gold | controle | ✅ |  | 2026-12-04: (13:43 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:43:46.194Z: CombineComplete 0, sem SendItem; banco gold 999999 alma 0 janela [20:2360[0:0,0:0,0:11] 21:4899] → gold 999999 alma 0 janela [20:2360[0:0,0:0,0:11] 21:4899] |
| EH-11 | Troca de alma: 3 Diamantes | feliz | ✅ |  | 2026-12-04: (13:44 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:44:05.498Z: CombineComplete 1, SendItem [20:0 21:0 22:0]; banco gold 0 alma 0 janela [20:2441 21:2441 22:2441] → gold 0 alma 8 janela [20:vazio 21:vazio 22:vazio] |
| EH-12 | Troca de alma: Diamante, Esmeralda, Coral | feliz | ✅ |  | 2026-12-04: (13:44 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:44:24.737Z: CombineComplete 1, SendItem [20:0 21:0 22:0]; banco gold 0 alma 8 janela [20:2441 21:2442 22:2443] → gold 0 alma 10 janela [20:vazio 21:vazio 22:vazio] |
| EH-13 | Troca de alma em ordem não reconhecida | borda | ✅ | [~~#438~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/438) corrigida no #440 | 2026-12-04: (13:44 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:44:44.008Z: CombineComplete 1, SendItem [20:0 21:0 22:0]; banco gold 0 alma 8 janela [20:2441 21:2441 22:2442] → gold 0 alma 8 janela [20:vazio 21:vazio 22:vazio] |

<a id="17"></a>
## 17 — Expiração de trajes

[Casos de uso](17-expiracao-trajes.md) · `npm run quest -- 17`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| EX-01 | Traje dentro do prazo | controle | ✅ |  | 2026-12-04: (13:45 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:45:02.519Z: no login Equip[12] = 4150; banco depois do relog 4150 vence 2026-12-11T13:44:56.000Z |
| EX-02 | Traje vencido some no login | feliz | ✅ |  | 2026-12-04: (13:45 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:45:18.775Z: no login Equip[12] = vazio; banco depois do relog vazio |
| EX-03 | Traje vence com o personagem online | feliz | ✅ | [~~#443~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/443) corrigida no #444 | 2026-12-04: (13:48 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:45:35.243Z: no login Equip[12] = 4150 (vence 2026-12-04T13:47:00.370Z); sumiu online às 2026-12-04T13:48:28.346Z, SendItem [12:0]; banco depois do relog vazio |
| EX-04 | Traje novo ganha 30 dias ao ser movido | feliz | ✅ | [~~#443~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/443) corrigida no #444 | 2026-12-04: (13:48 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:48:44.717Z: Carry[20] 4150 sem validade movido para o 21; banco depois do relog Carry[20] vazio, Carry[21] 4150 vence 2027-01-03T13:48:44.000Z |
| EX-05 | Montaria com prazo vence com o personagem online | feliz | ✅ | [~~#443~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/443) corrigida no #444 | 2026-12-04: (13:52 UTC, deploy b37eef5a com #440–#446) reteste/regressão passa: 2026-12-04T13:49:04.378Z: no login Equip[14] = 3980 (vence 2026-12-04T13:50:29.468Z); sumiu online às 2026-12-04T13:52:29.707Z, SendItem [14:0]; banco depois do relog vazio |

<a id="18"></a>
## 18 — Vida da montaria

[Casos de uso](18-vida-montaria.md) · `npm run quest -- 18`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| MT-01 | PO choca o Ovo de Porco no slot 14 | feliz | ✅ |  | 2026-12-05: (23:35 UTC) Equip[14] 2300 + PO → "Obteve sucesso na refinação. \| Incubação sucedida."; banco 2330 {hp 20000, nv 1, vit 23, ração 30, abates 1}, PO gasto |
| MT-02 | Ovo com INCUDELAY > 0 recusa o PO | controle | ✅ | [~~#466~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/466) corrigida no [#470](https://github.com/Jean1dev/w2pp-OpenWYD/pull/470) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:28:48.730Z: Equip[14] 2302 [[84,3]], Carry[20] 412 → textos [Incubação não está pronta.]; ao vivo 2302 [[84,3]]; banco depois do relog Equip[14] 2302 [[43,0],[84,3]], Carry[20] 412 |
| MT-03 | Ovo de Javali (INCUBATE 1) choca no 1º sucesso | borda | ✅ |  | 2026-12-05: (23:36 UTC) 2301 + PO → 2331 {hp 20000, nv 1, vit 26, ração 30, abates 1} |
| MT-05 | Cria de Porco sobe de nível no limiar de abates (nível+25) | feliz | ✅ | [~~#545~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/545) corrigida no #548 | 2026-12-06: (06:02–06:09 UTC) pet invocado seguiu o dono ao Campo de Treino mas deu 0 golpes em ~30 ataques do dono; 0 mortes pela cria, contador fica em 24 (finding 037) (2026-12-13 (deploy 484ca66): a cria ataca e mata 2 porcos, a montaria vai a nv 2 com abates 1 (certo); falta o texto: o Go manda MessageBoxOk 30 no lugar de "Sua montaria cresceu." (finding 084); no lote (15:23 UTC) o bot não achou alvo porque o filtro pedia HP ≥ 4× o dano do dono (45) e os porcos do campo têm 70: o filtro passou a HP > 1,5× o dano; reteste 15:57 UTC) (2026-12-15 (deploy 3aa2300, #548): 00:12 e 00:18 UTC reprovaram por causa do bot: o setGroupBattle puxa o grupo e a cria matou um porco que o bot não provocou, então o estado final era abates 2. O caso passou a decidir pelo SendItem do Equip[14] em que o nível sobe; 00:25 UTC passa: nv 1/abates 25 → nv 2/abates 1 com "Sua montaria cresceu.") | | (2026-12-15 00:12 e 00:18 UTC (deploy 3aa2300, #548): o texto "Sua montaria cresceu." chegou, mas o abate do limiar conta de novo: 24 → 25 → nv 2 com abates 2, e o legado deixa abates 1 (MobKilled.cpp:303-311)) |
| MT-06 | Cria nível 10 não conta abate de mob de nível ≤ 10 | controle | ✅ | [~~#498~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/498) corrigida no #500 | 2026-12-06: (05:27 UTC) 26 mortes, todas pelo dono; a cria não ataca, a guarda não é exercitada (2026-12-13 (deploy 484ca66): a cria mata um Porco nv 3 e o contador fica (nv 10, abates 5); reteste 16:00 UTC com o filtro novo) |
| MT-07 | Cria nível 99 sem ganho com mobs do campo | borda | ✅ | [~~#498~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/498) corrigida no #500 | 2026-12-06: (05:33 UTC) Cria de Porco nv 99: 26 mortes, todas pelo dono; a cria não ataca. Antes (01:06 UTC) a Cria de Lobo 2332 nem foi invocada no login (2026-12-13 (deploy 484ca66): a cria mata um Porco nv 3 e nada muda (nv 99, abates 123); reteste 16:00 UTC com o filtro novo) |
| MT-08 | Âmago evolui a Cria de Lobo nível 99 para o Lobo 2362 | feliz | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:49:04.664Z: Equip[14] 2332 {hp 20000, nv 99, vit 20, ração 30, abates 3}, Carry[20] 2392 → textos [Crescimento da montaria foi finalizado.]; ao vivo 2362 {hp 7000, nv 0, vit 109, ração 100, abates 0}; banco depois do relog Equip[14] 2362 {hp 7000, nv 0, vit 109, ração 100, abates 0}, Carry[20] vazio |
| MT-09 | Âmago na Cria de Porco nível 24 (limiar 25) | borda | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:49:24.533Z: Equip[14] 2330 {hp 20000, nv 24, vit 20, ração 30, abates 3}, Carry[20] 2390 → textos [Crescimento da montaria foi finalizado.]; ao vivo 2360 {hp 7000, nv 0, vit 44, ração 100, abates 0}; banco depois do relog Equip[14] 2360 {hp 7000, nv 0, vit 44, ração 100, abates 0}, Carry[20] vazio |
| MT-10 | Âmago de outra espécie é recusado | controle | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:49:45.186Z: Equip[14] 2362 {hp 10000, nv 5, vit 20, ração 50, abates 0}, Carry[20] 2390 → textos [Não corresponde à montaria.]; ao vivo 2362 {hp 10000, nv 5, vit 20, ração 50, abates 0}; banco depois do relog Equip[14] 2362 {hp 10000, nv 5, vit 20, ração 50, abates 0}, Carry[20] 2390 |
| MT-11 | Svadilfari: Âmago 2417 recusado, Andaluz N 2400 aceito (27→10) | borda | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:50:05.177Z: 2417 → textos [Não corresponde à montaria.], Equip[14] 2387 {hp 10000, nv 5, vit 20, ração 50, abates 0}; 2400 → sem texto; banco depois do relog Equip[14] 2387 {hp 20000, nv 6, vit 20, ração 100, abates 1}, Carry[20] 2417, Carry[21] vazio |
| MT-12 | Adulta nível 120: Âmago devolvido, mas cura HP/ração | borda | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:50:27.836Z: Equip[14] 2362 {hp 100, nv 120, vit 20, ração 10, abates 0}, Carry[20] 2392 → textos [Não é mais possível aprimorar.]; ao vivo 2362 {hp 7000, nv 120, vit 20, ração 100, abates 0}; banco depois do relog Equip[14] 2362 {hp 7000, nv 120, vit 20, ração 100, abates 0}, Carry[20] 2392 |
| MT-13 | Adulta nível 105: 50 Âmagos (~80% de sucesso) | borda | ❌ | [#103](https://github.com/Jean1dev/w2pp-OpenWYD/issues/103) (divergência intencional) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:50:55.521Z: 50 Âmagos na adulta nível 105: 3 sucessos (6%, esperado ~80%), 47 falhas, 9 perderam 1 nível (esperado ~1/5 das falhas); maior nível 106 (teto 120); passos coerentes: true O Go lê as linhas "Âmago" do SancRate.txt (5% no índice 10) por decisão da #103; o legado as grava na linha do PO (CReadFiles.cpp:157) e fica com o padrão de Basedef.cpp:68 (80%). (2026-12-13 (deploy 484ca66): igual: 4 sucessos em 50 (8%), pela tabela do SancRate.txt (#103)) |
| MT-14 | Âmago na montaria com HP 0 é devolvido | controle | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:52:41.560Z: Equip[14] 2362 {hp 0, nv 5, vit 20, ração 0, abates 0}, Carry[20] 2392 → sem texto; ao vivo 2362 {hp 0, nv 5, vit 20, ração 0, abates 0}; banco depois do relog Equip[14] 2362 {hp 0, nv 5, vit 20, ração 0, abates 0}, Carry[20] 2392 |
| MT-15 | Ração de Lobo: +5000 HP, +2 ração, pacote 5→4, som 270 | feliz | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T12:11:46.201Z: Equip[14] 2362 {hp 1000, nv 5, vit 20, ração 50, abates 0}, Carry[20] 2422 [[61,5]] → sem texto, som 270; ao vivo 2362 {hp 6000, nv 5, vit 20, ração 52, abates 0}; banco depois do relog Equip[14] 2362 {hp 6000, nv 5, vit 20, ração 52, abates 0}, Carry[20] 2422 [[61,4]] (semeado com HP 1000: o legado também corta no MaxHp do molde do Lobo, 7000, pelo ProcessAdultMount logo depois da ração) |
| MT-16 | Ração de Javali no Lobo é recusada | controle | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:53:20.687Z: Equip[14] 2362 {hp 10000, nv 5, vit 20, ração 50, abates 0}, Carry[20] 2421 [[61,5]] → textos [Não corresponde à montaria.]; ao vivo 2362 {hp 10000, nv 5, vit 20, ração 50, abates 0}; banco depois do relog Equip[14] 2362 {hp 10000, nv 5, vit 20, ração 50, abates 0}, Carry[20] 2421 [[61,5]] |
| MT-17 | Sleipnir: Ração 2432 recusada, 2429 aceita (28→9) | borda | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:53:40.662Z: 2432 → textos [Não corresponde à montaria.]; 2429 → sem texto; banco depois do relog Equip[14] 2388 {hp 15000, nv 5, vit 20, ração 52, abates 0}, Carry[20] 2432 [[61,5]], Carry[21] 2429 [[61,4]] |
| MT-18 | Ração com alvo fora do slot 14 é devolvida | controle | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:54:03.014Z: Ração de Lobo com DestType 1/DestPos 21 → sem texto, devolvida no Carry: true; banco depois do relog Equip[14] 2362 {hp 10000, nv 5, vit 20, ração 50, abates 0}, Carry[20] 2422 [[61,5]] |
| MT-19 | Ração na montaria com HP 0 é devolvida sem consumo | borda | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:54:22.633Z: Equip[14] 2362 {hp 0, nv 5, vit 20, ração 0, abates 0}, Carry[20] 2422 [[61,5]] → sem texto; ao vivo 2362 {hp 0, nv 5, vit 20, ração 0, abates 0}; banco depois do relog Equip[14] 2362 {hp 0, nv 5, vit 20, ração 0, abates 0}, Carry[20] 2422 [[61,5]] |
| MT-22 | Mestre de Montaria: preço (confirm 0) e cura (confirm 1) | feliz | ✅ | [~~#457~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/457) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:54:44.159Z: confirm 0 → NPC [Se deseja curar Lobo, o custo será de 100000 Gold.] textos [Se deseja curar Lobo, o custo será de 100000 Gold.]; confirm 1 → NPC [Montaria foi curada.] textos [Montaria foi curada.]; gold 300000→200000 (preço 100000); banco depois do relog Equip[14] 2362 {hp 20, nv 5, vit 19, ração 5, abates 0} |
| MT-23 | Mestre de Montaria com a montaria viva | controle | ✅ | [~~#457~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/457) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:55:09.174Z: montaria viva, confirm 1 → NPC [Se trouxer um animal doente, eu irei curá-lo.] textos [Se trouxer um animal doente, eu irei curá-lo.]; gold 300000→300000 |
| MT-24 | Mestre de Montaria sem gold suficiente | controle | ✅ | [~~#457~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/457) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:55:21.008Z: gold 1000, confirm 1 → NPC [] textos [Não possui gold suficiente.]; banco depois do relog Equip[14] 2362 {hp 0, nv 5, vit 20, ração 0, abates 0}, gold 1000 |
| MT-25 | Mestre: vitalidade chega a ≤ 0 e a montaria some | borda | ✅ | [~~#457~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/457) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:55:43.956Z: gold 500000→470000, NPC [Montaria foi curada.], Equip[14] 2330 {hp 20, nv 5, vit 1, ração 5, abates 0}; 2026-12-07T11:56:00.314Z: gold 470000→440000, NPC [Tratamento de montaria falhou.], Equip[14] vazio; banco depois do relog Equip[14] vazio |
| MT-27 | Perzen_Normal troca a Esfera N pelo Thoroughbred de 30 dias | feliz | ✅ |  | 2026-12-05: (23:36 UTC) Carry[20] 4128 → 3987 vence 2027-01-04T23:36:47Z (30,00 dias) |
| MT-28 | Perzen sem a Esfera fala _SN_BRINGITEM | controle | ✅ | [#496](https://github.com/Jean1dev/w2pp-OpenWYD/issues/496) | 2026-12-05: (23:37 UTC) Perzen_Mistico (Armia) sem a Esfera (M): nenhuma fala (log `perzen: player lacks input item want=4129`); inventário inalterado (finding 036) (2026-12-10: reteste após mudanças no servidor: passa) |
| MT-29 | Perzen_Arcano dá o Thoroughbred 3987 pela Esfera A | borda | ✅ | [#468](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468) (dado do legado) | 2026-12-06: (05:54 UTC) a primeira Esfera (A) do inventário (kit inicial, Carry[2]) virou 3987 vence 2027-01-05T05:54:52Z (30,00 dias); sem Gullfaxi |
| MT-30 | Perzen grade 10 (Noatum) não troca nada | controle | ✅ |  | 2026-12-06: (01:09 UTC) Perzen (1054,1721) com 4128: sem fala, Carry[20] continua 4128 sem validade |
| MT-31 | Lobo adulto vivo: velocidade 6 e bônus de combate | feliz | ✅ |  | 2026-12-06: (01:10 UTC) 2362 nv 10 equipado (personagem nv 100): dano 122→347 (Δ 225), corrida 4→6, resist. 0→32; magia/evasão não vêm no UpdateScore |
| MT-32 | Porco adulto: velocidade 6 sem bônus de combate | borda | ✅ |  | 2026-12-05: (23:37 UTC) 2360 equipado: dano 22→22, corrida 4→6, resist. 0→0 |
| MT-33 | Adulta absorve 1/4 do dano de mob | feliz | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T12:12:22.927Z: 4 golpes de mob recebidos: 2026-12-07T12:14:01.420Z D' 3, montaria 7000→6999 ok; 2026-12-07T12:14:01.429Z D' 3, montaria 6999→6998 ok; 2026-12-07T12:14:04.420Z D' 3, montaria 6998→6997 ok; 2026-12-07T12:14:10.423Z D' 3, montaria 6997→6996 ok (o bot agora casa cada SendItem da montaria com o golpe pendente e lê o último depois de fechar a contagem) (2026-12-10: 1 de 5 golpes incoerente (D' 3, montaria 6994→6991); possível dois golpes na mesma leitura, repetir o caso isolado) (2026-12-13 (deploy 484ca66): passa: 5 golpes de mob, cada um tira 1 da vida da montaria (15:53 UTC)) |
| MT-34 | Adulta com HP 0: sem absorção, bônus nem velocidade | controle | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T12:14:38.511Z: Lobo HP 0 no Equip[14]: 2 golpes recebidos (8,6), montaria mudou: false; com a montaria dano 20, corrida 2, resist. [0,0,0,0]; sem ela (tirada: true) dano 20, corrida 2, resist. [0,0,0,0] |
| MT-35 | Tirar a cria do slot 14 remove o pet invocado | borda | ✅ |  | 2026-12-05: (23:38 UTC) pet 3400 invocado no login; Equip[14]→Carry[20] e RemoveMob 3400 |
| MT-36 | Catalisador/Restaurador de outra espécie é recusado | controle | ✅ | [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T11:59:38.837Z: Catalisador 3345 na cria 2333 → textos [Não corresponde à montaria.], Equip[14] 2333 {hp 20000, nv 5, vit 20, ração 50, abates 0}; Restaurador 3352 no 2363 → textos [Não corresponde à montaria.]; banco depois do relog Equip[14] 2363 {hp 20000, nv 5, vit 20, ração 50, abates 0}, Carry[20] 3345, Carry[21] 3352 |

<a id="19"></a>
## 19 — Serviços de NPC: Mestre de Habilidade, Carbuncle, Curandeiro, Governo e Líder Aprendiz

[Casos de uso](19-servicos-npc.md) · `npm run quest -- 19`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| CB-01 | Mortal nível 99 recebe os buffs | feliz | ✅ | [#497](https://github.com/Jean1dev/w2pp-OpenWYD/issues/497) | 2026-12-06: (05:41 UTC) Mortal armazenado 99, `MSG_Quest` pelo id do Ajudante (o Campo de Treino só deixa entrar até o 35): "Apenas mortais iniciantes podem receber esta ajuda.", nenhum buff; o legado aplica os tipos 2/11/9/15 no nível 100 e diz "Sente-se mais forte agora" (2026-12-10: reteste após mudanças no servidor: passa) |
| CB-02 | Mortal nível 100 | borda | ✅ | [#497](https://github.com/Jean1dev/w2pp-OpenWYD/issues/497) | 2026-12-06: (05:42 UTC) Mortal armazenado 100: "Apenas mortais iniciantes…", nenhum buff; esperado `_NN_Level_Limit2` "Seu nível não permite o uso disto." (2026-12-10: reteste após mudanças no servidor: passa) |
| CB-03 | Celestial de nível baixo | controle | ✅ | [#497](https://github.com/Jean1dev/w2pp-OpenWYD/issues/497) | 2026-12-06: (05:43 UTC) Celestial armazenado 10: "Apenas mortais iniciantes…"; esperado `_NN_Level_Limit2` (2026-12-10: reteste após mudanças no servidor: passa) |
| CB-04 | Duração dos buffs até expirar | borda | ✅ | [~~#497~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/497) fechada no #501; informativo pelo teto da #229 | 2026-12-06: (04:53 UTC) Mortal armazenado 30 (para o Go também aplicar): "Que a força esteja com você!"; tipo 2 com valor 20 e Time 75, tipos 9/11/15 com Time 45, todos no nível 200; o tipo 2 sumiu em 600 s, a unidade real é ≈8 s. Legado: Time 64/604/604/604 no nível 100 (o tipo 2 some em 512 s, os outros em ~80 min) (2026-12-12/13 (deploy 484ca66): o tipo 2 já tem Time 64 no nível 100, como no legado; os tipos 11/9/15 ficam em Time 75 (teto MaxTicks da #229) contra 604 do legado; comentado na #497, falta decidir se os buffs de quest ficam fora do teto; reports/2026-12-12T23-20-24-636Z-quest-19) (2026-12-14: vira informativo (decisão do dono): o tipo 2 tem de bater com o legado (Time 64, some em ~512 s) e os tipos 11/9/15 aceitam o Time 604 do legado ou o teto de 75 ticks da #229 (AffectDuration.MaxTicks); com a regra nova, a rodada de 2026-12-12 23:23 UTC passa: tipo 2 t64 sumiu em 510 s, tipos 11/9/15 t75) |
| CU-01 | Cura em Armia | feliz | ✅ | [~~#461~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/461) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 10:58:51 UTC em (2120,2125): "HP e MP cheios com Sucesso!"; HP 2100/2100, MP 525/525, gold 1000 |
| CU-02 | Fora de Armia | controle | ✅ | [~~#461~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/461) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 12:11:18 UTC em (2100,2046): "Apenas na cidade."; HP 240/2100, MP 190/525, gold 1000 (semeado no nível 30: o Campo de Treino barra quem passa do 35) |
| CU-03 | Armia com X = 2115 | borda | ✅ | [~~#461~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/461) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 11:09:16 UTC em (2115,2125): "Aproxime-se"; HP 220/2100, MP 170/525, gold 1000 |
| GV-01 | CurKill 100 e PK 140: teto 150 | borda | ✅ | [~~#460~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/460) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 11:09:37 UTC: CurKill 100, PK 140 → banco CurKill 0, PK 150; sem resposta (silêncio total: deploy sem a rota do w2pp-OpenWYD#471?) |
| GV-02 | CurKill 99 | controle | ✅ | [~~#460~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/460) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 11:10:08 UTC: CurKill 99, PK 75 → banco CurKill 99, PK 75; "Faltam pontos de PvP (Kills)." |
| GV-03 | CurKill 250: uma conversão por clique | feliz | ✅ | [~~#460~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/460) corrigida no [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 11:10:38 UTC: CurKill 250, PK 75 → banco CurKill 150, PK 95; sem resposta (silêncio total: deploy sem a rota do w2pp-OpenWYD#471?) |
| LA-01 | Arch 120 sem capa | feliz | ✅ |  | 2026-12-06: (05:05 UTC) "Você concluiu a Quest Formatura Aprendiz."; Equip[15] 4006 (banco também) |
| LA-02 | Mortal | controle | ✅ |  | 2026-12-06: (05:07 UTC) "Somente personagem Arch."; Equip[15] vazio |
| LA-03 | Arch 150 | borda | ✅ |  | 2026-12-06: (05:09 UTC) "Seu nível não permite o uso disto."; Equip[15] vazio |
| LA-04 | Arch 120 com capa | controle | ✅ |  | 2026-12-06: (05:12 UTC) "Você já completou esta Quest."; Equip[15] continua 4006 |
| MH-01 | Reset com 30 safiras | feliz | ✅ |  | 2026-12-06: (05:13 UTC) FOR 158 → 58, bônus 345 → 445, safiras 30 → 0, affect 44 aplicado, "Pontos de atributos foram redistribuídos." (StatSapphire 30, #469) |
| MH-02 | Confirm 0 só cota o preço | controle | ✅ |  | 2026-12-06: (05:14 UTC) "100 pontos de atributos serão redistribuídos se trouxer 30 safiras."; nada muda |
| MH-03 | Arma equipada | controle | ✅ |  | 2026-12-06: (05:15 UTC) "No momento você não pode equipar arma e armadura."; nada muda |
| MH-04 | 29 safiras | controle | ✅ |  | 2026-12-06: (05:16 UTC) "Você precisa de 30 safiras."; nada muda |
| MH-05 | 3 Pacotes de safiras | borda | ✅ |  | 2026-12-06: (05:17 UTC) reset feito; os 3 × 4131 consumidos |
| MH-06 | Retorno da Habilidade sem safiras | feliz | ✅ |  | 2026-12-06: (05:18 UTC) reset feito; o 3336 consumido |
| MH-07 | Atributos na base | borda | ✅ |  | 2026-12-06: (05:19 UTC) atributos e bônus 495 iguais; as 30 safiras consumidas mesmo assim |
| MH-08 | FOR +250 em duas visitas | borda | ✅ |  | 2026-12-06: (05:20 UTC) FOR 258 → 58 (−100 por visita), bônus 245 → 445; 6 × 4131 consumidos |

<a id="21"></a>
## 21 — Refinação Ori/Lac e bloqueios

[Casos de uso](21-refinacao-ori-lac.md) · `npm run quest -- 21`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| RF-01 | Ori na arma +0 equipada | feliz | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (14:55 UTC) a Espada_Curta vai a +1 e a Ori some (banco), o que confere com o legado; mas "Obteve sucesso na refinação." chega com HEADER.ID 1, não 0 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-02 | Ori na arma +5 com pilha de 2 | feliz | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (14:56 UTC) +5 → +6 e a pilha fica 1 (ok); o texto chega com ID 1 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-03 | Ori na arma +6 | controle | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (14:56 UTC) recusa, a Ori volta por SendItem e a arma fica (ok); "Este item não pode ser mais refinado." chega com ID 1 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-04 | Lac na arma +6 | feliz | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (14:56 UTC) +6 com sucesso acumulado 10 (100 %) → +7 com sucesso 0 (ok); o texto chega com ID 1 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-05 | Lac na arma +9 | controle | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (14:56 UTC) recusa e a Lac fica (ok); o texto chega com ID 1 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-06 | Item +0 com 3 adicionais | borda | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (14:57 UTC) recusa, a poeira é devolvida e o item fica (ok); o texto chega com ID 1 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-07 | Destino é uma poção | controle | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (14:57 UTC) recusa (ok), mas o texto é "Possível somente com armas e armaduras." (sem "equipadas") e chega com ID 1 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-08 | Destino com EF_NOSANC | controle | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (14:57 UTC) a 1742 no Equip[10] é recusada e a Ori fica (ok); o texto chega com ID 1 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-09 | Destino no baú | borda | ✅ | [#481](https://github.com/Jean1dev/w2pp-OpenWYD/issues/481) | 2026-12-05: (14:58 UTC) a Espada_Curta do Cargo[0] vai a +1 e a Ori some; o legado responde "Possível somente com armas e armaduras equipadas." (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-10 | Destino é o rosto (Equip[0]) | borda | ✅ | [#481](https://github.com/Jean1dev/w2pp-OpenWYD/issues/481) | 2026-12-05: (18:28 UTC) o rosto (item 1) vira +1 (43:1) e a Ori some; o legado recusa com _NN_Only_To_Equips (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-11 | Lac na arma +10 (15%) | feliz | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (18:29 UTC) 60 usos: 11 sucessos (esperado 9,6), todos +11 com a jóia 1; as falhas não mudam o item (ok); os textos chegam com ID 1/2 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-12 | Lac no Celestial +8 até falhar | borda | ✅ | [#483](https://github.com/Jean1dev/w2pp-OpenWYD/issues/483) | 2026-12-05: (18:30 UTC) o 1005 +8 falha e fica +8 com sucesso 1 (43:18); no legado, a falha leva o Celestial a +0 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-13 | Lac no selado 1234 +8 (inventário) até falhar | borda | ✅ | [#483](https://github.com/Jean1dev/w2pp-OpenWYD/issues/483) | 2026-12-05: (18:31 UTC) falha e o selado fica +8 com sucesso 1, também no banco; no legado, a falha destrói o selado (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-14 | Lac no brinco +9 (Equip[8]) até falhar | borda | ✅ | [#483](https://github.com/Jean1dev/w2pp-OpenWYD/issues/483) | 2026-12-05: (18:31 UTC) o 591 +9 é recusado com "Este item não pode ser mais refinado."; no legado sobe com 15 % e a falha destrói o brinco (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-15 | Poeira na Pedra do Lorde Orc 1752 | feliz | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (14:58 UTC) recusa por EF_NOSANC, como no legado; a pedra e a Ori ficam (ok); o texto chega com ID 1 (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-16 | Pedra de Spinner 575 sobre armadura de outro UniqueType | controle | ✅ | [#482](https://github.com/Jean1dev/w2pp-OpenWYD/issues/482) | 2026-12-05: (14:59 UTC) a 575 volta e a 1179 fica, mas não chega texto; o legado manda "Disponível somente para Aço, Sombrio, Águia, Metal." (2026-12-10: reteste após mudanças no servidor: passa) |
| RF-17 | Falha de Lac acumula sucesso (75%) | borda | ✅ | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480) | 2026-12-05: (18:31 UTC) arma +8, 30 usos: 26 falhas mantêm +8 e o sucesso acumulado sobe em 21 (esperado 19,5) (ok); os textos chegam com ID 1 (2026-12-10: reteste após mudanças no servidor: passa) (2026-12-13 (deploy 484ca66): no lote (14:57 UTC) reprovou por amostra: 6 sucessos cedo esgotaram as 6 ressemeaduras com só 12 falhas (o caso pede 15); sozinho (15:01 UTC) passa: 5 sucessos e 25 falhas em 30, o sucesso acumulado sobe em 16 (esperado 18,8); maxRounds subiu para 10) |
| RF-18 | Bot com HP 0 | controle | ✅ |  | 2026-12-05: (18:33 UTC) morto por um segundo personagem na arena de Armia (o login restaura o HP semeado 0). A Ori sobre a arma é ignorada: sem texto, arma e Ori iguais no banco. O legado ainda devolve a Ori por SendItem; o caso não confere isso |
| RF-19 | Ori na arma +0 no inventário (extra) | controle | ✅ | [#481](https://github.com/Jean1dev/w2pp-OpenWYD/issues/481) | 2026-12-05: (14:59 UTC) a Espada_Curta do Carry[1] vai a +1 e a Ori some; no legado, só os selados refinam fora do equipamento (2026-12-10: reteste após mudanças no servidor: passa) |

<a id="22"></a>
## 22 — Loja, venda e guarda-volumes

[Casos de uso](22-loja-venda-guarda-volumes.md) · `npm run quest -- 22`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| CG-01 | Depositar 1.000 de 1.000 | feliz | ✅ |  | 2026-12-05: (18:36 UTC) 2026-12-05T18:36:34.293Z: Deposit 1000 com gold 1000: gold 0, eco, UpdateCargoCoin (SendCargoCoin) [1000]; banco depois do relog: gold 0, baú 1000 |
| CG-02 | Depositar mais que o gold | controle | ✅ |  | 2026-12-05: (18:37 UTC) 2026-12-05T18:37:00.189Z: Deposit 101 com gold 100: gold 100, sem eco, UpdateCargoCoin []; textos [Esta quantia não pode ser armazenada.]; notices []; frames [MessagePanel]; esperado o texto "Esta quantia não pode ser armazenada."; banco depois do relog: gold 100, baú 0 |
| CG-03 | Depósito que passa de 2G no baú | borda | ✅ | [#485](https://github.com/Jean1dev/w2pp-OpenWYD/issues/485) | 2026-12-05: (18:37 UTC) 2026-12-05T18:37:25.990Z: Deposit 2 com gold 10: gold 10, sem eco, UpdateCargoCoin []; textos []; notices [14]; frames [MessageBoxOk]; esperado o texto "Não é possível armazenar mais que 2 bilhões de Gold."; banco depois do relog: gold 10, baú 1999999999 (2026-12-10: reteste após mudanças no servidor: passa) |
| CG-04 | Depositar −1 | borda | ✅ |  | 2026-12-05: (18:37 UTC) 2026-12-05T18:37:51.747Z: Deposit -1 com gold 100: gold 100, sem eco, UpdateCargoCoin []; textos [Esta quantia não pode ser armazenada.]; notices []; frames [MessagePanel,UpdateScore]; esperado o texto "Esta quantia não pode ser armazenada."; banco depois do relog: gold 100, baú 0 |
| CG-05 | Retirada que passa de 2G no inventário | borda | ✅ | [#485](https://github.com/Jean1dev/w2pp-OpenWYD/issues/485) | 2026-12-05: (18:38 UTC) 2026-12-05T18:38:17.531Z: Withdraw 1 com gold 2000000000: gold 2000000000, sem eco, UpdateCargoCoin []; textos []; notices [14]; frames [MessageBoxOk]; esperado o texto "Não é possível armazenar mais que 2 bilhões de Gold."; banco depois do relog: gold 2000000000, baú 1 (2026-12-10: reteste após mudanças no servidor: passa) |
| CG-06 | Item do inventário para o baú perto do Guarda_Carga | feliz | ✅ |  | 2026-12-05: (18:38 UTC) 2026-12-05T18:38:49.789Z: ao lado do Guarda_Carga 1651 (2144,2082), TradingItem Carry[0] (413) → baú[0]: ecoado, SendItem [1:0=0 2:0=413], Carry[0] vazio; banco depois do relog: carry [1=401 2=406 3=4130 4=4144], baú [0=413] |
| CG-07 | Baú longe do Guarda_Carga (não HT) | controle | ✅ | [#485](https://github.com/Jean1dev/w2pp-OpenWYD/issues/485) | 2026-12-05: (18:39 UTC) 2026-12-05T18:39:42.961Z: em (2060,2140) longe de todo Guarda_Carga, TradingItem Carry[0] → baú[0] com WarpID 1651 (Guarda_Carga, Merchant 2): sem eco, sinal 412 NÃO recebido, SendItem []; Carry[0] = 413; banco depois do relog: carry [0=413 1=401 2=406 3=4130 4=4144], baú []; esperado: nada move e sinal 412 (2026-12-10: reteste após mudanças no servidor: passa) |
| CG-08 | WarpID de um mercador (Merchant 1) | controle | ✅ | [#485](https://github.com/Jean1dev/w2pp-OpenWYD/issues/485) | 2026-12-05: (18:40 UTC) 2026-12-05T18:40:16.377Z: em (2143,2090) ao lado da Aki, TradingItem Carry[0] → baú[0] com WarpID 1625 (Aki, Merchant 1): sem eco, sinal 412 NÃO recebido, SendItem []; Carry[0] = 413; banco depois do relog: carry [0=413 1=401 2=406 3=4130 4=4144], baú []; esperado: nada move e sinal 412 (2026-12-10: reteste após mudanças no servidor: passa) |
| CG-09 | Baú é da conta: outro personagem da conta vê o item | feliz | ✅ |  | 2026-12-05: (18:40 UTC) 2026-12-05T18:40:48.518Z: A (bot07g8f7tgt) moveu Carry[0] (413) → baú[0] (ecoado) e saiu; 2026-12-05T18:41:17.205Z: B (bot0rnsgr0s8, mesma conta) abriu o Guarda_Carga 1651: SendItem [2:0=413], UpdateCargoCoin [0]; baú da conta no banco [0=413] |
| CG-10 | DestSlot 128 no baú | borda | ✅ |  | 2026-12-05: (18:41 UTC) 2026-12-05T18:41:37.421Z: em (2142,2084) ao lado do Guarda_Carga, TradingItem Carry[0] → baú[128] com WarpID 1651 (Guarda_Carga, Merchant 2): sem eco, sinal 412 NÃO recebido, SendItem []; Carry[0] = 413; banco depois do relog: carry [0=413 1=401 2=406 3=4130 4=4144], baú []; esperado: nada move |
| CG-11 | Depósito e retirada longe de qualquer NPC | borda | ✅ |  | 2026-12-05: (18:42 UTC) 2026-12-05T18:42:15.348Z: em (2060,2140) sem NPC na visão []: Deposit 500 ecoado (UpdateCargoCoin [500]), Withdraw 200 ecoado (UpdateCargoCoin [300]); gold 700; banco depois do relog: gold 700, baú 300 (esperado 700 e 300) |
| SH-01 | Compra com CityTax 10, sem guilda | feliz | ⏸️ |  | 2026-12-05: (18:47 UTC) pré-condição inalcançável: guild_zone de Armia tem CityTax 0 (sem guilda dona; o /guildtax exige o líder da guilda dona e guild_zone só é lida no boot); além disso o port não aplica imposto na loja de NPC (divergência documentada em w2pp-OpenWYD#469) |
| SH-02 | Compra de membro da guilda dona da cidade | feliz | ⏸️ |  | 2026-12-05: (18:47 UTC) pré-condição inalcançável: nenhuma guilda é dona de Armia (guild_zone.charge_guild 0; o dono só muda na guerra de cidades e é lido no boot) |
| SH-03 | Gold = preço − 1 | controle | ✅ |  | 2026-12-05: (18:42 UTC) 2026-12-05T18:42:37.418Z: gold 1499, comprou o 410 (Price 1500) na Aki: gold 1499, Carry[4] vazio; textos [Não possui gold suficiente.]; notices []; frames [MessagePanel] |
| SH-04 | Compra para slot ocupado | controle | ✅ |  | 2026-12-05: (18:43 UTC) 2026-12-05T18:43:00.474Z: comprou o 410 para o Carry[5] ocupado (413): gold 100000 → 100000, Carry[5] = 413, sem eco, SendItem [1:5=413] (o legado reenvia o slot, _MSG_Buy.cpp:159-162) |
| SH-05 | Compra de NPC com Merchant ≠ 1 | controle | ✅ |  | 2026-12-05: (18:43 UTC) 2026-12-05T18:43:38.228Z: MSG_Buy no Guarda_Carga 1651 (Merchant 2), slot 0 da lista: gold 100000 → 100000, Carry[4] vazio; textos [Pode comprar itens apenas do mercador.]; notices []; frames [MessagePanel] |
| SH-06 | Compra e venda com troca aberta | controle | ✅ | [#486](https://github.com/Jean1dev/w2pp-OpenWYD/issues/486) | 2026-12-05: (18:44 UTC) 2026-12-05T18:44:18.636Z: bot0mscz32a6 abriu a troca com bot0jp8c2n1z (repassada) e comprou o 410 na Aki: gold 100000 → 98500, Carry[5] 410, sem QuitTrade; reabriu a troca (repassada) e vendeu a 850 do Carry[3]: gold 98500 → 105166, Carry[3] vazio, sem QuitTrade. Esperado: as duas recusadas (RemoveTrade, _MSG_Buy.cpp:32-43, _MSG_Sell.cpp:32-37) (2026-12-10: reteste após mudanças no servidor: passa) |
| SH-07 | Venda de item de Price 40.000 | feliz | ✅ |  | 2026-12-05: (18:44 UTC) 2026-12-05T18:44:44.294Z: vendeu o 850 (Price 40000) na Aki com CityTax 0 em guild_zone: ganhou 6666 (gold 0 → 6666), esperado 6666; Carry[0] vazio; banco depois do relog gold 6666, carry [1=401 2=406 3=4130 4=4144]. Com a taxa 10 do roteiro o legado pagaria 5999; a taxa não é semeável (guild_zone só é lida no boot) e o port não aplica imposto na loja (w2pp-OpenWYD#469) |
| SH-08 | Venda de item de Price 100.000 | feliz | ✅ |  | 2026-12-05: (18:45 UTC) 2026-12-05T18:45:18.850Z: vendeu o 1161 (Price 100000) na Aki com CityTax 0 em guild_zone: ganhou 12500 (gold 0 → 12500), esperado 12500; Carry[0] vazio; banco depois do relog gold 12500, carry [1=401 2=406 3=4130 4=4144]. Com a taxa 10 do roteiro o legado pagaria 11250; a taxa não é semeável (guild_zone só é lida no boot) e o port não aplica imposto na loja (w2pp-OpenWYD#469) |
| SH-09 | Venda de poção (Vol 1) | controle | ✅ | [~~#542~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/542) corrigida no #548 | 2026-12-05: (18:45 UTC) 2026-12-05T18:45:53.080Z: vendeu a Poção de Cura (400, EF_VOLATILE 1) na Aki: gold 0 → 37, Carry[0] vazio; textos []; notices []; frames [Sell,SendItem,UpdateEtc]; banco depois do relog carry [1=401 2=406 3=4130 4=4144]; esperado "Poções não podem ser vendidas." e nada muda (2026-12-12/13 (deploy 484ca66): continua vendendo: a recusa do #510 lê itemAbility(efVolatile), mas o EF_VOLATILE não está no efName do catálogo e a leitura dá 0 (finding 081); reports/2026-12-12T23-52-05-754Z-quest-22) | (2026-12-15 00:11 UTC (deploy 3aa2300, #548): passa: "Poções não podem ser vendidas.", gold 0 → 0, a poção fica no Carry[0] e no banco depois do relog) |
| SH-10 | Venda que passa de 2G | borda | ✅ | [~~#468~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468) decidida no #551 (quirk 16); informativo | Informativo desde 2026-12-15: pela decisão do dono no registro de quirks (#551, item 16), a venda sem teto de 2G é o comportamento aceito do port. Antes: 2026-12-05: (18:46 UTC) 2026-12-05T18:46:26.045Z: gold 1999999000, vendeu a Faca Quimérica (835, rende 5000 com CityTax 0): gold 2000004000, Carry[0] vazio, textos []; banco depois do relog gold 2000004000; esperado 2000000000 (satura em 2G, _MSG_Sell.cpp:216-219; quirk listado em w2pp-OpenWYD#468) |
| SH-11 | Venda de item equipado | borda | ✅ | [#486](https://github.com/Jean1dev/w2pp-OpenWYD/issues/486) | 2026-12-05: (18:46 UTC) 2026-12-05T18:46:57.641Z: MSG_Sell MyType 0 (Equip) MyPos 1 com o Elmo de Aço (1161) na Aki: ganhou 0 (gold 0 → 0), esperado 12500; Equip[1] 1161; frames []; banco depois do relog gold 0, equip [0=1 1=1161] (2026-12-10: reteste após mudanças no servidor: passa) |
| SH-12 | CityTax 30: compra sem imposto, venda com −30% | borda | ⏸️ |  | 2026-12-05: (18:47 UTC) pré-condição inalcançável: guild_zone de Armia tem CityTax 0; o /guildtax 30 exige o líder da guilda dona da cidade e não há dono (quirk da assimetria listado em w2pp-OpenWYD#468; o port não aplica imposto na loja, w2pp-OpenWYD#469) |
| SH-13 | Medalha da Guilda (508) sem GuildLevel | controle | ⏸️ |  | 2026-12-05: (18:47 UTC) nenhum mercador vende o 508: a sondagem de 2026-12-05 das lojas de todos os Merchant 1 de Armia e os arquivos Release/TMsrv/run/npc (nenhum Carry com 508/509/446/526–531) não têm o item; sem loja não há MSG_Buy para conferir a mensagem 114 (_MSG_Buy.cpp:179-184) |

<a id="23"></a>
## 23 — Morte, Hold e PK

[Casos de uso](23-morte-hold-pk.md) · `npm run quest -- 23`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| MO-01 | Mortal 34 morre para mob | borda | ✅ | [#492](https://github.com/Jean1dev/w2pp-OpenWYD/issues/492) | 2026-12-05: (23:38 UTC) morto pelo ChaosOrc fora de Armia: EXP 180000 → 180000 (certo), mas sem "Abaixo de nível 20 não há perda de EXP." (finding 055) (2026-12-10: reteste após mudanças no servidor: passa) |
| MO-02 | Mortal 35 morre para mob | feliz | ✅ |  | 2026-12-05: (23:39 UTC) EXP 200000 → 196030 (−3970 = 5·17472/22) e "Voce perdeu 3970…"; o port desconta do Exp em vez do Hold (DEADPOINT sem Hold, divergência intencional do w2pp-OpenWYD#469, sem issue) |
| MO-03 | Mortal 60 morto por jogador no campo | feliz | ✅ |  | 2026-12-05: (23:40 UTC) A em (2171,2100), B em (2172,2100): EXP de B 1160000 → 1158405 (−1595 = (5·67035/35)/6); Hold → Exp como no MO-02 (#469) |
| MO-04 | Morte na arena de Armia | controle | ✅ |  | 2026-12-05: (23:40 UTC) "Na arena não há perda de EXP", EXP igual, CurKill/TotKill de A 0/0 → 1/1 (MobName[13..15]) |
| MO-05 | Hold > 0 abate a EXP dos kills | feliz | ⏸️ |  | 2026-12-06: (01:15 UTC) o port não tem extra.Hold (DEADPOINT sem Hold, divergência intencional do w2pp-OpenWYD#469); sem issue |
| MO-06 | Restart com cidade Azran | feliz | ✅ |  | 2026-12-06: (01:12 UTC) HP 2 em (2502,1717), spawn de Azran; o bot não morreu para os Orc Arqueiro em 90 s e o Restart foi dado vivo (o servidor não exige a morte) |
| MO-07 | Restart de Mortal 20 com cidade Erion | borda | ✅ | [#493](https://github.com/Jean1dev/w2pp-OpenWYD/issues/493) | 2026-12-05: (23:44 UTC) HP 2 em (2453,2002), Erion; esperado o ponto de novato de Armia (2109..2113, 2039..2043) (finding 056) (2026-12-10: reteste após mudanças no servidor: passa) |
| MO-08 | 753 com 1 carga, duas mortes | borda | ✅ | [#492](https://github.com/Jean1dev/w2pp-OpenWYD/issues/492) | 2026-12-05: (23:45 UTC) 753 +1 → +1 → +1 (banco [[43,1]]); esperado +0 e depois vazio (finding 055) (2026-12-10: reteste após mudanças no servidor: passa) |
| MO-09 | Morte na arena de guerra de guilda | borda | ⏸️ |  | 2026-12-06: (01:15 UTC) a WarArea (x 141–238, y 149–230) só se alcança pelo teleporte da guerra de guildas; sem caminho para o bot |
| PK-01 | Neutro mata neutro no campo | feliz | ✅ |  | 2026-12-05: (23:34 UTC) CP de A 75 → 66 e "Pontos Caos atual: -9 (-9)" (texto do Go; legado "Seu ponto caos é -9 (Menos_9)") |
| PK-02 | Vítima com capa 548 | borda | ✅ | [#494](https://github.com/Jean1dev/w2pp-OpenWYD/issues/494) | 2026-12-05: (23:46 UTC) CP de A 75 → 66 (−9); esperado 48 (−27, ×3 depois do teto, ver #468) (finding 057) (2026-12-10: reteste após mudanças no servidor: passa) |
| PK-03 | Vítima Guilty (PK 60) | controle | ✅ |  | 2026-12-05: (23:47 UTC) CP de A fica 75, sem aviso; CP de B 60 → 61 |
| PK-04 | Vítima com PK 75 | controle | ✅ |  | 2026-12-05: (23:48 UTC) CP de B continua 75 (A 75 → 66) |
| PK-05 | Regeneração de PK (/gm tick regen) | feliz | ✅ | [#470](https://github.com/Jean1dev/w2pp-OpenWYD/pull/470) | 2026-12-07: (reteste depois do deploy de #469–#472 e #476, 2026-12-06 12:51 UTC) 2026-12-07T10:41:49.885Z: esperado (legado, Server.cpp:4872-4881): PK 70 → 71 e "_DD_PKPointPlus" (-4, Mais_1) depois de 1 passo horário (/gm tick regen 1). Visto: {"cp71":true,"avisoMais1":true,"respostaGm":true}, banco 71, textos ["Pontos Caos atual: -4 (+1)","tick regen 1: pk 70->71 racao - hpmontaria - incubacao -"] |
| PK-06 | Reinos opostos (Clan 7 × 8) | feliz | ✅ | [~~#494~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/494) corrigida no #506 | 2026-12-05: (23:49 UTC) vítima Clan 8 PK 50: CP de A 75 → 69 (−6, regra de campo); esperado 68 (−7) (finding 057) (2026-12-12/13 (deploy 484ca66): passa: CP 75 → 68 (−7); reports/2026-12-13T00-02-49-747Z-quest-23) |
| XP-03 | Mortal 60 × Troll 40 | borda | ✅ |  | 2026-12-06: (01:12 UTC) 708 de EXP = 34% (com 67% seriam 1394) |
| XP-04 | Mortal 48 (exibe 49) × Meio Orc 32 | borda | ✅ |  | 2026-12-06: (01:12 UTC) 978 de EXP = 67% (com a penalidade dura seriam 467) |
| XP-05 | Arch 354 sem a 355 | controle | ✅ |  | 2026-12-06: (01:13 UTC) ChaosOrc 290 deu 0 de EXP |
| XP-06 | Celestial 39 sem Lv40 | controle | ✅ |  | 2026-12-06: (01:14 UTC) ChaosOrc 290 deu 0 de EXP |
| XP-07 | Mortal 1 × Gremlin 4 | borda | ✅ |  | 2026-12-05: (23:35 UTC) 274 de EXP = 200% (com 250% seriam 342) |

<a id="24"></a>
## 24 — Grupo e EXP compartilhada

[Casos de uso](24-grupo-exp.md) · `npm run quest -- 24`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| PT-01 | Líder nível 50 convida alvo nível 60 e ele aceita | feliz | ✅ |  | 2026-12-05: (18:34 UTC, main f0f79bf7) convite repassado, o líder recebe a linha CNFAddParty de 1 membro e o membro recebe a do líder |
| PT-02 | Mortal 10 convida Celestial 11 (210) e Celestial 10 (209) | borda | ✅ | [~~#543~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/543) corrigida no #548 | 2026-12-05: (18:34 UTC) o Celestial 11 foi repassado e entrou no grupo, sem o texto 215 (no legado, 210 ≥ 10+200 recusa); o Celestial 10 entra, como esperado. O PARTY_DIF 100 (#469) não decide o caso (2026-12-12/13 (deploy 484ca66): a regra do MAX_CLEVEL do #504 está certa, mas o partyDif do Go é 100 e o legado usa 200: agora o servidor recusa o grupo que o legado aceita (finding 082); reports/2026-12-13T00-17-11-963Z-quest-24) | (2026-12-15 00:06 UTC (deploy 3aa2300, #548): passa: o Celestial 11 (210) é recusado com o texto 215 e o Celestial 10 (209) entra) |
| PT-03 | Mortal 1 convida Mortal 250 | borda | ✅ |  | 2026-12-05: (18:35 UTC) aceito: mesmo ClassMaster |
| PT-04 | Grupo com 12 membros convida o 13º | borda | ✅ | [#488](https://github.com/Jean1dev/w2pp-OpenWYD/issues/488) | 2026-12-05: (23:24 UTC) os 12 entraram e o 13º não entra, como esperado, mas sem "O grupo está cheio." (texto 122) (2026-12-10: reteste após mudanças no servidor: passa) |
| PT-05 | Convidar quem já está em grupo e quem está offline | controle | ✅ | [#488](https://github.com/Jean1dev/w2pp-OpenWYD/issues/488) | 2026-12-05: (18:35 UTC) o membro de outro grupo não é repassado, como esperado, mas nenhum dos dois convites recebe texto (no legado, 119 "já é membro de um grupo" e 91 "não está conectado") (2026-12-10: reteste após mudanças no servidor: passa) |
| PT-06 | Grupo de 2 Mortais perto: A mata, B ganha EXP pelo próprio nível | feliz | ✅ | [#489](https://github.com/Jean1dev/w2pp-OpenWYD/issues/489) | 2026-12-05: (23:24 UTC) 3 Porcos com B a 1–4 tiles: A +1164 em cada um e B +0 (no legado, B ganharia +1026 com as flags do port e o Kefra vivo). O UNK_3 = ClassMaster não restringe nada: os tiers 1..5 cabem em ≤ MAX_PARTY (2026-12-10: reteste após mudanças no servidor: passa) |
| PT-07 | Membro fora do HALFGRID não ganha EXP | controle | ✅ |  | 2026-12-05: (23:25 UTC) B a 35–42 tiles: +0 nos 3 kills, e A ganha +1164 em cada um. Passa também porque o Go não reparte a EXP ([#489](https://github.com/Jean1dev/w2pp-OpenWYD/issues/489)) |
| PT-08 | Líder Celestial 10 e Mortal na borda de 200 (convite +199, aceite +200) | borda | ✅ | [~~#543~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/543) corrigida no #548 | 2026-12-05: (18:36 UTC) o Mortal 9 foi repassado e entrou no grupo (no legado, o aceite recusa porque 9 < 210−200, com o texto 215); o Mortal 10 entra, como esperado (2026-12-12/13 (deploy 484ca66): a regra do MAX_CLEVEL do #504 está certa, mas o partyDif do Go é 100 e o legado usa 200: agora o servidor recusa o grupo que o legado aceita (finding 082); reports/2026-12-13T00-17-11-963Z-quest-24) | (2026-12-15 00:07 UTC (deploy 3aa2300, #548): passa: o Mortal 9 é repassado e o aceite recusa com o texto 215; o Mortal 10 entra) |

<a id="25"></a>
## 25 — Pergaminho da Água M

[Casos de uso](25-pergaminho-agua-m.md) · `npm run quest -- 25`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| AQ-01 | Líder solo entra na sala 1 | feliz | ✅ |  | 2026-12-05: (14:51 UTC) UseItem 777 em (1965,1773) → teleporte para (1250,3682); StartTime 60; 25 Elfo_Negro_ na sala; SendItem [0:0], pergaminho consumido |
| AQ-02 | Membro não-líder usa o pergaminho | controle | ✅ | [#474](https://github.com/Jean1dev/w2pp-OpenWYD/issues/474) | 2026-12-05: (14:52 UTC) grupo formado; membro na entrada: sem teleporte, SendItem [0:777], item mantido, mas veio `MessageChat` "Somente o líder do grupo pode usar o pergaminho." em vez de "Uso restrito ao líder do grupo." (MessagePanel) (2026-12-10: reteste após mudanças no servidor: passa) |
| AQ-03 | Sala ocupada por outro jogador | borda | ✅ | [#474](https://github.com/Jean1dev/w2pp-OpenWYD/issues/474) | 2026-12-05: (14:52 UTC) A na sala 3; B usa o 779 da entrada: sem teleporte, item mantido, mas veio `MessageChat` "<A> e mais 0 jogador(es) estão nesta sala." em vez de "Outros jogadores já estão realizando esta quest." (o texto do legado não tem o nome) (2026-12-10: reteste após mudanças no servidor: passa) |
| AQ-04 | Longe da entrada e das salas | controle | ✅ | [#474](https://github.com/Jean1dev/w2pp-OpenWYD/issues/474) | 2026-12-05: (14:51 UTC) 777 em Armia (2088,2098): sem teleporte, SendItem [0:777], mas veio `MessageBoxOk` código 39 em vez de "Não está disponível nesta área." (2026-12-10: reteste após mudanças no servidor: passa) |
| AQ-05 | Limpar a sala reduz o timer | feliz | ✅ |  | 2026-12-05: (18:22 UTC) nível 399 com Hrotti(Anct) +9 (dano 3836): 25/25 Elfo_Negro_ mortos em 103 s; StartTime 8 (≤ 30) e o 778 (LV2) no inventário. Só cabe no timer de 120 s do Go (#473); nos 60 s do legado o bot solo não limparia |
| AQ-06 | Fim do timer devolve para (1965,1769) | feliz | ✅ | [#473](https://github.com/Jean1dev/w2pp-OpenWYD/issues/473) | 2026-12-05: (14:53 UTC) entrou às 14:53:19 com StartTime 60; devolvido para (1965,1769) às 14:55:19, 119,9 s depois (legado: 60 s) (2026-12-10: reteste após mudanças no servidor: passa) |
| AQ-07 | Pergaminho da sala central (Vol 29) na entrada | borda | ⏸️ |  | 2026-12-05: nenhum item da ItemList.csv tem Vol 29/139/169 (777–784 = Vol 21–28, 785 Evocação = Vol 30): o ramo não é alcançável. O Go recusa igual (water.go:46) |
| AQ-08 | Portal da entrada sem pergaminho | borda | ✅ | [#475](https://github.com/Jean1dev/w2pp-OpenWYD/issues/475) | 2026-12-05: (14:51 UTC) ReqTeleport em (1965,1773): sem teleporte e sem texto (legado: "Requer o uso do Pergaminho da Água para entrar na Zona Elemental."). A issue pedia "na sala", mas o legado só responde no quadrado da entrada (2026-12-10: reteste após mudanças no servidor: passa) |
| AQ-09 | Evocação: distribuição do chefe em 20 usos | borda | ✅ |  | 2026-12-05: (18:49–19:09 UTC) 20 Evocações da entrada: gerador 18=12, 19=5, 20=0, 21=3, todos classificados; p-valores binomiais 0,113/0,086/0,243/0,032 (≥ 1%); StartTime 30 em todos. A volta veio ~57 s depois de cada uso (legado: 30 s, ver #473) |

<a id="28"></a>
## 28 — Teleportes e itens de uso

[Casos de uso](28-teleportes-itens-uso.md) · `npm run quest -- 28`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| TP-01 | Teleporte de Armia para Noatum cobra 700 | feliz | ✅ |  | 2026-12-05: (15:00 UTC) 2026-12-05T15:00:12.554Z: em (2117,2101) teleportou para (1046,1726), gold 1000→300; gold no banco 300 |
| TP-02 | Teleporte com 699 de gold | borda | ✅ |  | 2026-12-05: (15:00 UTC) 2026-12-05T15:00:38.365Z: em (2117,2101) sem teleporte, gold 699, "Não possui gold suficiente." |
| TP-03 | Clan dono da zona 4 teleporta de graça | controle | ✅ | [#477](https://github.com/Jean1dev/w2pp-OpenWYD/issues/477) | 2026-12-05: (15:00 UTC) guild_zone 4 clan 0 = clan do personagem, gold 0; 2026-12-05T15:00:54.392Z: em (2117,2101) sem teleporte, gold 0, "Não possui gold suficiente." (2026-12-10: reteste após mudanças no servidor: passa) |
| TP-04 | Pergaminho do Retorno no campo | feliz | ✅ |  | 2026-12-05: (15:01 UTC) 2026-12-05T15:01:34.752Z: em (2200,2110) teleportou para (2098,2096), gold 1000, SendItem Carry[10] 410×2; banco depois do relog Carry[10] 3→410×2 |
| TP-05 | Pergaminho do Portal leva ao ponto salvo na cidade | feliz | ✅ |  | 2026-12-05: (15:02 UTC) 2026-12-05T15:02:25.024Z: em (2200,2110) teleportou para (2458,2004), gold 1000, SendItem Carry[10] 3430×2; banco depois do relog Carry[10] 3→3430×2 |
| TP-06 | Pergaminho do Portal em mapa com atributo 4 | controle | ✅ | [#484](https://github.com/Jean1dev/w2pp-OpenWYD/issues/484) | 2026-12-05: (18:47 UTC) 2026-12-05T18:47:54.542Z: em (2624,1724) teleportou para (2458,2004), gold 1000, SendItem Carry[10] 3430×2; banco depois do relog Carry[10] 3→3430×2 (2026-12-10: reteste após mudanças no servidor: passa) |
| TP-07 | Portal do Vale sem a Fada do Vale | controle | ✅ |  | 2026-12-05: (15:11 UTC) Equip[13] vazio; 2026-12-05T15:11:06.310Z: em (2548,1740) sem teleporte, gold 1000 |
| TP-08 | Pergaminho do Portal com o ponto salvo no Pesadelo (9,1) | borda | ✅ |  | 2026-12-05: (15:11 UTC) 2026-12-05T15:11:44.651Z: em (2200,2110) sem teleporte, gold 1000, MessageBoxOk [39], SendItem Carry[10] 3430×3; banco depois do relog Carry[10] 3→3430×3 |
| UI-01 | Poção com HP abaixo do máximo | feliz | ✅ |  | 2026-12-05: (15:12 UTC) 2026-12-05T15:12:04.540Z: HP 131/2100 → 631 em 6 s; SetHpMp hp 131 req 631 (esperado ReqHp ≥ 631); banco Carry[10] 3→404×2 |
| UI-02 | Poção com quantidade 1 | borda | ✅ |  | 2026-12-05: (15:12 UTC) 2026-12-05T15:12:27.418Z: em (2094,2106) sem teleporte, gold 1000, SendItem Carry[10] 0×0; banco depois do relog Carry[10] 1→vazio |
| UI-03 | Dividir uma pilha de 10 em 7 e 3 | feliz | ✅ |  | 2026-12-05: (15:12 UTC) 2026-12-05T15:12:47.243Z: MSG_SplitItem(Carry[10] 413×10, 3); SendItem [4:413×3 10:413×7]; banco depois do relog Carry[4] 413×3, Carry[10] 413×7 |
| UI-04 | Pílula Orc do chão com a flag já usada | borda | ⏸️ |  | 2026-12-05: (15:13 UTC) 2026-12-05T15:13:06.736Z: pilula_orc 1, SkillBonus 156; largou e pegou a 470 (id —, sem CNFGetItem), "Você já completou esta Quest."; SkillBonus 156 (+9 seria 165), depois do relog 156, flag 1 (2026-12-10: o servidor recusa largar a 470, decisão do dono em w2pp-OpenWYD#487: sem itens largados no chão; o caso precisa ser reescrito) |
| UI-05 | Poeira de Fada ×20 abaixo do cap e no cap | feliz | ✅ |  | 2026-12-05: (15:13 UTC) 2026-12-05T15:13:51.968Z: nível 100 + 20 poeiras → 101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120; banco nível 120 (esperado 120), Carry[10] vazio; no cap: nível 399 → 399, banco nível 399, Carry[10] 2→414×1 |
| UI-06 | Gema Estelar em mapa com atributo 4 | controle | ✅ |  | 2026-12-05: (18:48 UTC) 2026-12-05T18:48:47.504Z: em (2624,1724) sem teleporte, gold 1000, MessageBoxOk [39], SendItem Carry[10] 700×2; banco depois do relog Carry[10] 2→700×2; ponto salvo no banco (2458,2004) (semeado (2458,2004)) |
| UI-07 | Barra de Prata 100Mi com gold 0 | feliz | ✅ |  | 2026-12-05: (15:23 UTC) 2026-12-05T15:23:04.768Z: em (2092,2103) sem teleporte, gold 0→100000000, SendItem Carry[10] 0×0; banco gold 100000000, Carry[10] vazio |
| UI-08 | Barra de 1Bi com 1,5Bi de gold | borda | ✅ |  | 2026-12-05: (15:23 UTC) 2026-12-05T15:23:24.737Z: em (2087,2094) sem teleporte, gold 1500000000, MessageBoxOk [14], SendItem Carry[10] 4011×1; recusou; banco gold 1500000000, Carry[10] 4011×1 |
| UI-09 | Pergaminho do Vale do Deserto | feliz | ✅ | [~~#478~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/478) corrigida no #541 | 2026-12-05: (15:23 UTC) 2026-12-05T15:23:45.338Z: em (2098,2105) sem teleporte, gold 1000, MessageBoxOk [39], SendItem Carry[10] 3221×1; banco depois do relog Carry[10] 1→3221×1 (2026-12-10: reteste após mudanças no servidor: passa) (2026-12-12/13 (deploy 484ca66): passa com a fala do legado; reports/2026-12-12T22-17-40-325Z-quest-28) |
| UI-10 | Pergaminho do Vale Congelado | feliz | ✅ | [~~#478~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/478) corrigida no #541 | 2026-12-05: (15:24 UTC) 2026-12-05T15:24:05.776Z: em (2090,2104) sem teleporte, gold 1000, MessageBoxOk [39], SendItem Carry[10] 4149×1; banco depois do relog Carry[10] 1→4149×1 (2026-12-10: reteste após mudanças no servidor: passa) (2026-12-12/13 (deploy 484ca66): passa com a fala do legado; reports/2026-12-12T22-17-40-325Z-quest-28) |
| UI-11 | Fama da Guild sem ser líder | controle | ✅ | [~~#478~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/478) corrigida no #541 | 2026-12-05: (15:24 UTC) recusa passa; o texto do legado falta (#478). 2026-12-05T15:24:26.278Z: em (2100,2106) sem teleporte, gold 1000, MessageBoxOk [39], SendItem Carry[10] 3220×1; banco depois do relog Carry[10] 1→3220×1; sem o texto do legado ("Uso permitido somente ao líder da Guild") (2026-12-12/13 (deploy 484ca66): passa com a fala do legado; reports/2026-12-12T22-17-40-325Z-quest-28) |
| UI-12 | Selo das Almas num Celestial (não Sub) | controle | ✅ | [#479](https://github.com/Jean1dev/w2pp-OpenWYD/issues/479) | 2026-12-05: (15:24 UTC) 2026-12-05T15:24:46.749Z: em (2089,2102) sem teleporte, gold 1000, MessageBoxOk [39], SendItem Carry[10] 3443×1; banco depois do relog Carry[10] 1→3443×1 (2026-12-10: reteste após mudanças no servidor: passa) |
| UI-13 | Panqueca de 7 dias vence em 8 | borda | ✅ |  | 2026-12-05: (15:25 UTC) 2026-12-05T15:25:06.773Z: em (2096,2097) sem teleporte, gold 1000, SendItem Carry[10] 0×0; affect 34 no cliente: sim; banco depois do relog: DivineEnd 2026-12-13T15:25:06.000Z (esperado 2026-12-13T15:25:06.000Z), Carry[10] vazio |
| UI-14 | Chocolate com os 32 slots de affect ocupados | borda | ✅ |  | 2026-12-05: (15:25 UTC) 2026-12-05T15:25:32.182Z: em (2100,2104) sem teleporte, gold 1000, MessageBoxOk [16], SendItem Carry[10] 1739×3; 32 affects no cliente antes; sessão sobreviveu e o relog entrou; recusou (pilha 3); 32 affects no banco |
| UI-15 | Contrato de outro reino | controle | ✅ | [#479](https://github.com/Jean1dev/w2pp-OpenWYD/issues/479) | 2026-12-05: (15:25 UTC) 2026-12-05T15:25:53.006Z: em (2091,2106) sem teleporte, gold 1000, MessageBoxOk [39], SendItem Carry[10] 436×1; banco depois do relog Carry[10] 1→436×1 (2026-12-10: reteste após mudanças no servidor: passa) |
| UI-16 | Pedido de Caça 3432 (WarpID 1) | feliz | ✅ |  | 2026-12-05: (15:26 UTC) 2026-12-05T15:26:13.436Z: em (2092,2098) teleportou para (2370,2106), gold 1000, SendItem Carry[10] 3432×2; banco depois do relog Carry[10] 3→3432×2 |
| UI-17 | Fogos de artifício | feliz | ✅ | [#479](https://github.com/Jean1dev/w2pp-OpenWYD/issues/479) | 2026-12-05: (15:26 UTC) 2026-12-05T15:26:33.774Z: em (2096,2095) sem teleporte, gold 1000, MessageBoxOk [39], SendItem Carry[10] 1728×10; banco depois do relog Carry[10] 10→1728×10 (2026-12-10: reteste após mudanças no servidor: passa) |

<a id="30"></a>
## 30 — Autovenda e itens no chão

[Casos de uso](30-autovenda-itens-chao.md) · `npm run quest -- 30`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| AT-01 | Loja aberta em Armia com o Tax da vila | feliz | ✅ |  | 2026-12-05: (18:33 UTC) loja aberta em (2098,2104), Tax 5, slot 0 = 1101 a 1000, com pose de loja. O legado sem NewbieEventServer recusaria; o port abre sempre (divergência documentada no #469) |
| AT-02 | Vendedor fora da cidade | controle | ✅ | [#491](https://github.com/Jean1dev/w2pp-OpenWYD/issues/491) | 2026-12-05: (23:26 UTC) em (2095,2172) sem loja, mas só MessageBoxOk 42, sem "Apenas na cidade." (2026-12-10: reteste após mudanças no servidor: passa) |
| AT-03 | Item EF_NOTRADE não vai à loja | controle | ✅ | [#490](https://github.com/Jean1dev/w2pp-OpenWYD/issues/490) | 2026-12-05: (23:26 UTC) 1101 com EF_NOTRADE 1: a loja abriu com o item, sem mensagem; esperado "Este item não pode ser movimentado." e sem loja (2026-12-10: reteste após mudanças no servidor: passa) |
| AT-04 | Preço acima do teto (2.000.000.000) | borda | ✅ |  | 2026-12-05: (23:26 UTC) sem loja e sem mensagem |
| AT-05 | Item declarado diferente do baú | borda | ✅ |  | 2026-12-05: (23:26 UTC) declara 1102 com 1101 no baú: sem loja e sem mensagem |
| AT-06 | Compra: item ao comprador, gold ao baú menos o imposto | feliz | ✅ |  | 2026-12-05: (23:26 UTC) compra de 200000: comprador 1000000 → 800000 com 1101 no Carry[4]; UpdateCargoCoin 190000 (imposto 10000); banco igual depois do logout. Obs.: o vendedor recebeu MessageBoxOk 46 em vez de "O item foi vendido." (#491) |
| AT-07 | Compra com Price ou Tax adulterados | controle | ✅ |  | 2026-12-05: (23:27 UTC) ReqBuy com 199999 e com Tax 0: sem transferência; baú do vendedor intacto |
| AT-08 | Baú do vendedor passaria de 2 bilhões | borda | ✅ | [#491](https://github.com/Jean1dev/w2pp-OpenWYD/issues/491) | 2026-12-05: (23:28 UTC) baú 1999999500 + 1000: sem transferência, mas só MessageBoxOk 44, sem o texto do legado (2026-12-10: reteste após mudanças no servidor: passa) |
| AT-09 | Inventário do comprador cheio | borda | ✅ | [#491](https://github.com/Jean1dev/w2pp-OpenWYD/issues/491); texto: [~~#553~~](https://github.com/Jean1dev/w2pp-OpenWYD/pull/553) | 2026-12-18: (12:20 UTC, `a9bcdede`, com o #553) 30 slots ocupados: sem transferência, gold do comprador igual, e agora com o texto do legado "Não há espaço no inventário para realizar transações.". Antes: 2026-12-05: (23:28 UTC) 30 slots ocupados: sem transferência, mas só MessageBoxOk 45, sem o texto. (No legado a mensagem nunca sai por bug do laço; o Go acerta em recusar) (2026-12-10: reteste após mudanças no servidor: passa) |
| AT-10 | Em autovenda não larga nem vende do baú | controle | ✅ | [#491](https://github.com/Jean1dev/w2pp-OpenWYD/issues/491) | 2026-12-05: (23:29 UTC) DropItem: item fica, só MessageBoxOk 10; Sell do baú: nada; sem "Não é possiível durante a auto venda." (2026-12-10: reteste após mudanças no servidor: passa) |
| AT-11 | Retângulo sem loja dentro de Armia | borda | ✅ | [#491](https://github.com/Jean1dev/w2pp-OpenWYD/issues/491) | 2026-12-05: (23:29 UTC) em (2135,2148) sem loja, mas só MessageBoxOk 42, sem "Apenas na cidade." (2026-12-10: reteste após mudanças no servidor: passa) |
| CH-01 | DropItem não faz nada (isDropItem 0) | controle | ✅ | [#487](https://github.com/Jean1dev/w2pp-OpenWYD/issues/487) | 2026-12-05: (18:34 UTC) CNFDropItem e Carry[0] vazio depois do relog: o item foi para o chão. Esperado: nada (legado DropItem 0; decisão do dono na #33) (2026-12-10: reteste após mudanças no servidor: passa) |
| CH-02 | Outro jogador pega o item largado a ≤ 3 células | feliz | ⏸️ |  | 2026-12-05: descartado: o jogo não terá itens largados no chão (comentário do dono na #33); o CH-01 cobre a regra |
| CH-03 | GetItem a 4 células é recusado | borda | ⏸️ |  | 2026-12-05: descartado: sem itens largados no chão (#33) |
| CH-04 | Gold no chão com o bot perto de 2 bilhões | borda | ⏸️ |  | 2026-12-05: descartado: sem itens largados no chão (#33) |
| CH-05 | Medalha da Guilda não sai do inventário | controle | ✅ |  | 2026-12-05: (23:29 UTC) sem CNFDropItem, 508 no Carry[0] depois do relog (com DropItem 0 o legado também sai em silêncio) |

<a id="31"></a>
## 31 — Pesadelos

[Casos de uso](31-pesadelos.md) · `npm run quest -- 31`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| PS-01 | Mortal líder entra no Pesadelo N na janela | feliz | ✅ |  | 2026-12-06: (00:20 UTC) relógio real, servidor 20:02: teleporte para (1304,335), StartTime 238 (= 240 − passados), ticket consumido |
| PS-02 | Arch com o Pesadelo N | controle | ✅ | [#495](https://github.com/Jean1dev/w2pp-OpenWYD/issues/495) | 2026-12-05: (23:49 UTC) "Entrada permitida somente à Mortais" e item devolvido, mas num MessagePanel com HEADER.ID 1 (o cliente 7662 não mostra) (2026-12-10: reteste após mudanças no servidor: passa) |
| PS-03 | Mortal com o Pesadelo N fora da janela | controle | ✅ | [#495](https://github.com/Jean1dev/w2pp-OpenWYD/issues/495) | 2026-12-05: (23:49 UTC) minuto 49: "Horário não permitido." com HEADER.ID 1; item devolvido (2026-12-10: reteste após mudanças no servidor: passa) |
| PS-04 | Mortal com o Pesadelo N fora do bloco (19,15) | controle | ✅ | [#495](https://github.com/Jean1dev/w2pp-OpenWYD/issues/495) | 2026-12-05: (23:49 UTC) em Armia: "Não é possível usar este item aqui." (ID 1) em vez de "Não está disponível nesta área."; item devolvido (2026-12-10: reteste após mudanças no servidor: passa) |
| PS-05 | Membro não-líder usa o Pesadelo N | controle | ✅ | [#495](https://github.com/Jean1dev/w2pp-OpenWYD/issues/495) | 2026-12-05: (23:50 UTC) "Somente o líder do grupo pode usar este item." (ID 2) em vez de "Uso restrito ao líder do grupo."; item devolvido (2026-12-10: reteste após mudanças no servidor: passa) |
| PS-06 | Grupo Mortal com um Arch: o Arch fica | borda | ✅ |  | 2026-12-06: (00:20 UTC) líder usa 3324: líder em (1304,335) e o Mortal do grupo em (1303,334); o Arch não é teleportado |
| PS-07 | 4º grupo no mesmo ciclo do N | borda | ✅ | [~~#495~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/495) corrigida no #505 | 2026-12-06: (04:21 UTC, sozinho no ciclo) três líderes entram e o 4º fica com o 3324 (limite 3 ok), mas o texto é "Limite de entradas do Pesadelo atingido." (ID 4) em vez de "Há muitos jogadores." (2026-12-12/13 (deploy 484ca66): sozinho no ciclo (03:15 UTC): três grupos entram e o 4º recebe "Há muitos jogadores."; no lote o PS-06 ocupou uma vaga do ciclo; reports/2026-12-13T03-15-54-452Z-quest-31) |
| PS-08 | Arch entra no Pesadelo M na janela | feliz | ✅ |  | 2026-12-06: (00:25 UTC) servidor 25:02: teleporte para (1083,308), StartTime 238 |
| PS-09 | Celestial com NT 0 no Pesadelo A | controle | ✅ | [#495](https://github.com/Jean1dev/w2pp-OpenWYD/issues/495) | 2026-12-06: (00:30 UTC) "Saldo de entradas insuficiente; consulte /nt." (ID 1) em vez de "Entrada não permitida. Cheque sua quantidade de entradas com o comando /nt"; item devolvido (2026-12-10: reteste após mudanças no servidor: passa) |
| PS-10 | Celestial com NT 1 entra no Pesadelo A | feliz | ✅ |  | 2026-12-06: (00:30 UTC) /nt 1 → teleporte para (1204,152), StartTime 228 → /nt 0 |
| PS-11 | Escritura 5137 duas vezes seguidas | borda | ✅ |  | 2026-12-05: (23:50 UTC) /nt 0 → 13 → 26 em 2 s, escrituras consumidas |
| PS-12 | Minuto 19: mobs apagados e expulsão | feliz | ✅ |  | 2026-12-06: (00:59 UTC) entrou às 40:02; 20 mobs no minuto 4; às 59:00 expulso para (2454,2014) e RemoveMob dos 20 |
| PS-13 | Minuto 4: mobs gerados e StartTime 900 | feliz | ✅ |  | 2026-12-06: (01:04 UTC) entrou às 00:02; às 04:00 StartTime 900 e 20 mobs criados no mapa |

<a id="36"></a>
## 36 — GM e estado global

[Casos de uso](36-gm-estado-global.md) · `npm run quest -- 36`

| ID | Caso | Tipo | Resultado | Issue | Nota |
|---|---|---|---|---|---|
| RV-03a | `/kingdom` com Clan 7 | feliz | ✅ | [~~#538~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/538) corrigida no #541 | 2026-12-12: (1690,1618) |
| RV-03b | `/kingdom` com Clan 8 | feliz | ✅ | [~~#538~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/538) corrigida no #541 | 2026-12-12: (1690,1842) |
| RV-03c | `/king` com Clan 7 | feliz | ✅ | [~~#538~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/538) corrigida no #541 | 2026-12-12: (1748,1574) |
| RV-03d | `/king` com Clan 8 | feliz | ✅ | [~~#538~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/538) corrigida no #541 | 2026-12-12: (1748,1880) |
| MT-04 | Ovo no inventário não decai no passo horário | borda | ✅ |  | 2026-12-15: (11:02 UTC) `/gm tick regen 1`: Carry[20] INCUDELAY 2 → 2 (banco 2); o Equip[14] de controle 2 → 1 com "Período de incubação foi reduzido." |
| MT-20 | Adulta com ração 5 morre de fome | borda | ✅ |  | 2026-12-15: (10:53 UTC) Lobo nv 50: ração 5→0, HP 20000→0, "Sua montaria morreu de fome.", dano 647→122 (−525), corrida 6→4 |
| MT-21 | Cavalo com ração 30 perde 4 | borda | ✅ |  | 2026-12-15: (10:52 UTC) Cavalo_s/Sela_N: ração 30→26 (quirk 1 do registro da #468: −4 para toda montaria) |
| MT-26 | Recém-curada morre de novo | borda | ✅ |  | 2026-12-15: (10:53 UTC) cura no M._de_Montaria (HP 20, ração 5, −30.000 de gold) e o tick seguinte: ração 5→0, HP 20→0 (quirk 1) |
| TW-02 | `/torre` com a guerra aberta | controle | ✅ |  | 2026-12-15: (10:54 UTC) `/gm torre abrir` → `/torre` teleporta para (2508,1878) → `/gm torre fechar`; quirk 23 do registro: o Go teleporta sempre |
| TW-01 | Guilda domina a torre: fama +100 | feliz | ⏸️ |  | a posse da torre fica em memória sem comando para zerar; a guilda semeada não entra no cache (doc) |
| ZK-01 | Emblema_do_Dragão abre o portão principal | feliz | ✅ | [~~#557~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557) corrigida no #559 e [~~#561~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/561) no #562 | 2026-12-18: (13:02:50 UTC, tm-server `4c525cef`, boot com `castle gates locked count=9`) `UpdateItem(10027, 1)` com o Emblema_do_Dragão: eco, chave consumida e `StartTime` 300. Às 13:35 UTC (`92bf77e3`, com o #563), a abertura também gera os mobs do castelo (7 vistos na hora). Antes do #563, a quest abria sem mobs, porque os 48 geradores 6058–6105 ficavam fora do castelo e eram pulados. Antes, às 12:20 UTC (`a9bcdede`), o portão ficou mudo porque o `EF_KEYID` não era lido do catálogo. |
| ZK-02 | Segundo líder com a quest em curso | controle | ✅ |  | 2026-12-18: (13:37 UTC, `92bf77e3`) com a quest aberta pelo líder A, B usa o Emblema no portão: "Agora <A> e 0 estão progredindo na quest.", a chave fica e não há novo `StartTime`. O 0 é a contagem do legado (`CCastleZakum.cpp:111-127`). |
| ZK-03 | Portão sem a chave: `_NN_No_Key` | controle | ✅ | [~~#557~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557) corrigida no #559 e [~~#561~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/561) no #562 | 2026-12-18: (13:03:04 UTC, `4c525cef`) "Você não possui uma chave." com State 1 e com State 3; o portão não abre. |
| ZK-04 | Chave interna com EF_QUEST errado não abre | borda | ✅ | [~~#557~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557) corrigida no #559 e [~~#561~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/561) no #562 | 2026-12-18: (13:03:21 UTC, `4c525cef`) portão 758 com o Emblema_da_Fênix_LV1 de EF_QUEST 3: "Você não possui uma chave.", não abre e a chave fica. |
| ZK-05 | Fora do grupo, entrar numa sala: puxado de volta | controle | ✅ | [~~#558~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/558) corrigida no #559 | 2026-12-18: (13:05:11 UTC, `4c525cef`, com a quest do ZK-01 em curso) uma segunda conta, no conn 2, dá o passo para (2226,1230), na sala 2, e é puxada de volta para (2226,1240). O caso agora usa a segunda conta porque o `CastleQuestParty` guarda o conn do líder (o 1) e nunca é zerado, igual no legado (`CCastleZakum.cpp:179-183`). Às 13:03 UTC, rodado no conn 1 logo depois do ZK-01, o passo foi aceito. |
| ZK-06 | Grupo mata o boss | feliz | ❌ | [#564](https://github.com/Jean1dev/w2pp-OpenWYD/issues/564) | 2026-12-18: (13:43 UTC, `92bf77e3`) TK nível 299 com o Martelo_Kaumodaki(Anct) mata o `Zakum_Lord` na sala do trono em 28 golpes e recebe o Prize_0 5338, mas o aviso de área "<nome> derrotou Boss da Quest 2 Castelos.." não chega ([finding 096](../findings/096-zakum-boss-sem-aviso.md)). |
| ZK-07 | Fim do tempo da quest | feliz | ✅ |  | 2026-12-18: (13:54 UTC, `92bf77e3`) bot no saguão do castelo (2240,1266); 598 s depois de abrir a quest, é teleportado para fora (2098,2106) e o `/gm castle status` diz "castelo: livre". |
| ZK-08 | NPC do Zakum com ninguém na área | controle | ✅ |  | 2026-12-12: "Não há ninguém atacando o Castelo Zakum." |
| LH-01 | Retirado da Lan House no reset | borda | ✅ |  | 2026-12-15: (10:59 UTC) em (3640,3640); retirado para (2086,2098) 128 s depois, no reset de 10 min |
| CT-08 | Desafio no NPC da zona 4: recusado | controle | ✅ |  | 2026-12-15: (10:59 UTC) líder com 10M, `ChallangeConfirm(Cap.Mercenario#12253, 1.000.000)`: silêncio, gold e `guild_zone` iguais |
| KF-08 | (bloqueado) | — | ⏸️ |  | bot não dá o último hit no Kefra; aviso/fama/prêmio não implementados (quirk 14) |
| KF-09 | (bloqueado) | — | ⏸️ |  | bot não dá o último hit no Kefra |
| KF-10 | (bloqueado) | — | ⏸️ |  | descartado: exige reiniciar o servidor |
| KF-11 | (bloqueado) | — | ⏸️ |  | depende de terça 12:00; mover o relógio afeta todos |
| KF-12 | (bloqueado) | — | ⏸️ |  | depende de terça 12:00 |
| BD-01 | (bloqueado) | — | ⏸️ |  | bot não dá o último hit no Kefra |
| BD-02 | (bloqueado) | — | ⏸️ |  | descartado: o drop vai ao Carry no legado (#487) |
| CS-01 | (bloqueado) | — | ⏸️ |  | o cerco das 21h não existe no tmServer |
| CS-02 | (bloqueado) | — | ⏸️ |  | o cerco das 21h não existe no tmServer |
| CS-03 | (bloqueado) | — | ⏸️ |  | o cerco das 21h não existe no tmServer |
| CS-04 | (bloqueado) | — | ⏸️ |  | o cerco das 21h não existe no tmServer |
| CS-05 | (bloqueado) | — | ⏸️ |  | o cerco das 21h não existe no tmServer |
| CS-06 | (bloqueado) | — | ⏸️ |  | o cerco das 21h não existe no tmServer |
| CT-01 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| CT-02 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| CT-03 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| CT-04 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| CT-05 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| CT-06 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| CT-07 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| RV-01 | (bloqueado) | — | ⏸️ |  | RvR não portada |
| RV-02 | (bloqueado) | — | ⏸️ |  | RvR não portada (quirk 23) |
| RV-04 | (bloqueado) | — | ⏸️ |  | RvR não portada (quirk 25) |
| SO-01 | (bloqueado) | — | ⏸️ |  | exige um único jogador online |
| SO-02 | (bloqueado) | — | ⏸️ |  | exige um único jogador online |
| TX-01 | (bloqueado) | — | ⏸️ |  | exige guilda dona de zona (só com reinício) |
| TX-02 | (bloqueado) | — | ⏸️ |  | exige guilda dona de zona (só com reinício) |
| TX-03 | (bloqueado) | — | ⏸️ |  | exige guilda dona de zona (só com reinício) |
| TX-04 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| TX-05 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| TX-06 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |
| TX-07 | (bloqueado) | — | ⏸️ |  | WeekMode não portado; `guild_zone` só no boot |

## Issues

Os casos rodaram pela primeira vez em 2026-10-18 (w2pp-OpenWYD b392705): 95 ✅ 49 ❌ de 144. O reteste foi em 2026-10-19/22: depois do [#411](https://github.com/Jean1dev/w2pp-OpenWYD/pull/411) (2866b8c), 141 ✅ 3 ❌; depois do [#414](https://github.com/Jean1dev/w2pp-OpenWYD/pull/414) e do [#415](https://github.com/Jean1dev/w2pp-OpenWYD/pull/415) (deploy 55cbf4a3), 148 ✅ 2 ❌ 2 ⏸️ de 152 (oito casos novos da quest 14). Todas as issues estão em [Jean1dev/w2pp-OpenWYD](https://github.com/Jean1dev/w2pp-OpenWYD/issues).

### Abertas

| Issue | Tipo | O que falta ou está errado no Go | Casos | Finding |
|---|---|---|---|---|
| [~~#410~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410) corrigida no #426 | enhancement (reaberta depois do #415) | A Pedra Misteriosa 4148 já salva a coluna `class` (reteste de 2026-10-26, 12:53–12:54 UTC: SC-08/09 ✅). O caminho com o Kefra derrotado passa (reteste de 2026-12-04 com o `/gm kefra` do #451) | ✅ SC-14, SC-15 | [023](../findings/023-sub-celestial-ausente.md) |

**Kefra derrotado (SC-14/15):** o estado é global (`kefra_state`) e não se semeia pelo banco. Desde o [#451](https://github.com/Jean1dev/w2pp-OpenWYD/pull/451) o GM vira o estado em tempo de execução: `npm run gm:kefra -- derrotado`, rodar os casos e `npm run gm:kefra -- vivo` (exige a conta `WYD_ACCOUNT_GM` com `account.role` moderator). O `precheck` continua marcando ⏸️ quando o mundo não está no estado pedido.

### Corrigidas e verificadas no reteste

- No #411: #395 (NOV), #396 (QST-09), #397 (CV-10), #398 (MG), #399 (CR-06/11), #400 (CR-12), #401 (TM), #402 (TM-07), #403 (TM-08/09), #404 (PO), #405 (CD), #390 (AR-10/11), #406 (CE-01/03), #407 (CE-07/08/09), #408 (CL-05…08), #409 (CL-10). Findings 007–022.
- No #414: #413 (CE-04/05/06, finding 024).
- No #415: #412 (TM-07, acentos em cp1252) e, da #410, o caminho até o Urnammu com o Kefra vivo (SC-12/13) e as recusas da 4148 (SC-10/11). O #415 também fechou #392, #393 e #394, e o #416 fechou #391: essas só têm cobertura nas suítes antigas de conta fixa, que não foram rodadas.
- No #425 (deploy `66102a6b`, reteste de 2026-10-25 20:40–20:58 UTC): #420 (PV-02, DU-03), #421 (PV-04/05/06), #422 (PV-08/09) e #424 (DU-02, DU-05…08, DU-10/11; DU-04 só falta o texto da #427). Findings 026–029.
- No #429 (deploy de 2026-10-26 12:49 UTC; reteste de 2026-10-26 12:57 UTC e regressão da quest 15 de 12:58–13:16 UTC, 20 ✅ de 20): #427 (DU-04, texto 143 na morte do duelo no mapa (1,31)). Finding 029.

A #400 foi fechada, mas o Clan pela guilda do líder não tinha sido portado: [~~#449~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/449) corrigida no #452, coberto pelos casos CR-14/15 (2026-12-04).
- No #440, #444 e #446 (deploy `b37eef5a`, reteste de 2026-12-04 13:40–13:52 UTC): #438 (EH-13), #443 (EX-03/04/05) e #445 (EH-04). Findings 030–032. No #442 (curva real do Celestial e o GetExpApply): a quest 13 foi ajustada à curva real e passou a caçar ChaosOrc__ (nível 290); reteste 14:49–15:01 UTC com a quest 13 em 10 ✅ e a 14 em 13 ✅ e 2 ⏸️ (finding 033). No #448 (deploy `2cf636d6`, 16:37 UTC: EXP do Celestial ×10 e mínimo de 100% nos mobs fracos), as quests 12 (9 ✅), 13 (14 ✅) e 14 (13 ✅, 2 ⏸️) passam entre 16:37 e 17:00 UTC. Um kill de ChaosOrc__ dá 2.160 de EXP a um Celestial de nível 39 (antes ~95). Regressão na mesma janela do #440–#446: quests 12 (9 ✅) e 14 (13 ✅, 2 ⏸️), e os cenários `bm-magia` e `foema-black` passam.

### Quests 18–31 (2026-12-05/06)

Primeira rodada das quests 18–31 no Railway (2026-12-05/06): 82 ✅ 70 ❌ 36 ⏸️ de 188 casos. Reteste das quests 18, 19 e 23 em 2026-12-07, depois do deploy de #469–#472 e #476 (2026-12-06 12:51 UTC): 108 ✅ 70 ❌ 10 ⏸️. Issues novas em w2pp-OpenWYD, por quest:

| Quest | Issues abertas | Findings |
|---|---|---|
| 18 | [#496](https://github.com/Jean1dev/w2pp-OpenWYD/issues/496), [#498](https://github.com/Jean1dev/w2pp-OpenWYD/issues/498) (e evidência na #466) | 035–037 |
| 19 | [#497](https://github.com/Jean1dev/w2pp-OpenWYD/issues/497) | 040 |
| 21 | [#480](https://github.com/Jean1dev/w2pp-OpenWYD/issues/480), [#481](https://github.com/Jean1dev/w2pp-OpenWYD/issues/481), [#482](https://github.com/Jean1dev/w2pp-OpenWYD/issues/482), [#483](https://github.com/Jean1dev/w2pp-OpenWYD/issues/483) | 045–048 |
| 22 | [#485](https://github.com/Jean1dev/w2pp-OpenWYD/issues/485), [#486](https://github.com/Jean1dev/w2pp-OpenWYD/issues/486) (e a #468 já aberta) | 050–051 |
| 23 | [#492](https://github.com/Jean1dev/w2pp-OpenWYD/issues/492), [#493](https://github.com/Jean1dev/w2pp-OpenWYD/issues/493), [#494](https://github.com/Jean1dev/w2pp-OpenWYD/issues/494) | 055–057 |
| 24 | [#488](https://github.com/Jean1dev/w2pp-OpenWYD/issues/488), [#489](https://github.com/Jean1dev/w2pp-OpenWYD/issues/489) | 060–061 |
| 25 | [#473](https://github.com/Jean1dev/w2pp-OpenWYD/issues/473), [#474](https://github.com/Jean1dev/w2pp-OpenWYD/issues/474), [#475](https://github.com/Jean1dev/w2pp-OpenWYD/issues/475) | 065–067 |
| 28 | [#477](https://github.com/Jean1dev/w2pp-OpenWYD/issues/477), [#478](https://github.com/Jean1dev/w2pp-OpenWYD/issues/478), [#479](https://github.com/Jean1dev/w2pp-OpenWYD/issues/479), [#484](https://github.com/Jean1dev/w2pp-OpenWYD/issues/484) | 070–073 |
| 30 | [#487](https://github.com/Jean1dev/w2pp-OpenWYD/issues/487), [#490](https://github.com/Jean1dev/w2pp-OpenWYD/issues/490), [#491](https://github.com/Jean1dev/w2pp-OpenWYD/issues/491) | 075–077 |
| 31 | [#495](https://github.com/Jean1dev/w2pp-OpenWYD/issues/495) | 080 |

Os PRs do servidor [#469](https://github.com/Jean1dev/w2pp-OpenWYD/pull/469), [#470](https://github.com/Jean1dev/w2pp-OpenWYD/pull/470), [#471](https://github.com/Jean1dev/w2pp-OpenWYD/pull/471), [#472](https://github.com/Jean1dev/w2pp-OpenWYD/pull/472) e [#476](https://github.com/Jean1dev/w2pp-OpenWYD/pull/476) foram mergeados e deployados em 2026-12-06. No reteste de 2026-12-07, os 26 ⏸️ que dependiam deles rodaram: 25 passam (MT-08…12, MT-14…19, MT-22…25, MT-33/34/36, CU-01…03, GV-01…03, PK-05) e o MT-02 (#466) também passa. O MT-13 reprova por uma divergência intencional do Go ([#103](https://github.com/Jean1dev/w2pp-OpenWYD/issues/103)): o Go lê a taxa do Âmago do SancRate.txt (5% no nível 105) e o legado, por um erro de copiar e colar em CReadFiles.cpp:157, fica com os 80% de Basedef.cpp:68. Os ⏸️ que sobram (AQ-07, SH-01/02/12/13, CH-02…04, MO-05, MO-09) têm o motivo na nota e não dependem de PR.

### Regressão de 2026-12-12/13 (deploy `484ca66`, PR #541)

Todas as quests rodaram de novo no Railway, mais os casos do Kefra (com autorização: o Kefra ficou derrotado de 18:40:18 a 18:41:26 UTC de 2026-12-13) e as suítes antigas de conta fixa. As mudanças da #529 (IA de mob) e da #530 (timers) não quebraram nenhum caso que passava. As falhas novas são todas de texto ou de limite.

Issues novas:

| Issue | Casos | Finding |
|---|---|---|
| [#542](https://github.com/Jean1dev/w2pp-OpenWYD/issues/542): a poção continua sendo vendida, porque o `EF_VOLATILE` não está no `efName` (a #486 foi fechada pelo #510 sem efeito) | SH-09 | 081 |
| [#543](https://github.com/Jean1dev/w2pp-OpenWYD/issues/543): o limite de nível do grupo é 100, e o legado usa 200 (`partydif`) | PT-02, PT-08 | 082 |
| [#544](https://github.com/Jean1dev/w2pp-OpenWYD/issues/544): o Compositor recusa sem a fala `_NN_Wrong_Combination` | CP-03 | 083 |
| [#545](https://github.com/Jean1dev/w2pp-OpenWYD/issues/545): a cria sobe de nível com BoxOk 30, sem o texto "Sua montaria cresceu." | MT-05 | 084 |
| [#546](https://github.com/Jean1dev/w2pp-OpenWYD/issues/546): `/create` e o convite de guilda no domingo recusam sem os textos 549 e 390 | `scenario:guild` GD-02 | 085 |


Corrigidas e verificadas nesta rodada:
- #478 (UI-09..11), #535 (AY-01/03, TN-02, AGT-02, ALQ-02), #536 (GU-05b), #537 (GW-09/10), #538 (RV-03a..d), #539 (GW-01), #540 (AL-01/02, GW-08).
- #494 (PK-06), #495 (PS-07, isolado no ciclo), #498 (MT-06/07; a cria ataca), #497 (CB-04: o nível e o Time 64 já conferem; o caso virou informativo pelo teto da #229).
- As issues das quests 22, 23 e 28 fechadas pelos PRs #500–#518.
- [~~#533~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/533): o Kibita aparece (NOV-09, KB-01..07 ✅); fechada em 2026-12-14. [#534](https://github.com/Jean1dev/w2pp-OpenWYD/issues/534): o Jeffi aparece (JF-01..05 ✅), mas o Guarda_da_Sorte ainda não (GR-01/02).

Ajustes do bot nesta rodada:
- PO-01/01b e UI-04 viraram ⏸️: o servidor recusa largar item no chão (#487).
- O RF-17 passou a ter até 10 rodadas.
- No filtro de alvo da cria (MT-05..07), o HP do alvo agora precisa ser maior que 1,5× o dano do dono.
- O `scenario:guild` marca ⏸️ aos domingos.

### Quest 36: casos de GM e de estado global (2026-12-15, servidor `3aa2300d`)

Os casos de GM rodaram no personagem da conta `WYD_ACCOUNT_GM`. A `account.role` ficou `moderator` só durante cada caso e voltou para `player` (conferido no banco). Na torre, o caso abre e fecha a guerra, e o `guild_tower_state` segue com dono 0. Nenhum caso abre a quest do castelo. MT-21/MT-26 seguem o quirk 1 e TW-02 o quirk 23 do registro da #468 (PR #551).

| Issue | Casos | Finding |
|---|---|---|
| [#557](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557): os portões do Castelo Zakum nascem abertos e nunca trancam; a chave não é pedida nem consumida e não há `_NN_No_Key`. Nota: o nível 0 do `CastleQuest.txt` gera NPCs das cidades | ZK-01, ZK-03 (ZK-04 sem o texto) | 093 |
| [#558](https://github.com/Jean1dev/w2pp-OpenWYD/issues/558): com o castelo livre, qualquer um entra nas salas (o `CheckMove` do legado barra quem não está no `CastleQuestParty`) | ZK-05 | 094 |

### Reteste de 2026-12-18 (tm-server `a9bcdede`, PRs #553, #556 e #559)

O reteste rodou no Railway com `--persist`, entre 12:18 e 12:30 UTC, nos casos que reprovavam antes do merge desses PRs.

| Issue | Casos | Resultado |
|---|---|---|
| [~~#552~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/552) `/summonguild` sem texto | 27/GU-07b, GU-07c | ✅ |
| [~~#554~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/554) sorteio das combinações sem texto | 29/AGT-01, AY-02, AY-05, OD-01 | ✅ |
| [~~#555~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/555) Odin com `Extra` 0 | 29/OD-02, OD-10, OD-12 | ✅ |
| [~~#558~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/558) salas do Zakum livres | ZK-05 | ✅ |
| [~~#553~~](https://github.com/Jean1dev/w2pp-OpenWYD/pull/553) texto de inventário cheio | 30/AT-09 | ✅ com o texto do legado |
| [~~#557~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557) portões do Zakum | ZK-01, ZK-03 | ❌ às 12:20 UTC: o `EF_KEYID` não estava no `efName` do catálogo ([#561](https://github.com/Jean1dev/w2pp-OpenWYD/issues/561), [finding 095](../findings/095-ef-keyid-fora-do-catalogo.md)). ✅ às 13:02–13:05 UTC, depois do [#562](https://github.com/Jean1dev/w2pp-OpenWYD/pull/562) (`4c525cef`): ZK-01, ZK-03, ZK-04 e ZK-05 |

A [#468](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468) foi decidida no registro de quirks ([#551](https://github.com/Jean1dev/w2pp-OpenWYD/pull/551)): o comportamento atual do port vale como referência. Por isso, o SH-10 (item 16, venda sem teto de 2G) e o 27/GU-01 (item 20a, `/expulsar` expulsa o membro) passam a ser informativos.

## Controles e casos informativos

Os controles que passavam "no vácuo" foram refeitos no reteste e agora exigem a recusa real do legado (fala ou silêncio, e estado inalterado): CV-11/12, MG-07, CD-01/03/05, CE-04/05/06, CL-04, SC-01/02/04/05/07. Todos passam.

Estes casos ficam como **informativos**: o Go diverge do legado de propósito e isso não vira issue.
- QST-12 e QST-13: atalhos que só o Go tem para a arena do Coveiro (botão direito na Vela e o Mestre_Grifo).
- LD-06: o Arch acima do 354 passa na Lindy sem a destrava do 355, por causa da trava de exp do Go.
- 10/CR-05: o Mortal não usa os Cristais (#327).
- 10/CR-06: o Cristal com exp insuficiente zera o nível (#348).
- CE-09 semeia o Cristal 4, porque o Go exige isso para dar a Cythera 3501/3502 (#327).
- 19/CB-04: os buffs longos do Carbuncle (Escudo_Mágico, Arma_Mágica, Toque_de_Athena) duram até o teto de 75 ticks da #229 (`AffectDuration.MaxTicks`), contra os 604 do legado (≈10 min contra ≈80 min). O caso exige o tipo 2 do legado e aceita os dois valores nos outros.
- Os IDs `CR-` das quests 05 e 10 se repetem, por isso o prefixo "10/".

Diferenças sem efeito no estado, só anotadas: na segunda Pílula (07) o Go reenvia o slot e o legado fica calado; a Sephirot (09) cai na 1ª vaga livre e o Go não fala `_NN_Sepherot_created`.

## Próximos passos

1. **Castelo Zakum:** com o #563, a quest gera os mobs e o `Zakum_Lord`. ZK-02 e ZK-07 passam. O ZK-06 mata o chefe e recebe o prêmio, mas falta o aviso de área ([#564](https://github.com/Jean1dev/w2pp-OpenWYD/issues/564)). Depois da correção, rode `npm run quest -- 36 --case ZK-06`. Os casos fecham o castelo no fim com `/gm castle fechar`.
2. **MT-13:** falta a decisão do dono: manter a tabela do SancRate.txt (#103) ou voltar aos 80% do legado.
3. **Kefra derrotado:** os casos SC-14/15 (quest 14) e XP-01/02 (quest 26) pedem `npm run gm:kefra -- derrotado`, os casos e `npm run gm:kefra -- vivo`. Isso afeta todos os jogadores, então peça autorização antes.
4. **Domingo:** a recusa do GD-02 no domingo (texto 549, [~~#546~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/546)) só pode ser conferida num domingo, com `npm run scenario:guild`.
5. **Infraestrutura de teste:** o papel do banco aceita só 5 conexões (o tmServer usa 2). Não aninhe `ctx.query` e não mate o runner no meio, porque a conexão fica presa no proxy do Railway.
6. **Pendências de teste sem issue:**
   - Na Poeira de Fada, o Celestial usaria a curva de exp mortal (`item.go:877`, contra `_MSG_UseItem.cpp:1017`). Isso vem só da leitura do código e não foi medido.
   - O Pergaminho_Selado 4127 e a Fama ainda não têm fonte mapeada no jogo; nos casos, vêm do banco.
   - As arenas dos passos 2 a 5 da Quest 256 só estão cobertas pelo cenário 4. Os troféus delas não foram rodados.
   - As suítes antigas de conta fixa rodaram de novo em 2026-12-13 (veja o README). As contas do `.env` do checkout principal já não existem no servidor: rode `npm run account:create` com cada flag para criar contas novas.
