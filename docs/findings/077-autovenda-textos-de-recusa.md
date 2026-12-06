# 077 — Autovenda: recusas sem os textos do legado

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#491](https://github.com/Jean1dev/w2pp-OpenWYD/issues/491)
**Cenário:** `npm run quest -- 30 --case AT-02 --case AT-08 --case AT-09 --case AT-10 --case AT-11` ([docs/quests/30-autovenda-itens-chao.md](../quests/30-autovenda-itens-chao.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Report: `reports/2026-12-05T23-25-47-014Z-quest-30`. O comportamento está certo (sem loja, sem compra, nada sai do lugar), mas o aviso é `MessageBoxOk` com o código do `notice.go`, não o `MessagePanel` do legado.

| Caso | Horário (UTC) | Legado (Language.txt) | Go |
|---|---|---|---|
| AT-02 fora da cidade | 23:26:13 | 172 "Apenas na cidade." | `MessageBoxOk` 42 |
| AT-08 baú > 2e9 | 23:28:02 | 273 "Não é possível armazenar mais que 2 bilhões de Gold." | `MessageBoxOk` 44 |
| AT-09 inventário cheio | 23:28:44 | 86 "Não há espaço no inventário para realizar transações." | `MessageBoxOk` 45 |
| AT-10 DropItem / Sell do baú em autovenda | 23:29:06 / 23:29:09 | 170 "Não é possiível durante a auto venda." | `MessageBoxOk` 10 / nada |
| AT-11 retângulo proibido | 23:29:41 | 172 | `MessageBoxOk` 42 |
| AT-06 venda (ao vendedor) | 23:26:56 | 171 "O item foi vendido." | `MessageBoxOk` 46 (o caso passa; só nota) |

## Onde corrigir

`d.notify` → `d.sendClientMessage` com os textos do `Language.txt` em `handler/autotrade.go` e `handler/item.go:41-44`; `sell` com MyType 2 em autovenda.
