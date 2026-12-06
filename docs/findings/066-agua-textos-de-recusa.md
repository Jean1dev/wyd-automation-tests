# 066 — Água: recusas do pergaminho sem os textos do legado

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#474](https://github.com/Jean1dev/w2pp-OpenWYD/issues/474)
**Cenário:** `npm run quest -- 25 --case AQ-02 --case AQ-03 --case AQ-04` ([docs/quests/25-pergaminho-agua-m.md](../quests/25-pergaminho-agua-m.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

| Caso | Horário (UTC) | Legado (MessagePanel) | Go |
|---|---|---|---|
| AQ-04 fora da origem | 14:51:26 | "Não está disponível nesta área." | `MessageBoxOk` código 39 |
| AQ-02 membro do grupo | 14:52:07 | "Uso restrito ao líder do grupo." | `MessageChat` "Somente o líder do grupo pode usar o pergaminho." |
| AQ-03 sala ocupada | 14:52:32 | "Outros jogadores já estão realizando esta quest." | `MessageChat` "<A> e mais 0 jogador(es) estão nesta sala." |

Nos três casos o item volta (`SendItem`) e não há teleporte, como no legado.

## Legado

`_MSG_UseItem.cpp:1750-1776` e `Release/TMsrv/run/Language.txt` 96, 229 e 295.

## Go

`handler/water.go:79-114` (`waterRefuse`). O Go também recusa uma sala vazia enquanto o timer corre. O legado só olha quem está dentro.

## Onde corrigir

`waterRefuse` com `sendClientMessage` e os textos do `Language.txt`.
