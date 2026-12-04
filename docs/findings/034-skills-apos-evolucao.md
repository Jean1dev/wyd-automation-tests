# 034 — BM/FM: skills que não dá para aprender depois da evolução

**Status:** aberto, correção em PR.
**Issue:** [Jean1dev/w2pp-OpenWYD#439](https://github.com/Jean1dev/w2pp-OpenWYD/issues/439), correção [#441](https://github.com/Jean1dev/w2pp-OpenWYD/pull/441)
**Origem:** report de jogador [#16](https://github.com/Jean1dev/wyd-automation-tests/issues/16) ("BM/FM: pontos de skill's; pontos de habilidade das skills, não dá usar")
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `0a54fd1a`)

## O que acontece

O PR #435 (issue #433) já corrigiu os bônus de pontos: +112 no Arch, +1500 no Celestial, cap de maestria +1200 e o `SkillBonus` na conversão para Celestial.

Ainda falta uma correção no `learnSkill` (`tmserver/internal/handler/skill.go`). Ele aplica o nível exigido de cada skill do `ItemList.csv` a todos os tiers. Por exemplo, as skills 5052–5071 do BM pedem nível 45–219, e a 5003 Samaritano pede nível 87.

Um Celestial, Celestial CS ou Sub-Celestial recém-evoluído está no nível 0, então não aprende nenhuma skill que peça nível. BM e Foema dependem mais dessas skills (buffs, evocações e transformações), por isso o report veio deles.

## Comportamento esperado (legado)

- `_MSG_ApplyBonus.cpp:192`: o nível exigido só vale para Mortal e Arch.
- `_MSG_ApplyBonus.cpp:144-147`: para os tiers Celestiais, o custo da skill é comparado com 1500 fixos.

## Correção

O #441 ignora o nível exigido fora de Mortal/Arch, usa os 1500 para os Celestiais e impede que a subtração de pontos fique negativa. Não foi achado bug específico de BM/FM Mortal: o ganho de pontos por nível, o recálculo no login e o aprendizado batem com o legado.

## Como verificar

`npm run quest -- 13` e `npm run quest -- 14` (Celestial e Sub-Celestial) e, para a regressão do Mortal, `npm run scenario:bm-magia` e `npm run scenario:foema-black`.
