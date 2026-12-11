# 27 — Guerra, aliança e gestão de guilda

Os casos vêm da issue [#30](https://github.com/Jean1dev/wyd-automation-tests/issues/30) (21 casos). Esta primeira rodada cobre a saída e a expulsão (GU-01 a GU-03). O resto (aliança, guerra, `/handover`, `/summonguild`) segue pendente.

## Regras do legado

`_MSG_MessageWhisper.cpp:396-443`: `sair`, `expulsar` e `abandonar` entram no **mesmo ramo**. Quem manda o comando sai da guilda (`Guild` e `GuildLevel` zerados, CreateMob novo em grade), sem trava para o líder; um sub-líder (6–8) zera o primeiro `Sub1/2/3` não vazio. O ramo `expulsar` da linha 1198 é inalcançável.

## Resultado de 2026-12-11 (Railway, `npm run quest -- 27`): 2 ✅, 1 ❌

| Caso | Resultado |
|---|---|
| GU-01 `/expulsar <membro>` | ❌ o Go expulsa o membro e o líder fica na guilda; o legado faz o **líder** sair. Já está em [w2pp-OpenWYD#468](https://github.com/Jean1dev/w2pp-OpenWYD/issues/468) (paridade ou correção, a decidir), então não abri issue nova |
| GU-02 `/sair` como membro | ✅ banco com `guild_id` 0; o líder viu o CreateMob sem guilda |
| GU-03 `/sair` como líder | ✅ sai sem trava; o membro continua na guilda sem líder |

## Pendentes (ainda na #30)

AL-01..03, GU-04..07, GW-01..11. Vários precisam de dois ou mais bots com guildas, aliança e guerra.

Suíte: `src/scenarios/quests/q27-guerra-guilda.ts`. Comando: `npm run quest -- 27`.
