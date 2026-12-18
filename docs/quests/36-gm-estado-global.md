# 36 — Casos de GM e de estado global

Os casos vêm da issue [#36](https://github.com/Jean1dev/wyd-automation-tests/issues/36) (49 casos). A primeira rodada cobriu os que não usam relógio nem GM: os comandos `/kingdom` e `/king` por Clan (RV-03). A de 2026-12-15 cobre os casos de GM e de estado global que dá para automatizar sem deixar o mundo alterado.

## Regra do legado

`_MSG_MessageWhisper.cpp:869-897`, com `Clan = pMob[conn].MOB.Clan` (`:25`): `/kingdom` leva Clan 7 a (1690,1618), Clan 8 a (1690,1842) e os demais a (1702,1726); `/king` leva Clan 7 a (1748,1574), Clan 8 a (1748,1880) e não faz nada para os demais.

## Resultado de 2026-12-12 (deploy `484ca66`, `npm run quest -- 36`): 5 ✅, 0 ❌

Os quatro comandos de reino agora usam o Clan, como o legado ([~~#538~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/538) corrigida no #541):

| Caso | Resultado |
|---|---|
| RV-03a `/kingdom` Clan 7 | ✅ (1690,1618), igual ao legado |
| RV-03b `/kingdom` Clan 8 | ✅ (1690,1842) |
| RV-03c `/king` Clan 7 | ✅ (1748,1574) |
| RV-03d `/king` Clan 8 | ✅ (1748,1880) |
| ZK-08 | ✅ "Não há ninguém atacando o Castelo Zakum." |

Report: `reports/2026-12-12T22-16-45-192Z-quest-36`.

## Resultado de 2026-12-11 (Railway, `npm run quest -- 36`): 0 ✅, 4 ❌

| Caso | Resultado |
|---|---|
| RV-03a `/kingdom` Clan 7 | ❌ foi a (1702,1726), o destino neutro |
| RV-03b `/kingdom` Clan 8 | ❌ idem |
| RV-03c `/king` Clan 7 | ❌ sem teleporte |
| RV-03d `/king` Clan 8 | ❌ sem teleporte |
| ZK-08 NPC do Zakum, ninguém na área | ✅ "Não há ninguém atacando o Castelo Zakum." (NPC `Leaky_Zakum`, Merchant 30, em (2244,1274); o bot chega com o Pergaminho_do_Teleporte ao ponto salvo) |

Causa: o Go decide o reino só pela capa do `Equip[15]` e passa Clan 0 fixo (`kingClanFromCape(0, ...)`). Issue: [w2pp-OpenWYD#538](https://github.com/Jean1dev/w2pp-OpenWYD/issues/538).

## ZK-06 em 2026-12-18, 16:08 UTC (tm-server `7404db39`, com o #565): ✅

O TK mata o `Zakum_Lord` em 24 golpes, recebe o 5338 e o aviso "bot0hqc8fpbc derrotou Boss da Quest 2 Castelos.." ([#564](https://github.com/Jean1dev/w2pp-OpenWYD/issues/564) corrigida no #565).

## Castelo Zakum em 2026-12-18, 13:35 UTC (tm-server `92bf77e3`, com o #563): 3 ✅, 1 ❌

O #563 trocou o nível 0 do `CastleQuest.txt` pelos geradores do castelo (1562–1607) e pôs o `Zakum_Lord` (gerador 4) como chefe. O servidor agora gera o chefe mesmo fora da faixa. Os casos abrem a quest com o Emblema e fecham o castelo no fim com `/gm castle fechar`.

| Caso | Resultado | Visto |
|---|---|---|
| ZK-01 | ✅ | eco, Emblema consumido, `StartTime` 300 e 7 mobs novos no castelo |
| ZK-02 | ✅ | "Agora <A> e 0 estão progredindo na quest."; a chave de B fica e não há novo `StartTime` |
| ZK-06 | ❌ | TK nível 299 com o Martelo_Kaumodaki(Anct) mata o `Zakum_Lord` em 28 golpes e recebe o 5338, mas o aviso "derrotou Boss da Quest 2 Castelos.." não chega ([#564](https://github.com/Jean1dev/w2pp-OpenWYD/issues/564), [finding 096](../findings/096-zakum-boss-sem-aviso.md)) |
| ZK-07 | ✅ | do saguão (2240,1266), o bot é teleportado para (2098,2106) 598 s depois de abrir; o castelo fica livre |

Notas:
- Sem arma, o TK nível 299 desceu a 10% do HP sem matar o chefe (147 golpes). O ZK-06 semeia o Martelo_Kaumodaki(Anct) 3785 (dano 1165) no slot 6.
- O portão principal só tranca de novo na segunda passada do timer de minuto depois do fim da quest. Por isso, os casos dão a quest por aberta pela chave consumida e pelo `StartTime`, não pelo eco.

## Reteste do Castelo Zakum em 2026-12-18, 13:02 UTC (tm-server `4c525cef`, com o #562): 4 ✅

O boot agora loga `castle gates locked count=9`. Report: `reports/2026-12-18T13-02-40-904Z-quest-36` (ZK-01, ZK-03, ZK-04) e `reports/2026-12-18T13-04-53-811Z-quest-36` (ZK-05).

| Caso | Resultado | Nota |
|---|---|---|
| ZK-01 | ✅ | 13:02:50 UTC: eco do `UpdateItem`, Emblema consumido e `StartTime` 300. Nenhum mob: o servidor pula os 48 geradores 6058–6105, que ficam fora do castelo |
| ZK-03 | ✅ | 13:03:04 UTC: "Você não possui uma chave." com State 1 e com State 3 |
| ZK-04 | ✅ | 13:03:21 UTC: "Você não possui uma chave.", e a chave fica |
| ZK-05 | ✅ | 13:05:11 UTC: a segunda conta (conn 2) é puxada de volta da sala 2 com a quest em curso |

O ZK-05 rodou primeiro no cliente do runner, às 13:03:34 UTC, e reprovou: o passo foi aceito. Cada caso entra num servidor sem outros bots, então todo cliente do runner recebe o conn 1. O ZK-01 registrou o conn 1 como líder no `CastleQuestParty`, que guarda conns e nunca é zerado, nem no legado (`CCastleZakum.cpp:179-183`, `:377-394`). Por isso o ZK-05 agora deixa o cliente do runner em Armia segurando o conn 1, e o passo é dado por uma segunda conta.

## Reteste do Castelo Zakum em 2026-12-18, 12:20 UTC (tm-server `a9bcdede`, com o #559): 2 ✅, 2 ❌

`npm run quest -- 36 --case ZK-01 --case ZK-03 --case ZK-04 --case ZK-05`.

| Caso | Resultado | Issue | Nota |
|---|---|---|---|
| ZK-01 | ❌ | [#561](https://github.com/Jean1dev/w2pp-OpenWYD/issues/561) | 12:20:33 UTC: `UpdateItem(10027, 1)` com o Emblema_do_Dragão: sem eco, sem `StartTime`, sem texto, e a chave fica |
| ZK-03 | ❌ | #561 | 12:20:47 UTC: sem chave, silêncio com State 1 e com State 3 |
| ZK-04 | ✅ | #561 | 12:21:04 UTC: não abre e a chave fica, mas no vácuo (sem o texto) |
| ZK-05 | ✅ | [~~#558~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/558) corrigida no #559 | 12:21:18 UTC: puxado de volta da sala 2 com o castelo livre |

Causa (#561): o `efName` de `content/catalog.go` não tem o `EF_KEYID` (39). O `itemAbility` lê 0 para os portões 757/758 e para os Emblemas 751–756. O `LockCastleGatesBoot` não acha portão nenhum (o boot de 2026-12-16 11:12 UTC loga `world items seeded count=49`, sem `castle gates locked`), e o `updateItem` cai no `openGate` de um portão já aberto, que sai calado. Os testes do #559 passaram porque injetam o `itemEffects`. É o mesmo tipo de defeito da #542 (`EF_VOLATILE`).

## Resultado de 2026-12-15 (Railway, servidor `3aa2300d`): casos de GM e de estado global

Comando: `npm run quest -- 36 --case <ID>`, um processo de bot por vez. Os casos de GM rodam no personagem da conta `WYD_ACCOUNT_GM`. A `account.role` fica `moderator` só durante o caso e volta para `player` no `finally` do `withGm` (`src/bot/gm.ts`). No mesmo `finally`, as colunas e os slots que o caso semeou voltam ao valor anterior. A role foi conferida no banco depois de cada rodada.

Onde o caso toca um dos 25 quirks do legado, a referência é o comportamento atual do Go, registrado em `docs/migration/legacy-quirks.md` do w2pp-OpenWYD (PR #551). É a decisão da w2pp-OpenWYD#468, de 2026-12-15.

| Caso | Resultado | Issue | O que se viu |
|---|---|---|---|
| MT-04 | ✅ | | Ovo de Lobo com INCUDELAY 2 no Carry[20] e outro igual no Equip[14], depois de `/gm tick regen 1`. O do inventário fica em 2 (ao vivo e no banco), e o equipado cai para 1 com "Período de incubação foi reduzido." |
| MT-20 | ✅ | | Lobo adulto com ração 5: "racao 5->0 hpmontaria 20000->0" e "Sua montaria morreu de fome.". O Equip[14] é reenviado. O dano cai 647→122 (−525, o bônus do nível 50) e a corrida cai 6→4 |
| MT-21 | ✅ (quirk 1) | | Cavalo_s/Sela_N (índice 6 ≤ 15) com ração 30: "racao 30->26". O −4 vem da precedência de `sIndex - 2330 % 30`, mantida pela decisão da #468 |
| MT-26 | ✅ (quirk 1) | | Cria de Porco morta, curada no M._de_Montaria ("Montaria foi curada.", 500.000→470.000 de gold, HP 20 e ração 5). No tick seguinte, "racao 5->0 hpmontaria 20->0" e morre de novo |
| TW-02 | ✅ (quirk 23) | | `/gm torre abrir` → `/torre` teleporta para (2508,1878) → `/gm torre fechar`. O status voltou a "fechada". O GTorreState 1 (anunciada) do `_NN_TP_DENY` não é alcançável pelo `/gm torre`. Com a guerra aberta (estado 2), o legado também teleporta. Quirk 23: o Go não lê o estado e teleporta sempre |
| ZK-01 | ❌ | [#557](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557) | `UpdateItem(10027, 1)` no portão 757 com o Emblema_do_Dragão (751, EF_QUEST 0) não trouxe eco, `StartTime` nem texto, e a chave ficou. O legado abre, consome a chave e manda `StartTime` 300 |
| ZK-03 | ❌ | [#557](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557) | Sem a chave, o portão ficou mudo, sem o "Você não possui uma chave.". A sonda com State 3 (o ramo da chave do Go) também ficou muda, em todos os ids de 1 a 400 |
| ZK-04 | ✅ | [#557](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557) | Emblema_da_Fênix_LV1 com EF_QUEST 3 no portão 758: não abre e a chave fica. Falta o `_NN_No_Key` do legado, pelo mesmo motivo do ZK-03 |
| ZK-05 | ❌ | [#558](https://github.com/Jean1dev/w2pp-OpenWYD/issues/558) | Com o castelo livre, o passo de (2226,1240) para (2226,1230), na sala 2, foi aceito. O legado (`CheckMove`) teleporta de volta quem não está no `CastleQuestParty`, com ou sem quest em curso |
| ZK-08 | ✅ | | "Não há ninguém atacando o Castelo Zakum." (reteste) |
| CT-08 | ✅ | | Líder (cargo 9) de uma guilda semeada, com 10M, mandou `ChallangeConfirm(Parm1 = Cap.Mercenario#12253, Merchant 10, Parm2 1.000.000)`. Silêncio, o gold ficou igual e o `guild_zone` não mudou. A guilda foi apagada com o personagem fora do mundo |
| LH-01 | ✅ | | Personagem levado a (3640,3640), na área da Lan House (3570–3965 × 3446–3711), pelo Pergaminho_do_Teleporte. Foi retirado para (2086,2098), em Armia, 128 s depois, no reset de 10 min (`quest_area_reset.go`, ClearArea do legado em `ProcessSecMinTimer.cpp:571`) |

Reports: `reports/2026-12-15T10-51-58-309Z-quest-36` (MT-21), `reports/2026-12-15T10-52-30-803Z-quest-36` (MT-04/20/26), `reports/2026-12-15T10-54-10-326Z-quest-36` (TW-02), `reports/2026-12-15T10-55-42-770Z-quest-36` (ZK) e `reports/2026-12-15T10-59-00-233Z-quest-36` (CT-08, LH-01). O MT-04 rodou de novo depois da correção do `withGm` (`reports/2026-12-15T11-02-04-640Z-quest-36`): passou, e o personagem GM terminou como antes (nível 0, slots vazios, role `player`).

### Estado global

- **Torre:** o `/gm torre abrir` limpa a caixa da torre, cria a torre e avisa todos os jogadores ("[Torre] A guerra da torre comecou."). O caso fecha a guerra no `finally`. Com o `towerOwner` 0, o fechar não dá fama a ninguém. O `guild_tower_state` seguiu com `owner_guild` 0, e o status final foi "fechada".
- **Castelo:** nenhum caso abre a quest do castelo (veja os bloqueados abaixo). O `castle_quest_state` não mudou.
- **Conta GM:** a role voltou para `player` depois de cada rodada. Na primeira rodada, o MT-04 reconectava o GM (`gmRelog`), e o `finally` fechava só a primeira conexão. O save do logout da segunda conexão gravou de volta o nível 100 e os ovos do caso no personagem GM. Isso foi desfeito pelo banco (nível 0, Equip[14] e Carry[20] vazios), e o `withGm` agora fecha a conexão corrente. Na reprise do MT-04, o personagem GM terminou como estava.

### O nível 0 do CastleQuest.txt

Até o #563, o nível 0 apontava para os geradores 6058–6105: NPCs das cidades e geradores que não existem. Por isso, ZK-02, ZK-06 e ZK-07 ficaram bloqueados até 2026-12-18. O #563 trocou a faixa por 1562–1607 (do primeiro `Zakum` ao último `Arqueiro_Zakum_`) e o chefe pelo `Zakum_Lord` (gerador 4).

## Triagem dos casos que não rodam

Os comandos de GM que o Go tem hoje estão em `tmserver/internal/handler/gm.go:47-95` e `gm_events.go`: `kefra`, `hour`, `day`, `tick regen`, `torre`, `castle`, `pista`, `nightmare`, `guildname`, `guildfame`, `item`, `setgold` e outros. `rvr`, `weekmode`, `guildday` e `guildhour` só respondem "sistema ainda não portado" (`gm.go:89-92`, `gm_events.go:312`). Esses casos estão na suíte como `blocked`, com o motivo no relatório.

| Casos | Situação | Motivo |
|---|---|---|
| BD-02 | descartado | no legado, o drop de mob comum vai direto para o Carry (`MobKilled.cpp:1823, 1845, 1874`); o `CreateItem` está comentado. Decisão do dono na w2pp-OpenWYD#487 |
| KF-08, KF-09, BD-01 | bloqueados | exigem o último hit no Kefra, e o bot não consegue matar o chefe. No KF-08, o aviso, a fama e o prêmio também não existem no Go (quirk 14: não implementado) |
| KF-10 | descartado | exige reiniciar o servidor de produção |
| KF-11, KF-12 | bloqueados | dependem do tick de terça às 12:00. O `/gm day ter` + `/gm hour 12:00` alcança esse horário, mas desloca o relógio de todos os agendadores de produção (Pesadelos, Pista, Torre, Kefra) para todos os jogadores. O tick real acontece toda terça às 12:00 UTC |
| CS-01..06 | bloqueados | o cerco das 21h não existe no tmServer (`gm_events.go:258`, comentário do `/gm castle`). Os casos também dependem do relógio |
| RV-01, RV-02, RV-04 | bloqueados | a RvR não está portada (`/gm rvr` → "sistema ainda não portado", `gm.go:89-90`) e depende do relógio. RV-02 também cai no quirk 23 e RV-04 no quirk 25 |
| CT-01..07, TX-04..07 | bloqueados | o `WeekMode` não está portado (`gm.go:91-92`). A posse das zonas (`guild_zone`) só é lida no boot, então semeá-la pelo banco exige reiniciar o servidor |
| TX-01..03 | bloqueados | exigem uma guilda dona de zona. A posse só vem da guerra de cidades (não portada) ou do banco com reinício |
| SO-01, SO-02 | bloqueados | o sorteio exige um único jogador online em produção, e há outros jogadores e processos conectados |
| TW-01 | bloqueado | a posse da torre fica no `towerOwner` em memória (e no `guild_tower_state`), e nenhum comando a zera. Depois do caso, a guilda do teste seguiria dona da torre até reiniciar o servidor. Uma guilda semeada pelo banco também não entra no cache do mundo (`GuildInfo`), e a fama não seria creditada |


Suíte: `src/scenarios/quests/q36-gm-estado-global.ts`. Comando: `npm run quest -- 36`.
