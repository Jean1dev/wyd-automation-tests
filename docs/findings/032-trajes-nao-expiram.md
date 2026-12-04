# 032 — Trajes e montarias com prazo não vencem com o personagem online

**Situação (2026-12-04): corrigido.** Reteste depois do deploy `b37eef5a` (13:40 UTC) passa: `reports/2026-12-04T13-40-44-519Z-quest-16` e `reports/2026-12-04T13-44-56-799Z-quest-17`.

**Status:** corrigido.
**Issue:** [Jean1dev/w2pp-OpenWYD#443](https://github.com/Jean1dev/w2pp-OpenWYD/issues/443), correção [#444](https://github.com/Jean1dev/w2pp-OpenWYD/pull/444)
**Cenário:** `npm run quest -- 17` ([docs/quests/17-expiracao-trajes.md](../quests/17-expiracao-trajes.md)); caso de teste [#10](https://github.com/Jean1dev/wyd-automation-tests/issues/10)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `0a54fd1a`)

## O que acontece

Report: `reports/2026-12-04T13-08-56-327Z-quest-17`.

| Caso | Horário (UTC) | Situação | Legado | Go |
|---|---|---|---|---|
| EX-01 | 13:09:02 | 4150 no `Equip[12]`, vence em 7 dias | continua | continua ✅ |
| EX-02 | 13:09:18 | 4150 vencido há 1 h | some | some no login ✅ |
| EX-03 | 13:09:34 → 13:15:30 | 4150 vence às 13:11:00 | some na varredura de 120 s | continuou equipado 4,5 min depois do prazo, sem `SendItem` |
| EX-04 | 13:15:48 | 4150 sem validade movido do `Carry[20]` para o 21 | ganha 30 dias | continua sem validade (permanente) |
| EX-05 | 13:16:08 → 13:22:02 | 3980 Shire no `Equip[14]` vence às 13:17:32 | some na varredura | continuou equipada 4,5 min depois do prazo |

## Comportamento esperado (legado)

- `Source/Code/TMSrv/_MSG_TradingItem.cpp:290-299`: um traje 4150–4188 sem efeitos recebe a data de 30 dias (`BASE_SetItemDate`) ao ser movido ou trocado. Em `:301-311` o mesmo handler apaga o traje ou a montaria vencidos.
- `ProcessSecMinTimer.cpp:585-645`: a cada 120 s apaga `Equip[12]` 4150–4188, `Equip[14]` 3980–3989 e as bolsas 3467 do `Carry[60/61]` vencidos.

## Comportamento antes da correção (Go)

- A validade fica em `Item.ExpiresAt` (`world/items.go:16-18`). Só `dropExpired` (`handler/character.go:14-20`) a confere, no carregamento do personagem.
- Nenhum caminho carimba os 30 dias do traje, e não há varredura periódica (só `expireWandererBags`, `carry.go:104-121`).

## Onde corrigir

Carimbar `ExpiresAt` no mover e no trocar, e varrer os itens dos jogadores online a cada 120 s (PR #444).
