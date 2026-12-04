# 033 — Celestial "não ganha exp": curva placeholder e EXP por kill fora do legado

**Situação (2026-12-04): corrigido para a paridade com o legado** no #442 (deploy `b37eef5a`). A quest 13 foi ajustada à curva real e passou a caçar os ChaosOrc__ (nível 290, (2220,2144), ~80–95 de EXP por kill), porque os dragões (nível ~94) não dão EXP a um Celestial, como no legado. Reteste: quest 13 com 10 ✅ (`reports/2026-12-04T14-49-56-021Z-quest-13`) e quest 14 com 13 ✅ e 2 ⏸️. Acelerar o ritmo além do legado continua sendo decisão de balanceamento.

**Situação (2026-12-04, 16:37 UTC): ritmo ajustado no [#448](https://github.com/Jean1dev/w2pp-OpenWYD/pull/448)** ([#447](https://github.com/Jean1dev/w2pp-OpenWYD/issues/447)), deploy `2cf636d6`, por decisão do dono do projeto:
- `W2PP_CELESTIAL_EXP` (padrão 10) multiplica o EXP de kill dos tiers Celestiais.
- `W2PP_CELESTIAL_EXP_FLOOR` (padrão 100 %) dá a mobs de nível baixo, no mínimo, o EXP que dariam sem a penalidade de diferença de nível.

Com 1 e 0, volta ao legado. Para um Celestial novo, o primeiro nível leva ~802 kills de Ciclope (399), ~8.500 de ChaosOrc (290) e ~90.900 de Sombra_Novel (100). No jogo, o kill de ChaosOrc__ deu 2.160 de EXP (CL-02, 16:48 UTC; antes ~95). As quests 12, 13 e 14 passam (`reports/2026-12-04T16-*-quest-1{2,3,4}`).

**Status:** corrigido.
**Issue:** [Jean1dev/w2pp-OpenWYD#437](https://github.com/Jean1dev/w2pp-OpenWYD/issues/437), correção [#442](https://github.com/Jean1dev/w2pp-OpenWYD/pull/442)
**Origem:** report de jogador [#17](https://github.com/Jean1dev/wyd-automation-tests/issues/17) ("após virar celestial não ganha xp")
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `0a54fd1a`)

## O que acontece

- `tmserver/internal/level/nextlevel.go:59-83`: a curva do Celestial era um placeholder sintético (`celestialPlaceholderCurve`), marcado no próprio código como "do not ship". O array real `g_pNextLevel_2` está em `Source/Code/Basedef.cpp:696`. Ele começa em 20M de EXP para o primeiro nível.
- `level.ExpApply` (`level/level.go:116-136`) não aplica as regras do Celestial de `GetExpApply` (`GetFunc.cpp:1040-1050`): o atacante conta como nível 399, e sem a Lv40/Lv90 não há EXP nos níveis 39/89.

Kills para o primeiro nível de um Celestial novo (estimativa do PR #442):

| Mob (nível) | Legado | Go antes | Go com o #442 |
|---|---|---|---|
| Sombra_Novel (100) | 0 por kill, nunca sobe | 43 por kill, 465.117 kills | 0 por kill, nunca sobe |
| Verme_Dourado_ (300) | 4 por kill, 5.000.000 kills | 495 por kill, 40.405 kills | 124 por kill, 161.291 kills |
| Ciclope_Arq__ (399) | 2.852 por kill, 7.013 kills | 4.988 por kill, 4.010 kills | 2.494 por kill, 8.020 kills |

## Conclusão

O jogador vê a barra parada porque o EXP de kill de um Celestial é ínfimo perto do nível. No legado também é: lá o Celestial só sobe em mobs de nível alto, e mobs abaixo de ~203 não dão EXP. O #442 leva o Go à paridade.

Se a ideia é o Celestial subir mais rápido que no legado, isso é uma decisão de balanceamento separada, como o multiplicador do Campo de Treino no #383.

## Como verificar

`npm run quest -- 12` e `npm run quest -- 13` (a CL-02 mata dragões ao norte de Azran e confere o level up do Celestial).
