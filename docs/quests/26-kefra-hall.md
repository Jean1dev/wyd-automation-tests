# 26 — Hall do Kefra e bônus de EXP

Os casos vêm da issue [#29](https://github.com/Jean1dev/wyd-automation-tests/issues/29). O oráculo é o legado.

## Resumo

| Regra | Legado | Go |
|---|---|---|
| Sobrevivente (`MOB.Merchant` 100), (2370,3888) | `_MSG_Quest.cpp:2598-2622`: troca o **primeiro** 4127 do inventário por `KefraTicket` +100 e diz `_DN_CHANGE_COUNT` ("Você pode usar isto %d vezes."). Sem o item, fica em silêncio | `handler/kefra.go` (`survivorExchange`); sem o item manda o saldo (divergência intencional, w2pp-OpenWYD#343) |
| Portal do Hall (2364,3892) | `GetFunc.cpp:994-1003`: com `KefraTicket > 0` gasta 1 e leva a (2364..2366,3906..3908), com `_DN_CHANGE_COUNT` | `handler/movement.go:262` |
| Persistência | `extra.KefraTicket` | coluna `character.kefra_ticket` |
| EXP com o Kefra morto | `GetExpApply`: dobro, com o Kefra vivo o EXP de PvE cai pela metade | — |

A cidade do Kefra se alcança com o `/kefra` **com o Kefra vivo** (→ 2365..2367,3884..3886). Com ele derrotado o comando leva ao Deserto, então os casos KF têm `precheck` no `kefra_state` e ficam ⏸️ nesse estado.

## Casos de uso

| ID | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|
| KF-01 | 4127 no inventário | `/kefra` e clicar no Sobrevivente | 4127 removido; `KefraTicket` +100; `_DN_CHANGE_COUNT` 100 | feliz |
| KF-02 | sem 4127 | clicar | nada muda (o legado não diz nada) | controle |
| KF-03 | 2× 4127 em slots distintos | clicar uma vez | só o 1º consumido; +100 | borda |
| KF-04 | `KefraTicket` 100 | pisar em (2364,3892) | Hall (2364–2366, 3906–3908); ticket 99 | feliz |
| KF-05 | `KefraTicket` 0 | pisar no portal | sem teleporte | controle |
| KF-06 | `KefraTicket` 1 | entrar, voltar com `/kefra`, tentar de novo | 1ª ok; 2ª negada | borda |
| KF-07 | ticket > 0 | logout e login | `KefraTicket` persiste | borda |
| XP-01 | Kefra vivo | matar o mob X | EXP = E | controle (⏸️) |
| XP-02 | Kefra morto | matar o mesmo mob X | EXP ≈ 2E | feliz (⏸️, global) |

## Viabilidade do bot

- Pré-condição pelo banco (`kefra_ticket` entrou em `CHAR_COLUMNS`, 4127 no inventário). O resultado vem da fala, do inventário e do banco depois do relog.
- XP-01 e XP-02 ficam ⏸️: precisam alternar o estado global do Kefra em produção (`npm run gm:kefra`), que exige autorização.
- Constantes: `src/world/quests/26-kefra-hall.ts`. Suíte: `src/scenarios/quests/q26-kefra-hall.ts`. Comando: `npm run quest -- 26`.

## Resultado

Rodada de 2026-12-11 no Railway (Kefra vivo): `npm run quest -- 26`: 7 ✅, 0 ❌, 2 ⏸️.

- KF-01 a KF-07 ✅. No KF-02 o Go manda "Você pode usar isto 0 vezes." (o legado fica em silêncio): divergência intencional do w2pp-OpenWYD#343, e o estado não muda.
- O bot pede o teleporte com `MSG_ReqTeleport` (o servidor só teleporta quando o cliente pede), como `teleportTile`.
- O saldo gasto só chega ao banco depois do relog (o servidor salva no logout).
- XP-01 e XP-02 ⏸️: dependem de alternar o estado global do Kefra em produção, que pede autorização.

## XP-01 e XP-02 (rodada de 2026-12-11, Kefra autorizado em produção)

Mesmo Troll (nível 40) morto por um Mortal nível 60 em Erion, com o Kefra em cada estado (`npm run gm:kefra`; o estado voltou a **vivo** no fim).

| Caso | Estado | EXP vista | Resultado |
|---|---|---|---|
| XP-01 | Kefra vivo | 708 | ✅ confere com o legado (metade); o outro estado daria 1415+ |
| XP-02 | Kefra derrotado | 1415 | ✅ está na lista do legado (1415/2392/2829/4784); 1415 também cabe no estado vivo com dobro ligado, então é ambíguo |

O XP-02 isolado é fraco por essa sobreposição, mas o par prova a metade: 708 → 1415 com o mesmo mob e nível.

## Resultado de 2026-12-13 (deploy `484ca66`, Kefra autorizado em produção)

`npm run quest -- 26`: todos os casos ✅. XP-01 e XP-02 rodaram com o Kefra virado pelo `npm run gm:kefra`. Ele ficou derrotado de 18:40:18 a 18:41:26 UTC e voltou a vivo.

| Caso | Estado | EXP do Troll nível 40 | Resultado |
|---|---|---|---|
| XP-02 | Kefra derrotado (18:41:13 UTC) | 1415 | ✅ na lista do legado (1415/2392/2829/4784) |
| XP-01 | Kefra vivo (18:41:46 UTC) | 708 | ✅ metade, igual ao legado |

O par repete a rodada de 2026-12-11: 708 → 1415 com o mesmo mob e o mesmo nível. A mudança no EXP do Arch (#531, PR #541) não afetou esses casos.
