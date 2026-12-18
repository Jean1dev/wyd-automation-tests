# 090 — `/summonguild`: recusas sem o texto do legado

**Status:** corrigido no [#556](https://github.com/Jean1dev/w2pp-OpenWYD/pull/556). Verificado no Railway em 2026-12-18 (GU-07b e GU-07c ✅, tm-server `a9bcdede`).
**Issue:** [Jean1dev/w2pp-OpenWYD#552](https://github.com/Jean1dev/w2pp-OpenWYD/issues/552)
**Cenário:** `npm run quest -- 27 --case GU-07b --case GU-07c` ([docs/quests/27-guerra-guilda.md](../quests/27-guerra-guilda.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `3aa2300d`)

## O que acontece

- Em 2026-12-15T00:22:17Z, um membro comum (`GuildLevel` 0) mandou `/summonguild` em Armia e não recebeu nada. O legado responde "Uso restrito ao Mestre de Guilda.".
- Em 2026-12-15T00:23Z, o líder em (1690,1618), fora de vila, mandou `/summonguild`. Ele não recebeu nada, e o membro não se moveu. O legado responde "Não está disponível nesta área.".

O caminho feliz (GU-07) passa: o membro é trazido para perto do líder em Armia.

## Legado

`_MSG_MessageWhisper.cpp:910-914` (`_NN_Only_Guild_Master_Can`), `:918-922` e `:924-925` (`_NN_Cant_Use_That_Here`).

## Go

`handler/guild.go:339-342` junta as condições num `return` sem mensagem.

## Onde corrigir

Separar as condições e mandar cada texto com `sendClientMessage`, como o legado.
