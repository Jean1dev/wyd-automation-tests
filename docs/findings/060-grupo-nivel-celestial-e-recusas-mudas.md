# 060 — Grupo: nível dos Celestiais sem MAX_CLEVEL e recusas sem texto

**Situação (2026-12-13): parcial.** O #504 corrigiu o nível dos Celestiais com MAX_CLEVEL, mas o `partyDif` do Go é 100 e o legado usa 200: PT-02 e PT-08 agora reprovam por recusar demais. Ver o [finding 082](082-grupo-party-dif-100.md) e a [#543](https://github.com/Jean1dev/w2pp-OpenWYD/issues/543). Reteste: `reports/2026-12-13T00-17-11-963Z-quest-24`.
**Issue:** [Jean1dev/w2pp-OpenWYD#488](https://github.com/Jean1dev/w2pp-OpenWYD/issues/488)
**Origem:** quest 24 ([#27](https://github.com/Jean1dev/wyd-automation-tests/issues/27)), casos PT-02, PT-04, PT-05 e PT-08
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

`partyLevelOK` (`handler/party.go:16-25`) compara o nível cru, sem o `MAX_CLEVEL`. Por isso, um Mortal 10 forma grupo com um Celestial 11 (PT-02), e um líder Celestial 10 forma grupo com um Mortal 9 (PT-08). Além disso, nenhuma recusa manda texto: membro de outro grupo, offline (PT-05) e grupo cheio (PT-04).

## Comportamento esperado (legado)

- `_MSG_SendReqParty.cpp:66-81`: no convite, os dois lados somam 199 fora de Mortal/Arch.
- `_MSG_AcceptParty.cpp:95-98`: no aceite, o líder soma 200 e quem aceita soma 199.
- A faixa é `[líder − 200, líder + 200)`.
- As recusas mandam os textos 215, 119, 91, 120, 121 e 122 do `Language.txt`.

## Como verificar

`npm run quest -- 24 --case PT-02 --case PT-04 --case PT-05 --case PT-08`
