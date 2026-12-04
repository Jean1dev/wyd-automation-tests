**Situação (2026-12-04, 18:21 UTC): SC-14 e SC-15 passam.** Com o deploy `f0f79bf7` (inclui o [#451](https://github.com/Jean1dev/w2pp-OpenWYD/pull/451), [~~#450~~](https://github.com/Jean1dev/w2pp-OpenWYD/issues/450)), o Kefra foi virado para derrotado com `npm run gm:kefra -- derrotado`: o `/kefra` levou a (3251,1696) com "Teleportado para Kefra.", o Urnammu respondeu "Você precisa de 2000 pontos de fama." e o portal do Deserto levou de (2365,3925) a (3252,1704). O Kefra voltou a vivo às 18:21:39 UTC. Relatórios: `reports/2026-12-04T18-20-55-281Z-quest-14` e `reports/2026-12-04T18-21-14-981Z-quest-14`.

**Situação (2026-12-04): SC-14/15 seguem ⏸️; pedido de um comando de GM para virar o estado do Kefra: [#450](https://github.com/Jean1dev/w2pp-OpenWYD/issues/450).**

**Situação (2026-10-26): corrigido em w2pp-OpenWYD#426 ("fix(celestial): salva a classe da ficha ativa"), verificado com `npm run quest -- 14 --case SC-08`/`SC-09` às 12:53–12:54 UTC: depois da 4148 e do relog o banco tem `class` 2 (BM) no Sub e `class` 0 (TK) na volta ao Celestial, SC-08/09 ✅. Só SC-14/15 (Kefra derrotado) seguem ⏸️ pelo estado do mundo.**

**Situação (2026-10-22): reaberto após w2pp-OpenWYD#415 (55cbf4a3), verificado com `npm run quest -- 14`: a Pedra Misteriosa 4148 troca a ficha, mas a classe ativa não é salva (coluna `class` fora do save), SC-08/09 ❌; o `/kefra` e o portal do Deserto com o Kefra vivo batem com o legado (SC-12/13); os casos com o Kefra derrotado (SC-14/15) ficam ⏸️ porque o mundo está com o Kefra vivo. [#410](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410) reaberta.**

**Situação (2026-10-22): parcialmente corrigido em w2pp-OpenWYD#411 (2866b8c), verificado com `npm run quest -- 14`: criação do Sub, Urnammu e ficha 2 persistida; a Pedra Misteriosa 4148 e o caminho Deserto → Kefra seguem pendentes (#410).**

# 023 — Sub-Celestial ausente: criação pela 5338 e Urnammu

**Status:** corrigido (w2pp-OpenWYD#411, #415 e #426), verificado por inteiro em 2026-12-04 (SC-14/15 com o `/gm kefra` do #451).
**Issue:** [Jean1dev/w2pp-OpenWYD#410](https://github.com/Jean1dev/w2pp-OpenWYD/issues/410) (relacionada a #407)
**Cenário:** `npm run quest -- 14` (casos em [docs/quests/14-sub-celestial.md](../quests/14-sub-celestial.md))
**Servidor:** `Jean1dev/w2pp-OpenWYD`, tmServer Go (main `b392705`)

## O que acontece

Confirmado no Railway em 2026-10-18 (`reports/2026-10-18T22-*-quest-14`). Celestial semeado pelo banco (class_master 3
ou 4, armazenado 120, Sephirot no Equip[11]):

| Caso | Horário (UTC) | Go |
|---|---|---|
| SC-03 | 22:03:58 | ❌ 5338 → notice 39; continua Celestial (3), Sephirot 1762 e 5338 ficam |
| SC-06 | 22:05:25 | ❌ Urnammu (id 12901) sem resposta; Fama 2500 e Sephirot 1763 ficam |

Os controles SC-01/02/04/05/07 passam no vácuo (nada acontece).

Para chegar ao Urnammu (3232,1685) o bot semeia o ponto da Gema Estelar (`save_x/save_y`) em (3235,1688) e usa o
Pergaminho_do_Teleporte (699): o Go não tem o teleporte Deserto → Kefra do legado e o `/kefra` vai para outro lugar.

## Comportamento esperado (legado)

- Criar o Sub: `_MSG_UseItem.cpp:3029-3085` (ramo `CELESTIAL` do Vol 211).
- Urnammu: `_MSG_Quest.cpp:1247-1311`.

## Comportamento atual (Go)

- A 5338 não tem caso (notice 39); o `useIdealStone` (1742) só aceita Arch (`handler/item.go:509`).
- O Merchant 76 não tem rota no `quest` (`handler/misc.go:142-260`).
- Não existe a ficha `SaveCelestial[1]` no personagem nem no banco.

## Onde corrigir

Ficha do Sub persistida, ramo `CELESTIAL` da 5338, rota do Urnammu e o teleporte para o Continente desconhecido.
Detalhes na issue.
