# 037 — A cria invocada não ataca

**Status:** corrigido no [#500](https://github.com/Jean1dev/w2pp-OpenWYD/pull/500). Reteste de 2026-12-13 (deploy `484ca66`): a cria ataca e mata (MT-05/06/07, 15:57–16:00 UTC). O MT-05 ainda reprova por falta do texto de nível: ver o [finding 084](084-cria-nivel-sem-texto.md).
**Issue:** [Jean1dev/w2pp-OpenWYD#498](https://github.com/Jean1dev/w2pp-OpenWYD/issues/498)
**Cenário:** `npm run quest -- 18 --case MT-05` (também MT-06 e MT-07; [docs/quests/18-vida-montaria.md](../quests/18-vida-montaria.md)), caso de teste [#21](https://github.com/Jean1dev/wyd-automation-tests/issues/21)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

O pet da cria (face 315–344) aparece no login e segue o dono até o Campo de Treino, mas não golpeia os mobs que o dono ataca. Exemplo: em 2026-12-06, das 06:02 às 06:09 UTC, foram ~30 golpes do dono e nenhum eco de ataque com o pet como atacante. Como a cria não mata nada, o contador de abates (`stEffect[2].cValue`) não muda e a subida de nível por abate (`MobKilled.cpp:263-315`, portada em `mobkilled.go:160-230`) nunca é exercitada.

Com o dono armado e nível 31 (05:21–05:40 UTC), foram 22–26 mortes por caso, todas pelo dono.

## Comportamento esperado (legado)

O pet entra no `PartyList` do dono (`GenerateSummon`, `Server.cpp:2956`) e luta junto. As mortes dele contam para a cria, desde que o nível da cria seja menor que o do mob e menor que 100. O limiar é nível+25/35/45/55/65/75 nas crias 2330–2335 e nível+100 nas demais.

## Observação

No mesmo período, a Cria de Lobo 2332 nível 99 semeada no `Equip[14]` não foi invocada no login (MT-07, 2026-12-06 01:06 UTC). As de Porco foram. O caso passou a usar a Cria de Porco nível 99 (limiar 124), que exercita a mesma guarda.
