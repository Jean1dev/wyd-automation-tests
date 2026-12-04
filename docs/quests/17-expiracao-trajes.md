# 17 — Expiração de trajes

Os trajes 4150–4188 têm prazo de 30 dias, e as montarias 3980–3989 também têm prazo. O caso de teste é a [#10](https://github.com/Jean1dev/wyd-automation-tests/issues/10): "me parece que a expiração não está funcionando".

## Resumo

| Regra | Legado | Go (main `0a54fd1a`) |
|---|---|---|
| Data do item | efeitos `EF_WDAY` 106, `EF_WMONTH` 110 e `EF_YEAR` 109 (`BASE_SetItemDate`/`BASE_CheckItemDate`, `Basedef.cpp:7387-7435`) | `Item.ExpiresAt` (`world/items.go:16-18`), coluna `item.expires_at` (migração 0003) |
| Traje sem data ganha 30 dias | ao mover ou trocar um 4150–4188 sem efeitos (`_MSG_TradingItem.cpp:290-299`) | ❌ não carimba |
| Vencido some ao mover | `_MSG_TradingItem.cpp:301-311` | ❌ |
| Vencido some com o personagem online | timer de 120 s: `Equip[12]` 4150–4188, `Equip[14]` 3980–3989, bolsas 3467 no `Carry[60/61]` (`ProcessSecMinTimer.cpp:585-645`) | ❌ só a bolsa do andarilho (`carry.go:104-121`) |
| Vencido some no login | não há checagem própria | ✅ `dropExpired` (`handler/character.go:14-20`) |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| EX-01 | Traje dentro do prazo | 4150 no `Equip[12]`, vence em 7 dias | login e relog | traje continua | controle |
| EX-02 | Traje vencido no login | 4150 no `Equip[12]`, venceu há 1 h | login e relog | traje some | feliz |
| EX-03 | Traje vence online | 4150 no `Equip[12]`, vence ~90 s depois do seed | fica online até 2 varreduras depois do prazo | traje some sem relogar; banco vazio | feliz |
| EX-04 | Traje novo movido | 4150 sem efeitos nem validade no `Carry[20]` | `MSG_TradingItem` para o `Carry[21]` | validade de 30 dias | feliz |
| EX-05 | Montaria com prazo vence online | 3980 Shire no `Equip[14]`, vence ~90 s depois | fica online | montaria some sem relogar | feliz |

## Viabilidade do bot

- A validade é semeada pelo banco (`SeedItem.expiresAt` → `item.expires_at`) com o personagem deslogado. O tmServer guarda o personagem em memória e grava por cima ao salvar.
- "Online" é conferido pelo `SendItem` do slot e pelo estado do cliente, sem relog. O caso só relogga no fim, para ler o banco.
- Constantes: `src/world/quests/17-expiracao-trajes.ts`. Suíte: `src/scenarios/quests/q17-expiracao-trajes.ts`. Comando: `npm run quest -- 17`.

## Divergências suspeitas no Go

Não há carimbo nem varredura: o traje fica permanente, e a montaria só vence no relog. Issue [w2pp-OpenWYD#443](https://github.com/Jean1dev/w2pp-OpenWYD/issues/443), correção [w2pp-OpenWYD#444](https://github.com/Jean1dev/w2pp-OpenWYD/pull/444).
