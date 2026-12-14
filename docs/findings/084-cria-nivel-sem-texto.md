# 084 — Cria sobe de nível sem o texto do legado

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#545](https://github.com/Jean1dev/w2pp-OpenWYD/issues/545)
**Cenário:** `npm run quest -- 18 --case MT-05` ([docs/quests/18-vida-montaria.md](../quests/18-vida-montaria.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `484ca66`)

## O que acontece

Em 2026-12-13T15:57Z, uma Cria de Porco de nível 1 com 24 abates matou 2 porcos no Campo de Treino. A montaria subiu para o nível 2 com 1 abate, como no legado. O cliente só recebeu `MSG_MessageBoxOk` com o código 30, sem MessagePanel.

Até o deploy `484ca66` isto não aparecia, porque a cria não atacava ([#498](https://github.com/Jean1dev/w2pp-OpenWYD/issues/498), corrigida no #500).

## Legado

`MobKilled.cpp:312`: `SendClientMessage(summoner, g_pMessageStringTable[_NN_Mount_Level])`. É um MessagePanel com o texto 263 de `Language.txt`: "Sua montaria cresceu.".

## Go

`mobkilled.go:177`: `d.notify(w, s, NoticeMountLevel)`. O `notify` (`notice.go:103`) manda `MsgMessageBoxOk` com o valor do `Notice`, que é um identificador local (30) e não o número do legado.

## Correção sugerida

Usar `d.sendClientMessage(w, s, "Sua montaria cresceu.")`, em cp1252.
