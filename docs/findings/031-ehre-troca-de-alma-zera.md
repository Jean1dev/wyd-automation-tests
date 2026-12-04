# 031 — Ehre: troca de alma em ordem não reconhecida zera a alma

**Situação (2026-12-04): corrigido.** Reteste depois do deploy `b37eef5a` (13:40 UTC) passa: `reports/2026-12-04T13-40-44-519Z-quest-16` e `reports/2026-12-04T13-44-56-799Z-quest-17`.

**Status:** corrigido.
**Issue:** [Jean1dev/w2pp-OpenWYD#438](https://github.com/Jean1dev/w2pp-OpenWYD/issues/438), correção [#440](https://github.com/Jean1dev/w2pp-OpenWYD/pull/440)
**Cenário:** `npm run quest -- 16 --case EH-13` ([docs/quests/16-ehre.md](../quests/16-ehre.md)); caso de teste [#15](https://github.com/Jean1dev/wyd-automation-tests/issues/15)
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `0a54fd1a`)

## O que acontece

Report: `reports/2026-12-04T13-02-59-530Z-quest-16/EH-13`.

| Caso | Horário (UTC) | Janela | Alma antes | Legado | Go |
|---|---|---|---|---|---|
| EH-11 | 13:06:23 | 2441 ×3 | 0 | 8 | 8 ✅ |
| EH-12 | 13:06:42 | 2441, 2442, 2443 | 8 | 10 | 10 ✅ |
| EH-13 | 13:07:02 | 2441, 2441, 2442 | 8 | pedras somem, alma 8 | pedras somem, **alma 0** |

## Comportamento esperado (legado)

- `Source/Code/TMSrv/_MSG_CombineItemEhre.cpp:321-349`: só 10 ordens mudam `extra.Soul`. Nas outras, as pedras já foram consumidas (`:85-92`) e a alma fica como estava.

## Comportamento antes da correção (Go)

- `tmserver/internal/handler/combine_variants.go:308`: `e.Soul = ehreSoul(...)`. `ehreSoul` devolve 0 para uma ordem desconhecida, e a alma vira `SOUL_NULL`.

## Onde corrigir

Manter `e.Soul` quando a ordem não for reconhecida (PR #440).
