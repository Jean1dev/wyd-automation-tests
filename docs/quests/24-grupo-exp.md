# 24 — Grupo e EXP compartilhada

Convite e aceite de grupo (`MSG_SendReqParty` 0x037F e `MSG_AcceptParty` 0x03AB), os limites de nível e de tamanho, e a EXP que os membros ganham quando outro membro mata um mob. Os casos são da [#27](https://github.com/Jean1dev/wyd-automation-tests/issues/27). Antes, a [w2pp-OpenWYD#467](https://github.com/Jean1dev/w2pp-OpenWYD/issues/467) documentou as flags do legado que o port assume (`docs/migration/flags-legado.md`, PR [#469](https://github.com/Jean1dev/w2pp-OpenWYD/pull/469)).

## Resumo

| Regra | Legado | Go (main `f0f79bf7`) |
|---|---|---|
| Nível comparado no convite | Mortal e Arch usam o `BaseScore.Level`; os outros tiers somam `MAX_CLEVEL` (199), dos dois lados (`_MSG_SendReqParty.cpp:66-67`) | nível cru, sem o `MAX_CLEVEL` (`handler/party.go:16-25`, "UNVERIFIED") |
| Nível comparado no aceite | o líder Celestial soma `MAX_CLEVEL+1` (200), quem aceita soma 199 (`_MSG_AcceptParty.cpp:95-96`) | mesma função do convite |
| Faixa | `[líder − PARTY_DIF, líder + PARTY_DIF)`, com `partydif 200` no gameconfig; passa também quem tem o mesmo ClassMaster ou nível ≥ 1000 (`_MSG_SendReqParty.cpp:69`, `_MSG_AcceptParty.cpp:98`) | `|a − b| < 100` (`party.go:12`). O valor 100 está no #469 como divergência registrada |
| Texto das recusas | `_NN_Party_Level_Limit` (215), `_NN_Other_Partys_Member` (119), `_NN_Not_Connected` (91), `_NN_Have_Own_Party_Already` (120); no aceite, `_NN_Partys_Full` (122) | ❌ só `return`, sem texto (`party.go:49-54`, `:87-92`) |
| Tamanho | `PartyList[MAX_PARTY]` com `MAX_PARTY` 12 (`Basedef.h:228`); o aceite do 13º recebe `_NN_Partys_Full` (`_MSG_AcceptParty.cpp:113-119`) | `addMember` devolve `false` e o aceite é ignorado (`party.go:90-92`) |
| EXP do kill | `MobKilled.cpp:405-590`: o kill é repartido entre o matador e cada membro **vivo** a até `HALFGRID` (16) tiles dele. Cada um ganha pelo **próprio** nível: `GetExpApply` do membro, `×450/(30+nível)`, divisores por tier, `×0,6` e eventos | ❌ só o matador (`handler/mobkilled.go:249-264`; `level/expreward.go:47-49` diz "Not modeled: the party split") |
| "Artefato" `UNK_3` | o bloco de repartição roda se `0 < ClassMaster ≤ MAX_PARTY`; os tiers são 1..5, então vale para todos. `NumMob` não entra na conta do membro, que usa o `isExp` dele (`MobKilled.cpp:411-427`, `:447`) | — |

Constantes e regras: `src/world/quests/24-grupo-exp.ts` (`legacyInviteOk`, `legacyAcceptOk`, `legacyMemberExp`). Testes em `tests/world/grupoExp.test.ts`.

## Casos de uso

Nível = nível armazenado (o cliente exibe +1).

| ID | Pré-condição | Ação do bot | Resultado esperado (legado) | Tipo |
|---|---|---|---|---|
| PT-01 | Líder Mortal 50, alvo Mortal 60 | convidar e aceitar | grupo formado; o líder recebe a linha `CNFAddParty` de um membro só, e o membro recebe a do líder | feliz |
| PT-02 | Líder Mortal 10; alvo Celestial 11 (210) e depois Celestial 10 (209) | convidar (e aceitar se for repassado) | lv 11: sem repasse, "Grupo é possível somente para jogadores com diferença de 200 níveis."; lv 10: repassado e aceito (209 < 210) | borda |
| PT-03 | Mortal 1 e Mortal 250 | convidar e aceitar | aceito (mesmo ClassMaster) | borda |
| PT-04 | Grupo com 12 membros (o `PartyList` cheio) | convidar o 13º e ele aceitar | o convite é repassado, mas o aceite recebe "O grupo está cheio." e não entra | borda |
| PT-05 | B é membro do grupo de C; D entrou e saiu | A convida B e depois o id de D | B: sem repasse, "Este jogador já é membro de um grupo."; D: "O jogador não está conectado." | controle |
| PT-06 | Grupo A (Mortal 5, matador) + B (Mortal 3), lado a lado no Campo de Treino | A mata Porcos/Águias | B ganha EXP pelo próprio nível em cada kill | feliz |
| PT-07 | O mesmo grupo, com B em Armia (a ~36 tiles) | A mata mobs | B não ganha EXP | controle |
| PT-08 | Líder Celestial 10; alvo Mortal 9 e depois Mortal 10 | convidar e aceitar | Mortal 9: repassado (9 ≥ 209 − 200), mas o aceite recusa (9 < 210 − 200) com o texto do limite; Mortal 10 entra | borda |

## Viabilidade do bot

- O personagem do runner é sempre o líder. As outras pontas são contas novas (`secondChar`), semeadas pelo banco. O PT-04 usa 14 contas.
- "Repassado" quer dizer que o alvo recebeu o 0x037F. "Entrou" quer dizer que o líder recebeu a linha `MSG_CNFAddParty` (0x037D) do membro (`P.parseCNFAddParty`). Os textos do legado vêm do `MessagePanel`, e o caso registra também os avisos numéricos do Go.
- A EXP vem do cliente de cada um, antes e depois de cada kill. O valor do legado para o membro (`legacyMemberExp`, com as flags que o port assume e o estado do Kefra lido no banco) entra só na nota: o critério é ganhar EXP (> 0) estando a ≤ 16 tiles do matador.
- O PT-07 cobre só o "fora do HALFGRID". O "membro morto" fica de fora porque a mesma condição (`Hp > 0`) está na mesma linha (`MobKilled.cpp:1272`).
- Comando: `npm run quest -- 24`.

## Divergências suspeitas no Go

1. A regra de nível ignora o `MAX_CLEVEL` dos Celestiais (PT-02 lv 11, PT-08 Mortal 9).
2. Nenhuma recusa manda texto (PT-02, PT-04, PT-05, PT-08).
3. O kill não reparte EXP no grupo (PT-06).

Os itens 1 e 2 estão na [w2pp-OpenWYD#488](https://github.com/Jean1dev/w2pp-OpenWYD/issues/488) (finding 060), e o item 3 na [w2pp-OpenWYD#489](https://github.com/Jean1dev/w2pp-OpenWYD/issues/489) (finding 061). Rodada de 2026-12-05: 3 ✅ e 5 ❌.

O `PARTY_DIF` 100 contra 200 está registrado no #469. Ele não decide nenhum caso desta suíte: os pares de tiers diferentes testados diferem por menos de 100 no nível cru.
