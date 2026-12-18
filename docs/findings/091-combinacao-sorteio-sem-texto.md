# 091 — Combinação: sucesso e falha do sorteio sem o texto do legado

**Status:** corrigido no [#556](https://github.com/Jean1dev/w2pp-OpenWYD/pull/556). Verificado no Railway em 2026-12-18 (AGT-01, AY-02, AY-05 e OD-01 ✅, tm-server `a9bcdede`).
**Issue:** [Jean1dev/w2pp-OpenWYD#554](https://github.com/Jean1dev/w2pp-OpenWYD/issues/554)
**Cenário:** `npm run quest -- 29 --case AGT-01 --case AY-02 --case OD-01` ([docs/quests/29-composicoes.md](../quests/29-composicoes.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `3aa2300d`)

## O que acontece

- AGT-01 (2026-12-15T00:31Z): a Agatha falhou no sorteio. Chegou `CombineComplete 2`, e o estado ficou certo, mas nenhum texto veio.
- AY-02 (04:01:57–04:02:22Z): quatro falhas da Ailyn, sem texto.
- OD-01 (04:03:05Z): a composição celestial do Odin falhou, sem texto.

## Legado

- Agatha: `_MSG_CombineItemAgatha.cpp:105` (`_NN_Processing_Complete`) e `:122-125` (`_NN_CombineFailed`).
- Ailyn: `_MSG_CombineItemAilyn.cpp:128` e `:145-148`.
- Tiny: `_MSG_CombineItemTiny.cpp:113` e `:134`.
- Shany: `_MSG_CombineItemShany.cpp:99` e `:109`.
- Odin: "Falha ao combinar.  r/c" e "Sucesso ao combinar.  r/c" (`_MSG_CombineItemOdin.cpp:164-167`, `:194-195`, `:232-235`), além do `SendNotice(_SS_Combin_12Succ)` no sucesso das composições.

## Go

`handler/combine_variants.go` (Ailyn `:73/:85`, Tiny `:109/:120`, Agatha `:136/:145`, Shany `:160-167`) e `handler/combine_odin.go` (`odinComposicao` e as outras receitas) mandam só o `sendCombineComplete`.

## Onde corrigir

Mandar `msgProcessingComplete` (já existe em `circle.go:51`) e uma nova `msgCombineFailed` antes do sinal, como o legado. No Odin, usar os textos próprios.
