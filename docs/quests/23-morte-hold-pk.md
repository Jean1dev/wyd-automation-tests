# 23 — Morte, Hold e PK

O que acontece quando o personagem morre (perda de EXP, `Hold`, Restart, itens que gastam carga) e como o ponto caos (CP) do matador e da vítima muda. Também cobre o multiplicador de EXP por diferença de nível (`GetExpApply`). Pedido: [#26](https://github.com/Jean1dev/wyd-automation-tests/issues/26). Depende de [w2pp-OpenWYD#467](https://github.com/Jean1dev/w2pp-OpenWYD/issues/467) (flags do legado, doc no [#469](https://github.com/Jean1dev/w2pp-OpenWYD/pull/469)) e [w2pp-OpenWYD#466](https://github.com/Jean1dev/w2pp-OpenWYD/issues/466) (`/gm tick regen`, PR [#470](https://github.com/Jean1dev/w2pp-OpenWYD/pull/470)).

## Resumo

| Regra | Legado | Go (main `f0f79bf7`) |
|---|---|---|
| Perda de EXP | faixa `nextLevel[L+1] − nextLevel[L]` ÷ 20…100, teto 150000, ×3 (PK 11..25) ou ×5; ÷6 se o matador é jogador; teto 30000 fora de cidade (`MobKilled.cpp:3036-3262`) | igual em valor (`death_exp.go`, `pvpkilled.go:136-185`) |
| Onde a perda vai | `extra.Hold` (dívida paga pelas próximas EXP), o `Exp` não cai (`MobKilled.cpp:3250-3262`, `DEADPOINT 1`) | desconta do `Exp` na hora — divergência intencional documentada no #469 |
| Mortal < 35 | não perde e recebe `_NN_Below_lv20_No_Exp_Loss` (`MobKilled.cpp:3263-3264`) | não perde (`death_exp.go:9`), sem o texto (`mobai.go:731-739`) |
| Morte em cidade/arena | `_NN_In_Arena_No_Exp_Loss`, CurKill/TotKill do matador +1 (`MobKilled.cpp:3131-3228`) | `pvpkilled.go:83-99` |
| CP do matador no campo | `3·pk/−25` entre −9 e 0; 0 com a vítima Guilty; ×3 com a capa 548/549 de um dos dois (`MobKilled.cpp:3305-3330`) | `pvpLostPk` sem a capa (`pvpkilled.go:190-197`) |
| Reinos opostos (Clan 7 × 8) | `3·pk/−20` entre −9 e 0 (`MobKilled.cpp:3281-3300`) | "SameClan" não modelado: regra de campo (`pvpkilled.go:40-45`) |
| Vítima com PK < 75 | +1 e `_DD_PKPointPlus` (`MobKilled.cpp:3465-3471`) | `pvpkilled.go:125-130` |
| Golpe no campo | atacante e alvo Guilty 8, pelo tile do atacante (`_MSG_Attack.cpp:1373-1390`) | `combat.go:321-329` |
| Equip[13] 753/1726 | cada morte gasta 1 de `EF_SANC`; com 0 o item some (`MobKilled.cpp:3485-3503`) | não portado |
| Restart | HP 2 e `DoRecall`: spawn da cidade + rand%15; Mortal < 35 vai para (2112±2, 2042±2) (`_MSG_Restart.cpp`, `Server.cpp:8495-8526`) | HP 2 e spawn da `last_city` (`character.go:715-740`) |
| Regeneração de PK | +1 a cada 450 RegenMob (~1 h) (`Server.cpp:4870-4881`) | `sweepGuilty` (`pkmode.go`); `/gm tick regen` no #470 |
| `GetExpApply` | `(t+1)·100/(a+1)`; < 80 com a+1 ≥ 50 vira `2m − 100`; teto 200; Arch ≥ 354 sem 355 e Celestial ≥ 39 sem Lv40 dão 0 (`GetFunc.cpp:1028-1068`) | `level.ExpApply`, `archExpLocked`/`celestialExpLocked` (`mobkilled.go:259,347-356`) |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| MO-01 | Mortal 34 morre para mob | nível 34, PK 75 | morrer para o ChaosOrc | `_NN_Below_lv20_No_Exp_Loss`; EXP/`Hold` iguais | borda |
| MO-02 | Mortal 35 morre para mob | nível 35, PK 75 | morrer para o ChaosOrc | perda `min(30000, 5·faixa/22)` = 3970 e `_DN_lose_D_exp` | feliz |
| MO-03 | Mortal 60 morto por jogador no campo | nível 60, PK 75 | A (em Armia) mata B (fora) | perda `(5·faixa/35)/6` = 1595 | feliz |
| MO-04 | Morte na arena de Armia | os dois com K | A mata B | B sem perda e com `_NN_In_Arena_No_Exp_Loss`; CurKill/TotKill de A +1 | controle |
| MO-05 | `Hold` > 0 | — | matar mobs | a EXP abate o `Hold` | feliz |
| MO-06 | Restart com cidade Azran | nível 40, `last_city` 1 | morrer e `MSG_Restart` | HP 2 em (2494..2508, 1707..1721) | feliz |
| MO-07 | Restart de Mortal 20 com cidade Erion | nível 20, `last_city` 2 | morrer e `MSG_Restart` | ponto de novato de Armia (2109..2113, 2039..2043) | borda |
| MO-08 | 753 com 1 carga | `Equip[13]` 753 +1 | morrer duas vezes | +0 na 1ª, some na 2ª | borda |
| MO-09 | Morte na arena de guerra de guilda | — | morrer | item 431 no chão | borda |
| PK-01 | Matar neutro no campo | A e B PK 75 | A mata B | A 75 → 66 e `_DD_PKPointMinus` | feliz |
| PK-02 | Vítima com capa 548 | B com 548 no `Equip[15]` | A mata B | A 75 → 48 (−27) | borda |
| PK-03 | Vítima Guilty | B PK 60, Guilty 50 | A mata B | A sem perda; B 60 → 61 | controle |
| PK-04 | Vítima neutra | B PK 75 | A mata B | B continua 75 | controle |
| PK-05 | Regeneração de PK | GM com PK 70 | `/gm tick regen 1` | 71 e `_DD_PKPointPlus` | feliz |
| PK-06 | Reinos opostos | A Clan 7, B Clan 8 PK 50 | A mata B | A 75 → 68 (−7; a regra de campo daria −6) | feliz |
| XP-03 | Mortal 60 × Troll 40 | — | matar | multiplicador 34% | borda |
| XP-04 | Mortal 48 (exibe 49) × Meio Orc 32 | — | matar | 67%, sem a penalidade dura | borda |
| XP-05 | Arch 354 sem a 355 | — | matar ChaosOrc 290 | EXP 0 | controle |
| XP-06 | Celestial 39 sem Lv40 | — | matar ChaosOrc 290 | EXP 0 | controle |
| XP-07 | Mortal 1 × Gremlin 4 | — | matar | 250% limitado a 200% | borda |

Notas sobre o roteiro da issue:

- **PK-01/02/04/06 e o Guilty.** No legado, um golpe dado no campo num alvo com PK > 10 deixa os DOIS Guilty 8 (`_MSG_Attack.cpp:1383-1390`); como a morte vem depois do golpe, a vítima sempre morre Guilty e o matador nunca perderia CP. Para ver a regra de CP, o matador fica no último tile de Armia (2171,2100) e a vítima um tile fora: o bloco de Guilty olha o tile do atacante (cidade, não roda) e a morte olha o da vítima (campo).
- **PK-03.** "Vítima culpada" é a vítima Guilty (nick vermelho). Só PK < 75 não basta: com PK 60 o legado ainda tira `3·60/−25 = −7`.
- **PK-06.** Com a vítima em 75 as duas regras dão −9. Com PK 50 o legado dá −7 e a regra de campo −6.
- **MO-04.** O bloco da arena no legado aparece duplicado na descompilação (leitura literal: +2); o caso aceita +1, a intenção.
- **XP-04.** O `GetExpApply` soma 1 ao nível armazenado: o "nível 49" da issue é o exibido (armazenado 48, `a+1 = 49 < 50`).
- **XP-03/04/07.** A EXP esperada usa a fórmula solo do legado com o Kefra lido do banco; como o portal pode ligar dobro/evento, o caso aceita qualquer das 4 combinações, desde que a EXP não bata com o multiplicador "errado" em nenhuma.

## Viabilidade do bot

- Pré-condições pelo banco (`level`, `exp`, `pk_point`, `guilty`, `clan`, `last_city`, `class_master`, itens). EXP e CP finais vêm do banco depois do logout.
- Morte para mob: HP 40 e golpes de provocação no ChaosOrc 290 (a leste de Armia), Meio Orc (Erion) ou Orc Arqueiro (sul de Azran), conforme a cidade de login.
- PvP: segunda conta nova (`secondChar`), K ligado só no matador.
- PK-05 usa a conta `WYD_ACCOUNT_GM`: o `precheck` põe `account.role = 'moderator'`, manda `/gm tick` e procura "tick regen" na resposta; sem ela o caso fica ⏸️ e a role volta para `player`. O caso devolve o PK do personagem GM e a role `player` no fim.
- MO-05 e MO-09 ficam ⏸️ (sem `Hold` no port; área de guerra de guilda inalcançável a pé).
- Constantes: `src/world/quests/23-morte-hold-pk.ts`. Suíte: `src/scenarios/quests/q23-morte-hold-pk.ts`. Comando: `npm run quest -- 23`.

## Divergências suspeitas no Go

- Aviso de nível baixo e carga do 753/1726: [w2pp-OpenWYD#492](https://github.com/Jean1dev/w2pp-OpenWYD/issues/492) (MO-01, MO-08).
- Restart de Mortal < 35 vai para a última cidade: [w2pp-OpenWYD#493](https://github.com/Jean1dev/w2pp-OpenWYD/issues/493) (MO-07).
- CP do matador sem a capa 548/549 e sem a regra de reinos opostos: [w2pp-OpenWYD#494](https://github.com/Jean1dev/w2pp-OpenWYD/issues/494) (PK-02, PK-06).
- O `Hold` é divergência intencional (#469) e não vira issue.
