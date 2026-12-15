# 36 — Casos de GM e de estado global

Os casos vêm da issue [#36](https://github.com/Jean1dev/wyd-automation-tests/issues/36) (49 casos). Esta primeira rodada cobre só os que não usam relógio nem GM: os comandos `/kingdom` e `/king` por Clan (RV-03).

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

## Triagem dos outros 44 casos (2026-12-15, servidor `3aa2300d`)

Os comandos de GM que o Go tem hoje estão em `tmserver/internal/handler/gm.go:47-95` e `gm_events.go`: `kefra`, `hour`, `day`, `tick regen`, `torre`, `castle`, `pista`, `nightmare`, `guildname`, `guildfame`, `item`, `setgold` e outros. `rvr`, `weekmode`, `guildday` e `guildhour` só respondem "sistema ainda não portado" (`gm.go:89-92`, `gm_events.go:312`).

| Casos | Situação | Motivo |
|---|---|---|
| BD-02 | descartado | no legado, o drop de mob comum vai direto para o Carry (`MobKilled.cpp:1823, 1845, 1874`); o `CreateItem` está comentado. Decisão do dono na w2pp-OpenWYD#487 |
| KF-08, KF-09, BD-01 | bloqueados | exigem o último hit no Kefra, e o bot não consegue matar o chefe |
| KF-10 | descartado | exige reiniciar o servidor de produção |
| KF-11, KF-12 | bloqueados | dependem do tick de terça às 12:00. O `/gm day ter` + `/gm hour 12:00` alcança esse horário, mas desloca o relógio de todos os agendadores de produção (Pesadelos, Pista, Torre, Kefra) para todos os jogadores. O tick real acontece toda terça às 12:00 UTC |
| CS-01..06 | bloqueados | o cerco das 21h não existe no tmServer (`gm_events.go:258`, comentário do `/gm castle`). Os casos também dependem do relógio |
| RV-01, RV-02, RV-04 | bloqueados | a RvR não está portada (`/gm rvr` → "sistema ainda não portado", `gm.go:89-90`) e depende do relógio |
| CT-01..07, TX-04..07 | bloqueados | o `WeekMode` não está portado (`gm.go:91-92`). A posse das zonas (`guild_zone`) só é lida no boot, então semeá-la pelo banco exige reiniciar o servidor |
| TX-01..03 | bloqueados | exigem uma guilda dona de zona. A posse só vem da guerra de cidades (não portada) ou do banco com reinício |
| SO-01, SO-02 | bloqueados | o sorteio exige um único jogador online em produção, e há outros jogadores e processos conectados |
| MT-04, MT-20, MT-21, MT-26 | **pendentes, automatizáveis** | o `/gm tick regen` (`regenmob_hourly.go:178`) roda o passo horário no personagem do GM. Falta criar a conta `WYD_ACCOUNT_GM` neste ambiente e ligar a role `moderator` só durante os casos, como no PK-05 da quest 23 |
| TW-01, TW-02 | **pendentes** | o `/gm torre abrir/fechar` existe. TW-02 (`/torre` com a guerra aberta) é automatizável. TW-01 exige uma guilda dominando a torre |
| ZK-01..07 | **pendentes** | o `/gm castle abrir/fechar` existe. ZK-03, ZK-05 e ZK-07 parecem automatizáveis com a chave semeada. ZK-06 exige matar o boss |
| LH-01 | **pendente** | o reset da Lan House existe (`quest_area_reset.go`). Falta achar a área e esperar o ciclo |
| CT-08 | **pendente** | o legado recusa em silêncio (`_MSG_ChallangeConfirm.cpp:31-34`, zona 4). O caso só prova que nada acontece |

A issue fica aberta (Refs) pelos casos marcados como pendentes.

Suíte: `src/scenarios/quests/q36-gm-estado-global.ts`. Comando: `npm run quest -- 36`.
