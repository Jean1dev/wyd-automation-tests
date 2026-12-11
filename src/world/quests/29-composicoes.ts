// Quest 29 — Composições (docs/quests/29-composicoes.md). Esta rodada cobre o Alquimista Odin (OD-06 a OD-10 e OD-12).
//
// Legado: _MSG_CombineItemOdin.cpp + GetMatchCombineOdin (GetFunc.cpp:551). O pedido MSG_CombineItemOdin (0x02D2) leva as
// receitas fixas de 7 itens nas posições 0..6; o resultado cai em InvenPos[0]. A chance de cada receita é g_pOdinRate[combine]
// (e o legado só ignora o sorteio com LOCALSERVER); o port usa as chances reais. O servidor confere a distância? Não: o bot
// manda o pacote sem andar até o NPC, como no Ehre (quest 16).
export const RUNES = {
  /** Pedra da Fúria (combine 5): 5125,5115,5111,5112,5120,5128,5119. */
  furia: [5125, 5115, 5111, 5112, 5120, 5128, 5119],
  /** Secretas (combines 6..9): Água 5334, Terra 5335, Sol 5336, Vento 5337. */
  agua: [5126, 5127, 5121, 5114, 5125, 5111, 5118],
  terra: [5131, 5113, 5115, 5116, 5125, 5112, 5114],
  sol: [5110, 5124, 5117, 5129, 5114, 5125, 5128],
  vento: [5122, 5119, 5132, 5120, 5130, 5133, 5123],
  /** Cristais 421..427 em ordem (combine 10 → Semente de Cristal 4032). */
  cristais: [421, 422, 423, 424, 425, 426, 427],
} as const;

export const OUT = { pistaDeRunas: 5134, furia: 3020, agua: 5334, terra: 5335, sol: 5336, vento: 5337, semente: 4032 } as const;
export const INVALID_ITEM = 747;
