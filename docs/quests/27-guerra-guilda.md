# 27 — Guerra, aliança e gestão de guilda

Os casos vêm da issue [#30](https://github.com/Jean1dev/wyd-automation-tests/issues/30) (21 casos). Esta primeira rodada cobre a saída e a expulsão (GU-01 a GU-03). O resto (aliança, guerra, `/handover`, `/summonguild`) segue pendente.

## Regras do legado

`_MSG_MessageWhisper.cpp:396-443`: `sair`, `expulsar` e `abandonar` entram no **mesmo ramo**. Quem manda o comando sai da guilda (`Guild` e `GuildLevel` zerados, CreateMob novo em grade), sem trava para o líder; um sub-líder (6–8) zera o primeiro `Sub1/2/3` não vazio. O ramo `expulsar` da linha 1198 é inalcançável.

## Resultado de 2026-12-12 (deploy `484ca66`, `npm run quest -- 27`): 12 ✅, 1 ❌

O #541 corrigiu a #536 (`/handover`, GU-05b), a #537 (`/fimguerra` e `/fimirma`, GW-09/10), a #539 (DoWar, GW-01/07) e a #540 (DoAlly, AL-01, AL-02, GW-08). Todos esses casos passam.

| Caso | Resultado |
|---|---|
| GU-01 `/expulsar <membro>` | ❌ igual a 2026-12-11: o Go expulsa o membro e o legado faz o líder sair ([#468](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468), paridade a decidir) |
| GU-02, GU-03, GU-04, GU-05a | ✅ |
| GU-05b `/handover` para quem não está conectado | ✅ "O jogador não está conectado." |
| GW-09, GW-10 | ✅ silêncio, como no legado |
| GW-01 declaração de guerra | ✅ aviso nas duas guildas |
| GW-07 membro declara guerra | ✅ sem aviso (GuildLevel != 9) |
| AL-01 aliança | ✅ aviso nas duas guildas |
| AL-02 aliança nova cancela a anterior | ✅ |
| GW-08 guerra com guilda já em guerra | ✅ |

Report: `reports/2026-12-12T22-34-08-737Z-quest-27`.

## Resultado de 2026-12-11 (Railway, `npm run quest -- 27`): 4 ✅, 4 ❌

| Caso | Resultado |
|---|---|
| GU-01 `/expulsar <membro>` | ❌ o Go expulsa o membro e o líder fica na guilda; o legado faz o **líder** sair. Já está em [w2pp-OpenWYD#468](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468) (paridade ou correção, a decidir), então não abri issue nova |
| GU-02 `/sair` como membro | ✅ banco com `guild_id` 0; o líder viu o CreateMob sem guilda |
| GU-03 `/sair` como líder | ✅ sai sem trava; o membro continua na guilda sem líder |

## `/handover` (GU-04, GU-05), rodada de 2026-12-11

| Caso | Resultado |
|---|---|
| GU-04 líder passa o cargo a um membro online | ✅ alvo vira 9 e o líder vira 0 no banco; a fama da guilda é 0 (a guilda nasce com 0, então o caso não distingue o "zera a fama" do legado) |
| GU-05a alvo online de fora da guilda | ✅ ignorado em silêncio, líder continua 9 |
| GU-05b nome não conectado | ❌ o Go manda BoxOk 11 em vez do texto de chat "O jogador não está conectado." ([w2pp-OpenWYD#536](https://github.com/Jean1dev/w2pp-OpenWYD/issues/536)) |

## `/fimguerra` (GW-09, GW-10), rodada de 2026-12-11

`_MSG_MessageWhisper.cpp:1217-1272`: exige guilda, `GuildLevel` ≠ 0 e capa no `Equip[15]` (senão ignora em silêncio); com capa e guilda com nome, manda `_MSG_War` com `Parm2 = 0` ao DB.

| Caso | Resultado |
|---|---|
| GW-09 sem capa | ❌ o legado ignora; o Go responde BoxOk 11 |
| GW-10 com capa, guilda com nome | ❌ o legado aceita o comando; o Go responde BoxOk 11 |

Causa: o `/fimguerra` (e o `/fimirma`) não existem no chat do Go; o comando vira cochicho para um jogador "fimguerra". Issue: [w2pp-OpenWYD#537](https://github.com/Jean1dev/w2pp-OpenWYD/issues/537). Isso também trava GW-05, GW-06, GW-11 e AL-03. Nota: o caso do legado "guilda sem nome" (`_NN_Only_Named_Guild`) não é alcançável pelo `/create`, então o GW-10 do #30 virou "guilda com nome".

## Declaração de guerra (GW-01, GW-07), rodada de 2026-12-11

`_MSG_War` (0x0E0E, `Exec_MSG_War`): só o líder (`GuildLevel` 9) da própria guilda passa; o resto é descartado sem aviso. A declaração unilateral manda `_SS_War_Declared` às duas guildas (`Server.cpp:8594-8599`); a mútua manda `_SS_War_Started` (global) e o `SendWarInfo`.

| Caso | Resultado |
|---|---|
| GW-01 A declara guerra a B | ❌ nenhum aviso nem em A nem em B; o Go manda `SendWarInfo` (0x03A8) só a A, que o legado só manda na guerra mútua. Issue [w2pp-OpenWYD#539](https://github.com/Jean1dev/w2pp-OpenWYD/issues/539) |
| GW-07 membro comum envia `_MSG_War` | ✅ descartado em silêncio (nenhum texto em 5 s) |

## Aliança (AL-01), rodada de 2026-12-11

`_MSG_GuildAlly` (0x0E12): A sem aliado e `target` válido → aviso global `_SS_Ally_Declared` "Guilda %s solicitou aliança com Guilda %s." (`Server.cpp:8664`) e `g_pGuildAlly[A] = B`.

| Caso | Resultado |
|---|---|
| AL-01 A sem aliado pede aliança a B | ❌ nenhum aviso em A nem em B; só A recebe `SendWarInfo` (0x03A8), o que o legado também faz na aliança (`DoAlly` termina com `SendWarInfo`); o que falta é só o aviso. Mesma causa do GW-01, comentado no [w2pp-OpenWYD#539](https://github.com/Jean1dev/w2pp-OpenWYD/issues/539) |

## Relação já existente (AL-02, GW-08), rodada de 2026-12-11

Três líderes de guildas distintas online; o `SendWarInfo` que A recebe depois do segundo pedido mostra o estado (Parm1 = guerra, Parm3 = aliança).

| Caso | Resultado |
|---|---|
| AL-02 A aliado de B pede aliança a C | ❌ aliança = C; o legado cancela B e não alia com C. [w2pp-OpenWYD#540](https://github.com/Jean1dev/w2pp-OpenWYD/issues/540) |
| GW-08 A em guerra com B declara a C | ❌ guerra = C; o legado descarta o pedido. Mesma causa, #540 |

## Pendentes (ainda na #30)

AL-03, GU-07, GW-02..06 e GW-11. Vários precisam de dois ou mais bots com guildas, aliança e guerra.

Suíte: `src/scenarios/quests/q27-guerra-guilda.ts`. Comando: `npm run quest -- 27`.

## GU-06: sem comportamento observável

O legado guarda os sublíderes em `GuildInfo.Sub1/2/3` e, quando um sublíder (nível 6–8) sai, limpa o **primeiro** campo não vazio, não o dele (`_MSG_MessageWhisper.cpp:405-410`). O Go não tem esse array: representa cada sublíder como uma linha de `guild_member` com `guild_level` 6–8 (`0012_guild_system.up.sql`), então a saída só remove a linha de quem saiu. Não existe estado do Go que corresponda ao campo `Sub1/2/3`, então o caso não tem como divergir nem como confirmar; fica descartado como não observável.
