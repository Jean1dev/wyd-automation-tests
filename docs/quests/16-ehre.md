# 16 — Combinações do NPC Ehre

O Ehre combina itens na janela de composição (`MSG_CombineItemEhre`, opcode 0x2D3). Esta suíte cobre cinco das oito receitas, uma issue para cada:

- Pacote Oriharucon: [#11](https://github.com/Jean1dev/wyd-automation-tests/issues/11).
- Pedra Misteriosa: [#12](https://github.com/Jean1dev/wyd-automation-tests/issues/12).
- Traje de montaria: [#13](https://github.com/Jean1dev/wyd-automation-tests/issues/13).
- Restauração do traje de montaria: [#14](https://github.com/Jean1dev/wyd-automation-tests/issues/14).
- Troca de alma: [#15](https://github.com/Jean1dev/wyd-automation-tests/issues/15).

## Resumo

| Receita | Janela (posições 0 / 1 / 2) | Custo | Taxa | Resultado | Legado | Go |
|---|---|---|---|---|---|---|
| 1 Pacote Oriharucon | 697 Safira / 697 / item +9 ou mais (exceto 3338) | — | 100 | posição 2 vira 412 Poeira de Oriharucon, `EF_AMOUNT` 10 | `GetFunc.cpp:221`, `_MSG_CombineItemEhre.cpp:179-184` | ✅ `combine_variants.go:319` |
| 2 Pedra Misteriosa | runa 5110–5133 / runa / 413 Lactolerium com 10 ou mais | — | 100 | posição 2 vira 4148, `EF_AMOUNT` 10 | `GetFunc.cpp:224`, `.cpp:186-191` | ❌ índice ≥ 5000 recusado (`match.go:59`) |
| 6 Traje de montaria | montaria 2360–2389 / traje 4190–4199 | 1.000.000 de gold | 100 | montaria com `stEffect[2].cValue = 11 + (traje − 4190)` | `GetFunc.cpp:236`, `.cpp:305-310` | ✅ `:340` |
| 7 Restauração | montaria 2360–2389 / 4899 Restaurador | 1.000.000 de gold | 100 | montaria com `stEffect[2].cValue = 0` | `GetFunc.cpp:239`, `.cpp:312-317` | ✅ `:343` |
| 8 Troca de alma | três pedras 2441–2444 | — | 100 | `extra.Soul` conforme a ordem; só 10 ordens valem | `GetFunc.cpp:242`, `.cpp:321-349` | ⚠️ ordem inválida zera a alma (`:308`) |

Regras comuns:
- Os itens são consumidos antes da rolagem (`.cpp:85-92`).
- Um 747 (Coroa de Atilla) em qualquer posição bloqueia todas as receitas (`GetFunc.cpp:193`).
- A rolagem é `rand()%115`, com −15 a partir de 100, então a taxa 100 nunca falha.
- Nem o legado nem o Go conferem a distância até o NPC.

As receitas 3/4 (Pedra Espiritual/Amunrá) e 5 (Refinação abençoada purificada) ficam fora desta suíte: dependem de chance (40/10 %) ou de um personagem Celestial com 5M de exp.

### Ordens da troca de alma

| Pedras | Alma |
|---|---|
| 2441 ×3 (Diamante) | 8 |
| 2442 ×3 (Esmeralda) | 11 |
| 2443 ×3 (Coral) | 14 |
| 2444 ×3 (Garnet) | 7 |
| 2441, 2442, 2443 | 10 |
| 2441, 2443, 2444 | 17 |
| 2442, 2443, 2444 | 2 |
| 2442, 2441, 2443 | 3 |
| 2443, 2442, 2444 | 5 |
| 2444, 2441, 2443 | 4 |

Qualquer outra ordem consome as pedras e, no legado, deixa a alma como estava.

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| EH-01 | Pacote Oriharucon | 697, 697, Lança_Curva +9 | combinação no Ehre | 697 somem; Lança vira 412 ×10 | feliz |
| EH-02 | Pacote Oriharucon com item +8 | 697, 697, Lança +8 | combinação | recusa (`CombineComplete` 0); nada muda | controle |
| EH-03 | 747 na janela | receita do EH-01 + 747 na posição 3 | combinação | recusa; nada muda | controle |
| EH-04 | Pedra Misteriosa | 5110, 5111, 413 ×10 | combinação | runas somem; 413 vira 4148 ×10 | feliz |
| EH-05 | Pedra Misteriosa com 9 Lactolerium | 5110, 5111, 413 ×9 | combinação | recusa; nada muda | borda |
| EH-06 | Traje de montaria | 2360 Porco, 4190, 1.000.000 de gold | combinação | traje some; gold 0; Porco com `eff[2]` = 11 | feliz |
| EH-07 | Traje sem gold | idem, 999.999 de gold | combinação | recusa; nada muda | controle |
| EH-08 | Último traje | 2360, 4199, 1.000.000 | combinação | Porco com `eff[2]` = 20 | borda |
| EH-09 | Restauração | Porco com `eff[2]` = 11, 4899, 1.000.000 | combinação | 4899 some; gold 0; `eff[2]` = 0 | feliz |
| EH-10 | Restauração sem gold | idem, 999.999 | combinação | recusa; nada muda | controle |
| EH-11 | Troca de alma | 2441 ×3, alma 0 | combinação | pedras somem; alma 8 | feliz |
| EH-12 | Troca de alma mista | 2441, 2442, 2443, alma 8 | combinação | pedras somem; alma 10 | feliz |
| EH-13 | Ordem não reconhecida | 2441, 2441, 2442, alma 8 | combinação | pedras somem; alma continua 8 | borda |

## Viabilidade do bot

- Cada caso usa um personagem novo, com os ingredientes semeados pelo banco nos slots 20+ do inventário, o gold em `coin` e a alma em `soul`.
- O bot manda o `MSG_CombineItemEhre` sem andar até o NPC, espera o `CombineComplete`, reconecta e confere o banco.
- Constantes: `src/world/quests/16-ehre.ts`. Suíte: `src/scenarios/quests/q16-ehre.ts`. Comando: `npm run quest -- 16 [--case EH-NN]`.

## Divergências suspeitas no Go

- **Pedra Misteriosa nunca combina.** `MatchEhre` recusa índices ≥ `world.MaxItem` (5000, o tamanho do `pItem[]`), e as runas são 5110–5133. Isso vira o EH-04. Issue [w2pp-OpenWYD#445](https://github.com/Jean1dev/w2pp-OpenWYD/issues/445), correção [w2pp-OpenWYD#446](https://github.com/Jean1dev/w2pp-OpenWYD/pull/446).
- **Troca de alma com ordem inválida zera a alma.** `e.Soul = ehreSoul(...)` grava 0 quando a ordem não está entre as 10 do legado. Isso vira o EH-13. Issue [w2pp-OpenWYD#438](https://github.com/Jean1dev/w2pp-OpenWYD/issues/438), correção [w2pp-OpenWYD#440](https://github.com/Jean1dev/w2pp-OpenWYD/pull/440).
- O Go não manda os textos do legado ("Processing complete", falha com a taxa) e não faz o emote da receita 5. Só o `CombineComplete` chega ao cliente.
