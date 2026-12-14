# 040 — Carbuncle (Merchant 120): o Go dá um buff de novato no lugar do CARBUNCLE_WIND

**Situação (2026-12-14): corrigido; a duração é informativa.** Depois do #501, o tipo 2 já sai com Time 64 no nível 100, como no legado. Os tipos 11, 9 e 15 ficam em Time 75 por causa do teto `AffectDuration.MaxTicks` da #229, contra 604 no legado. O dono decidiu manter o teto: o CB-04 virou um caso informativo, que aceita os dois valores nos buffs longos. Reteste: `reports/2026-12-12T23-20-24-636Z-quest-19`.
**Issue:** [Jean1dev/w2pp-OpenWYD#497](https://github.com/Jean1dev/w2pp-OpenWYD/issues/497)
**Cenário:** `npm run quest -- 19` ([docs/quests/19-servicos-npc.md](../quests/19-servicos-npc.md)), caso de teste [#22](https://github.com/Jean1dev/wyd-automation-tests/issues/22)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

| Caso | Horário (UTC) | Pré-condição | Legado | Go |
|---|---|---|---|---|
| CB-01 | 2026-12-06 05:41:39 | Mortal armazenado 99 | buffs 2/11/9/15 no nível 100, "Sente-se mais forte agora %s?" | "Apenas mortais iniciantes podem receber esta ajuda.", nenhum buff |
| CB-02 | 05:42:34 | Mortal armazenado 100 | `_NN_Level_Limit2` | "Apenas mortais iniciantes…" |
| CB-03 | 05:43:19 | Celestial armazenado 10 | `_NN_Level_Limit2` | "Apenas mortais iniciantes…" |
| CB-04 | 04:53:13 | Mortal armazenado 30 | Time 64/604/604/604, nível 100; o tipo 2 some em ~512 s | "Que a força esteja com você!"; tipo 2 com valor 20 e Time 75, tipos 9/11/15 com Time 45, nível 200; o tipo 2 some em 600 s (≈8 s por unidade) |

Reports: `reports/2026-12-06T04-22-21-604Z-quest-19` (CB-04) e as execuções de CB-01 a CB-03 às 05:41–05:43 UTC.

## Comportamento esperado (legado)

- `_MSG_Quest.cpp:110`: o byte 120 é o `CARBUNCLE_WIND`. Os templates `Ajudante`, `Ajudante_` e `Ajudante__` (Campo de Treino) têm esse byte e `SkillBar` diferente de 255.
- `_MSG_Quest.cpp:2365-2396`: aceita só Mortal ou Arch com `CurrentScore.Level < 100`; os outros ouvem `_NN_Level_Limit2`. Aplica `SetAffect(41/43/44/45, 400, 100)`.
- `Server.cpp:9230`: `Time = (AffectTime/4 + 1) × 400 / 100`, ou seja, 64 e 604. O Time cai 1 a cada 8 s.

## Comportamento atual (Go)

`handler/newbiequest.go:53-81`, `newbieHelperBuff`: atende só Mortal abaixo do nível 35. Aplica outros tempos e níveis, um valor de velocidade próprio, e tem a fala "Que a força esteja com você!".

## Nota de viabilidade

O Ajudante fica no Campo de Treino, que só deixa entrar até o nível 35. Para os casos acima disso, o bot entra no campo com nível 30, guarda o id do NPC, troca nível e classe no banco e manda o `MSG_Quest` pelo id, já que nenhum dos dois servidores confere a distância. Para um jogador normal, nível 36–99 só chega ao Carbuncle se houver outro NPC com o byte 120 fora do campo.
