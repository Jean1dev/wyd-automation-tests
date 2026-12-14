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

## Pendentes (ainda na #36)

Os outros 45 casos: ticks de fome e de montaria (MT-xx), Kefra global (KF-08 a KF-12, BD-01), território e cerco (CS-xx), taxa de guilda (TX-01 a TX-03), desafio da zona 4 (CT-08), sorteios etc. Vários dependem de comandos de GM ou do estado global do Kefra, que não está autorizado em produção.

Suíte: `src/scenarios/quests/q36-gm-estado-global.ts`. Comando: `npm run quest -- 36`.
