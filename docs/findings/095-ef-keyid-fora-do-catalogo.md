# 095 — `EF_KEYID` fora do catálogo: portões do Castelo Zakum e Emblemas sem chave

**Status:** corrigido no [#562](https://github.com/Jean1dev/w2pp-OpenWYD/pull/562). Verificado no Railway em 2026-12-18, às 13:02 UTC: o boot loga `castle gates locked count=9`, e os casos ZK-01, ZK-03 e ZK-04 passam (tm-server `4c525cef`).
**Issue:** [Jean1dev/w2pp-OpenWYD#561](https://github.com/Jean1dev/w2pp-OpenWYD/issues/561)
**Cenário:** `npm run quest -- 36 --case ZK-01 --case ZK-03 --case ZK-04 --case ZK-05` ([docs/quests/36-gm-estado-global.md](../quests/36-gm-estado-global.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `a9bcdede`, com o #559)

## O que acontece

O reteste da [#557](https://github.com/Jean1dev/w2pp-OpenWYD/issues/557) rodou em 2026-12-18, entre 12:20 e 12:21 UTC, e nada mudou em relação ao [finding 093](093-zakum-portoes-sem-chave.md):
- **ZK-01:** `UpdateItem(10027, 1)` com o Emblema_do_Dragão não trouxe eco, `StartTime` nem texto, e a chave ficou.
- **ZK-03:** sem a chave, o portão ficou mudo.
- **ZK-04:** o portão não abre, mas sem o texto.

Só o ZK-05 (salas, #558) passou a funcionar. Os logs do tm-server mostram o `0x0374` recebido e nenhum frame de resposta. O boot de 2026-12-16 11:12 UTC loga `world items seeded count=49` e não loga `castle gates locked`.

## Causa

O `efName` de `tmserver/internal/content/catalog.go:93-114` não tem `"EF_KEYID": 39`. O `BaseEffects()` pula o token, e o `itemAbility(it, efKeyID)` (`handler/item.go:2069`) devolve 0 para os portões 757/758 e para os Emblemas 751–756. O `EF_KEYID` deles só existe no `ItemList.csv`. Com isso:
- o `LockCastleGatesBoot` não acha portão do castelo;
- o `updateItem` não desvia para o `openCastleGate`;
- o pedido cai no `openGate` de um portão já aberto, que sai calado.

Os testes do #559 injetam o `itemEffects` direto (`castle_test.go:120-127`), por isso passaram. É o mesmo tipo de defeito da #542 (`EF_VOLATILE` fora do `efName`).

## Onde corrigir

Pôr o `EF_KEYID` no `efName`. Para pegar esse tipo de defeito, criar um teste que carregue o `ItemList.csv` real e confira o `EF_KEYID` do 757 e do 751. Depois do deploy, o boot deve logar `castle gates locked`.
