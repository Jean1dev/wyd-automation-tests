// HEADER.Type usados pelos bots (tmserver/internal/protocol/types.go).
export const Op = {
  // Cliente → servidor
  AccountLogin: 0x020d,
  AccountSecure: 0x0fde, // PIN (também é o ack S→C)
  CreateCharacter: 0x020f,
  DeleteCharacter: 0x0211,
  CharacterLogin: 0x0213,
  CharacterLogout: 0x0215,
  Action: 0x036c, // movimento (C↔S); S→C com Effect=1 é teleporte
  Action2: 0x0366,
  Action3: 0x0368,
  Attack: 0x0367,
  AttackOne: 0x039d,
  AttackTwo: 0x039e,
  Restart: 0x0289, // reviver após a morte
  NoViewMob: 0x0369, // pede o CreateMob de uma entidade que o cliente não conhece
  ApplyBonus: 0x0277, // distribuir ponto de atributo
  ReqShopList: 0x027b, // clicar num NPC mercador
  Buy: 0x0379, // comprar do NPC (C↔S; o eco S→C traz o gold novo)
  UseItem: 0x0373, // usar item do inventário (clique direito)
  SetShortSkill: 0x0378, // barras de skill (S→C: Skill1[4] + Skill2[16]; Pedra Misteriosa, _MSG_UseItem.cpp:3256)
  Quest: 0x028b, // falar com NPC de quest (MSG_STANDARDPARM2)
  TradingItem: 0x0376, // mover item entre inventário e equipamento (C↔S; o servidor ecoa)
  Sell: 0x037a, // vender item do inventário ao NPC (C↔S)
  ReqTeleport: 0x0290, // pisou num tile de teleporte (só header)
  MasterGriff: 0x0ad9, // viagem do Mestre Grifo (MSG_STANDARDPARM2: WarpID, Ty)
  Trade: 0x0383, // troca entre jogadores (C↔S; o servidor repassa a oferta ao outro lado)
  QuitTrade: 0x0384, // cancela a troca (C↔S; S→C também fecha a janela depois da troca)
  SendReqParty: 0x037f, // convite de grupo (C↔S; o servidor repassa ao convidado)
  AcceptParty: 0x03ab, // aceitar o convite de grupo
  InviteGuild: 0x03d5, // recrutar para a guilda (MSG_STANDARDPARM2: TargetID, InviteType); entra direto, sem aceite
  GetItem: 0x0270, // pegar item do chão (ItemID = id do chão + 10000)
  DropItem: 0x0272, // largar item do inventário no chão
  War: 0x0e0e, // MSG_War (Basedef.h:1618, STANDARDPARM2: Guild, Enemy)
  GuildAlly: 0x0e12, // MSG_GuildAlly (Basedef.h:1654, Guild, Ally)
  SendWarInfo: 0x03a8, // MSG_SendWarInfo (messages: 936, S→C)
  CombineItem: 0x03a6, // combinação do Compositor (Basedef.h:2328, 166 | GAME2CLIENT | CLIENT2GAME)
  CombineItemLindy: 0x02c3, // combinação da Lindy (MSG_CombineItem: Item[8] + InvenPos[8])
  CombineItemOdin: 0x02d2, // combinação do Alquimista Odin (mesmo corpo MSG_CombineItem)
  CombineItemAlquimia: 0x02e1, // combinação da Alquimia do Hunter (Basedef.h:2335, 225 | CLIENT2GAME; mesmo corpo MSG_CombineItem)
  CombineItemAilyn: 0x03b5, // combinação da Ailyn (Basedef.h:2341, 181 | GAME2CLIENT | CLIENT2GAME; mesmo corpo MSG_CombineItem)
  CombineItemTiny: 0x03c0, // combinação do Tiny (Basedef.h:2329, 192 | GAME2CLIENT | CLIENT2GAME; mesmo corpo MSG_CombineItem)
  CombineItemAgatha: 0x03ba, // combinação da Agatha (Basedef.h:2342, 186 | GAME2CLIENT | CLIENT2GAME; mesmo corpo MSG_CombineItem)
  CombineItemShany: 0x02c4, // combinação da Shany (Basedef.h:2331, 196 | CLIENT2GAME)
  CombineItemEhre: 0x02d3, // combinação do Ehre (_MSG_CombineItemEhre, mesmo corpo MSG_CombineItem)
  MessageChat: 0x0333,
  MessageWhisper: 0x0334,
  Ping: 0x03a0,
  PKMode: 0x0399, // tecla K: consentimento de PvP (MSG_STANDARDPARM, Parm ≠ 0 liga)
  ReqRanking: 0x039f, // duelo (MSG_STANDARDPARM2: Parm1 alvo/desafiante, Parm2 0 = pedido 1x1, 4 = aceite; o servidor repassa o pedido)

  // Servidor → cliente
  MessagePanel: 0x0101,
  MessageBoxOk: 0x0102,
  CNFAccountLogin: 0x010a,
  CNFNewCharacter: 0x0110,
  CNFDeleteCharacter: 0x0112,
  CNFCharacterLogin: 0x0114,
  CNFCharacterLogout: 0x0116,
  CharacterLoginFail: 0x0119,
  NewCharacterFail: 0x011a,
  DeleteCharacterFail: 0x011b,
  AlreadyPlaying: 0x011c,
  StillPlaying: 0x011d,
  AccountSecureFail: 0x0fdf,
  CreateMob: 0x0364,
  CreateMobTrade: 0x0363,
  RemoveMob: 0x0165,
  UpdateScore: 0x0336,
  UpdateEtc: 0x0337,
  SetHpMp: 0x0181,
  SetHpDam: 0x018a,
  Motion: 0x036a,
  ExpPanel: 0x5000,
  ShopList: 0x017c, // lista da loja (o Carry do NPC)
  SendItem: 0x0182, // atualiza um slot do inventário
  UpdateCarry: 0x0185, // inventário inteiro (Carry[64]) + gold, depois da troca
  CNFCheck: 0x0386, // troca: o servidor aceitou a minha confirmação
  DecayItem: 0x016f, // item do chão sumiu (u32 ItemID)
  CNFGetItem: 0x0171, // pegou o item do chão: u32 slot do inventário
  CNFDropItem: 0x0175, // largou o item: u32 slot do inventário esvaziado
  StartTime: 0x03a1, // contador das arenas de quest e do duelo (legado)
  EnvEffect: 0x03a2, // efeito de área (muro do duelo): X1 Y1 X2 Y2 Effect EffectParm (u16)
  PKInfo: 0x0166, // estado PK/atacável de um jogador (MSG_STANDARDPARM, HEADER.ID = o jogador)
  CNFMobKill: 0x0338, // morte anunciada pelo legado (Hold@0 KilledMob u16@4 Killer u16@6 Exp i64@12)
  SendArchEffect: 0x03b4, // Arch criado: STANDARDPARM com o slot do novo personagem
  CombineComplete: 0x03a7, // resultado de combinação: STANDARDPARM 0 inválida, 1 sucesso, 2 falhou
  UpdateItem: 0x0374, // portão (MSG_UpdateItem: ItemID i32 = id do chão + 10000, State i32: 1 abrir, 3 trancar); o servidor ecoa quando o estado muda
  ChallangeConfirm: 0x028f, // desafio da zona de guilda (MSG_STANDARDPARM2: Parm1 = id do NPC no legado)
  SendAffect: 0x03b9, // buffs/debuffs do personagem: STRUCT_AFFECT[32] {Type u8, Value u8, Level u16, Time u32}
} as const;

export function opName(type: number): string {
  for (const [k, v] of Object.entries(Op)) if (v === type) return k;
  return `0x${type.toString(16).padStart(4, '0')}`;
}

/** Ids de entidade abaixo disto são jogadores (MAX_USER); acima, mobs e NPCs. */
export const MAX_USER = 1000;

/** Tick que o servidor descarta (SkipCheckTick); nunca enviar. */
export const SKIP_CHECK_TICK = 235543242;
