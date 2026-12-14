# 080 — Pesadelos: recusas invisíveis e textos diferentes do legado

**Situação (2026-12-13): corrigido** no [#505](https://github.com/Jean1dev/w2pp-OpenWYD/pull/505). Reteste depois do deploy `484ca66`: PS-01…12 passam (o PS-07 sozinho no ciclo, às 03:15 UTC) (`reports/2026-12-13T03-15-54-452Z-quest-31`).
**Issue:** [Jean1dev/w2pp-OpenWYD#495](https://github.com/Jean1dev/w2pp-OpenWYD/issues/495)
**Cenário:** `npm run quest -- 31 --case PS-02 --case PS-03 --case PS-04 --case PS-05 --case PS-07 --case PS-09` ([docs/quests/31-pesadelos.md](../quests/31-pesadelos.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

| Caso | Horário (UTC) | Legado (MessagePanel ID 0) | Go |
|---|---|---|---|
| PS-02 | 2026-12-05 23:49:36 | "Entrada permitida somente à Mortais" | mesmo texto, HEADER.ID 1 |
| PS-03 | 2026-12-05 23:49:45 | "Horário não permitido." | mesmo texto, HEADER.ID 1 |
| PS-04 | 2026-12-05 23:49:55 | "Não está disponível nesta área." | "Não é possível usar este item aqui." |
| PS-05 | 2026-12-05 23:50:12 | "Uso restrito ao líder do grupo." | "Somente o líder do grupo pode usar este item." |
| PS-07 | 2026-12-06 00:21:08 | "Há muitos jogadores." | "Limite de entradas do Pesadelo atingido." |
| PS-09 | 2026-12-06 00:30:02 | "Entrada não permitida. Cheque sua quantidade de entradas com o comando /nt" | "Saldo de entradas insuficiente; consulte /nt." |

Todas as recusas saem com o HEADER.ID do conn, e o cliente 7662 descarta esses painéis. O item volta e não há teleporte, como no legado.

## Legado

`_MSG_UseItem.cpp:2548-2866`; `Language.txt` 96, 229 e 349.

## Go

`handler/nightmare.go:121-124` (`reject` com `w.Send`) e textos em `:130,134,150,160`.

## Onde corrigir

`reject` com `sendClientMessage` e os textos do legado.
