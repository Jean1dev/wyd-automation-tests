# 073 — Pergaminho do Portal e Gema Estelar ignoram o bit 0x04 do AttributeMap

**Situação (2026-12-13): corrigido** no [#513](https://github.com/Jean1dev/w2pp-OpenWYD/pull/513). Reteste depois do deploy `484ca66`: a quest 28 passa toda, menos o UI-04 (⏸️, #487) (`reports/2026-12-12T22-17-40-325Z-quest-28`).
**Issue:** [Jean1dev/w2pp-OpenWYD#484](https://github.com/Jean1dev/w2pp-OpenWYD/issues/484)
**Cenário:** `npm run quest -- 28 --case TP-06 --case UI-06`; caso de teste [#31](https://github.com/Jean1dev/wyd-automation-tests/issues/31)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `f0f79bf7`)

## O que acontece

Report: `reports/2026-12-05T18-47-14-256Z-quest-28`.

| Caso | Horário (UTC) | Situação | Legado | Go |
|---|---|---|---|---|
| TP-06 | 18:47:54 | Portal 3430 ×3 em (2624,1724), arena de Azran (bit 0x04), ponto salvo em Erion | `_NN_Cant_Use_That_Here`, pilha 3 | teleportou para (2458,2004), pilha 2 |
| UI-06 | 18:48:47 | Gema 700 no mesmo tile | recusa | recusa, mas só porque o tile é cidade |

## Comportamento esperado (legado)

`_MSG_UseItem.cpp:1366-1373` (Gema) e `:1431-1438` (Portal): `GetAttribute(x, y) & 4` com nível < 1000 → recusa.

## Comportamento atual (Go)

`handler/item.go:914-949`: sem o teste do atributo (o `d.attrs` já existe, `dispatch.go:191`).

## Observação

O bloco do Campo de Armia com o bit (x 2380–2419, y 2076–2119) é área de quest: o servidor manda o `StartTime` e devolve o personagem para Armia, então o caso usa a arena de Azran. Por isso o UI-06 não separa o bit 0x04 do teste de cidade.
