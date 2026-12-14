# 050 — Baú: recusa de 2G sem o texto do legado e TradingItem negado sem o sinal 412

**Situação (2026-12-13): corrigido** no [#511](https://github.com/Jean1dev/w2pp-OpenWYD/pull/511). Reteste depois do deploy `484ca66`: SH (quest 22) passam, menos o SH-09 (finding 081) e o SH-10 (#468) (`reports/2026-12-12T23-52-05-754Z-quest-22`).
**Issue:** [Jean1dev/w2pp-OpenWYD#485](https://github.com/Jean1dev/w2pp-OpenWYD/issues/485)
**Origem:** quest 22 (CG-03, CG-05, CG-07, CG-08), `reports/2026-12-05T18-36-22-527Z-quest-22`
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

- Depósito ou retirada que passa de 2G: o Go recusa certo, mas manda `MessageBoxOk` com o código local 14 (`NoticeCargoFull`, `handler/cargo.go:53-55,85-87`). O legado manda o texto `_NN_Cant_get_more_than_2G` no MessagePanel (`_MSG_Deposit.cpp:38-53`, `_MSG_Withdraw.cpp:38-52`).
- `MSG_TradingItem` para o baú longe do Guarda_Carga, ou com o `WarpID` de um mercador: nada move nos dois, mas o Go não manda o sinal 412 (`handler/item.go:2594-2596`; legado `_MSG_TradingItem.cpp:45-71`). A exceção do HT com a skill 0x2000 também não foi portada.

## Como verificar

`npm run quest -- 22 --case CG-03 --case CG-05 --case CG-07 --case CG-08`
