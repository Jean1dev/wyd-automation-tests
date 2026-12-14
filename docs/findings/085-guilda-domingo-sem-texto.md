# 085 — Guilda: recusa de domingo sem o texto do legado

**Status:** aberto.
**Issue:** [Jean1dev/w2pp-OpenWYD#546](https://github.com/Jean1dev/w2pp-OpenWYD/issues/546)
**Cenário:** `npm run scenario:guild` (GD-02)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `484ca66`)

## O que acontece

No domingo 2026-12-13 às 20:17:15 UTC, o líder (300M, Clan 7, cidadão) mandou `/create`. O servidor não criou a guilda, o que bate com o legado, mas também não mandou nenhuma mensagem. Report: `reports/2026-12-13T20-16-52-348Z-guild`.

## Legado

- `_MSG_MessageWhisper.cpp:220`: no domingo, `SendClientMessage(_NN_GUILDCREATEWEEK)`, texto 549 "Não é permitido criar guilda aos domingos!".
- `_MSG_InviteGuild.cpp:59`: no domingo, `SendClientMessage(_NN_NotEquip_Saturday)`, texto 390 "Não é possivel utilizar domingo.".

## Go

`guild.go:87` (`createGuild`) e `guild.go:45` (`inviteGuild`) fazem `return` sem mensagem.

## Ajuste no bot

O `scenario:guild` marca como ⏸️, aos domingos (UTC), os casos que criam a guilda (GD-02..08). Antes, o GD-02 reprovava pelo dia da semana.
