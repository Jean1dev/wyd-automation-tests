# 31 — Pesadelos

Os Pesadelos Normal (Mortal), Místico (Arch) e Arcano (Celestial) abrem a cada 20 minutos: N às :00/:20/:40, M às :05/:25/:45, A às :10/:30/:50. A entrada vale nos 4 primeiros minutos, os mobs nascem no minuto 4 e o mapa é limpo no minuto 19. O caso de teste é a [#34](https://github.com/Jean1dev/wyd-automation-tests/issues/34).

## Resumo

| Regra | Legado | Go (main `f0f79bf7`) |
|---|---|---|
| Tickets | Vol 173/174/175: Ind 3390–3392, Grupo 3324–3326 (`ItemList.csv`) | `handler/item.go:530-531` → `useNightmareScroll` |
| Origem | bloco de 128 do `TargetX/Y`: N (19,15), M (16,16), A (19,13); senão `_NN_Cant_Use_That_Here` (`_MSG_UseItem.cpp:2550-2560`) | `nightmare.go:129-132`, texto "Não é possível usar este item aqui." |
| Só o líder | `_NN_Party_Leader_Only` (`:2562-2567`) | `nightmare.go:133-136`, texto "Somente o líder do grupo pode usar este item." |
| Classe | "Entrada permitida somente à Mortais/Archs/Celestiais" (`:2569-2574`, `:2668`, `:2770`) | ✅ `nightmare.go:137-140` |
| Horário | relógio local, "Horário não permitido." (`:2576-2587`) | ✅ ciclo `nightmareOpening`/`tickNightmare` (`nightmare.go:22-77,141-148`) |
| NT do Arcano | "Entrada não permitida. Cheque sua quantidade de entradas com o comando /nt" (`:2786-2791`) | `nightmare.go:149-152`, texto "Saldo de entradas insuficiente; consulte /nt." |
| Limite | `PartyPesa[k] >= maxNightmare` (3) só com ticket de grupo (sempre no A) → `_NN_Night_Limited` "Há muitos jogadores." (`:2593-2600`) | `nightmare.go:153-162`, texto "Limite de entradas do Pesadelo atingido." |
| Entrada | `DoTeleport(PesaNPosStandard[0])` + `_MSG_StartTime` 240 − passados; grupo leva só a classe certa (`:2602-2630`) | ✅ `enterNightmare` (`nightmare.go:170-223`) |
| Escritura 5137 | NT += 13, sem cooldown (`:3291-3322`) | ✅ `useNightmareDeed` (`nightmare.go:225-235`), responde o saldo |
| Minuto 4 | com alguém no mapa: `_MSG_StartTime` 900 e `GenerateMob` (`ProcessSecMinTimer.cpp:1431-1490`) | ✅ `tickNightmare` (`nightmare.go:54-73`), StartTime 19×60 − passados |
| Minuto 19 | `DeleteMobMapa` + `ClearMapa` (DoRecall) (`ProcessSecMinTimer.cpp:1006-1035`, `Server.cpp:9628-9667`) | ✅ `clearNightmare` (`nightmare.go:79-100`) |
| Textos de recusa | `SendClientMessage` (MessagePanel com HEADER.ID 0) | `reject` usa `w.Send` (HEADER.ID = conn): o cliente 7662 descarta (`notice.go:105-111`) |

## Casos de uso

| ID | Caso | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|---|
| PS-01 | Mortal entra no N | Mortal no bloco (19,15) (`/erion`), minuto 0–3 | UseItem 3390 | teleporte para (1304,335); StartTime 240 − passados; ticket consumido | feliz (agenda) |
| PS-02 | Arch com N | Arch em `/erion` | UseItem 3390 | "Entrada permitida somente à Mortais"; item devolvido | controle |
| PS-03 | N fora da janela | Mortal em `/erion`, minuto 4–18 da rodada | UseItem 3390 | "Horário não permitido."; item devolvido | controle |
| PS-04 | Fora do bloco | Mortal em Armia | UseItem 3390 | `_NN_Cant_Use_That_Here`; item devolvido | controle |
| PS-05 | Membro não-líder | grupo de 2 Mortais; o membro em `/erion` | membro usa 3390 | `_NN_Party_Leader_Only`; item devolvido | controle |
| PS-06 | Grupo com Arch | líder Mortal + Arch + Mortal no grupo | líder usa 3324 na janela | líder e Mortal teleportados; Arch fica | borda (multi-bot) |
| PS-07 | 4º grupo | 4 Mortais com 3324 em `/erion`, ciclo novo | os quatro usam em sequência | três entram; o 4º: `_NN_Night_Limited`, item devolvido | borda (multi-bot) |
| PS-08 | Arch entra no M | Arch em Armia, minuto 5–8 | UseItem 3391 | teleporte para (1083,308) | feliz (agenda) |
| PS-09 | Celestial sem NT | Celestial NT 0 em `/azran`, minuto 10–13 | UseItem 3392 | "…Cheque sua quantidade de entradas com o comando /nt"; item devolvido | controle |
| PS-10 | Celestial com NT 1 | Celestial NT 1 em `/azran`, minuto 10–13 | UseItem 3392 | teleporte para (1204,152); `/nt` = 0 | feliz (agenda) |
| PS-11 | Escritura ×2 | 2× 5137 | usa as duas seguidas | `/nt` 0 → 13 → 26 | borda |
| PS-12 | Minuto 19 | dentro do N | espera o minuto 19 | mobs apagados; bot expulso | feliz (agenda) |
| PS-13 | Minuto 4 | dentro do N | espera o minuto 4 | mobs gerados; StartTime 900 | feliz (agenda) |

## Viabilidade do bot

- O horário é o relógio real do servidor, lido pelo `/nig` ("!!HHMMSS"). As rodadas se repetem a cada 20 min, então os casos de agenda esperam a janela (até 20 min) e não precisam do `/gm hour`/`/gm nightmare` ([w2pp-OpenWYD#476](https://github.com/Jean1dev/w2pp-OpenWYD/pull/476)). Nenhum caso mexe em estado global.
- Os comandos de teleporte do Go deixam no bloco certo: `/erion` (2461,2003) → N, `/armia` → M, `/azran` (2500,1716) → A.
- NT pela coluna `nightmare_entries` (migração 0024) e conferido com o `/nt` ("Você pode usar isto %d vezes.").
- PS-06/PS-07 não rodam no mesmo ciclo: o Go conta as entradas com ticket de grupo por ciclo, e o PS-06 gastaria uma das 3 vagas do PS-07.
- Constantes: `src/world/quests/31-pesadelos.ts`. Suíte: `src/scenarios/quests/q31-pesadelos.ts`. Comando: `npm run quest -- 31`.

## Divergências suspeitas no Go

As recusas saem com o HEADER.ID do conn (o cliente 7662 não mostra), e os textos de "fora do bloco", "só o líder", "NT 0" e "limite" diferem do legado (PS-02…05, PS-07, PS-09). O limite de 3 grupos, as entradas, o minuto 4 e o minuto 19 batem com o legado. Issue [w2pp-OpenWYD#495](https://github.com/Jean1dev/w2pp-OpenWYD/issues/495), finding [080](../findings/080-pesadelo-textos-de-recusa.md).
