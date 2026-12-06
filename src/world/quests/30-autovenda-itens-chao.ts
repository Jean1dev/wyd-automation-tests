// Quest 30 — Autovenda e itens no chão (docs/quests/30-autovenda-itens-chao.md).
//
// - Legado: _MSG_SendAutoTrade.cpp:21-121 (abre a loja com itens do baú), _MSG_ReqBuy.cpp:21-201 (compra),
//   _MSG_DropItem.cpp:21-147 (soltar no chão; com isDropItem 0 não faz nada depois das travas de :25-50).
//   Textos em Release/TMsrv/run/Language.txt (índices em Language.h).
// - Go (main f0f79bf7): handler/autotrade.go (sendAutoTrade :62-127, reqBuy :152-235), handler/item.go
//   (dropItem :30-74, getItem :78-122). Recusas saem como MessageBoxOk com o código do notice.go (iota).
// - Flags (w2pp-OpenWYD#469, docs/migration/flags-legado.md): o port não tem NewbieEventServer na autovenda
//   (abre sempre; o legado com 0 recusa com _NN_NEWBIEEVENTSERVER) e não tem isDropItem (equivale a 1). CityTax 5.

export const ITEM = {
  /** Elmo_de_Couro(N): item comum à venda. */
  elmo: 1101,
  /** Elmo_de_Couro(M): o item "declarado" no lugar do que está no baú (AT-05). */
  elmoM: 1102,
  /** Medalha_da_Guilda: lista negra do DropItem e da autovenda. */
  medalha: 508,
} as const;

/** EF_NOTRADE (ItemEffect.h:170): BASE_GetItemAbility soma o efeito da instância. */
export const EF_NOTRADE = 127;

/** Teto do preço por item (_MSG_SendAutoTrade.cpp:76). */
export const PRICE_MAX = 1_999_999_999;
/** Teto do gold (_MSG_ReqBuy.cpp:99). */
export const COIN_MAX = 2_000_000_000;
/** Abaixo disto não há imposto (_MSG_ReqBuy.cpp:141). */
export const TAX_THRESHOLD = 100_000;
/** CityTax de todas as vilas: Guild.txt do legado e city.go:62 do Go. */
export const CITY_TAX = 5;

/** Retângulos das cidades (BASE_GetVillage; city.go:22-28). */
export const VILLAGES = [
  { name: 'Armia', x1: 2052, y1: 2052, x2: 2171, y2: 2163 },
  { name: 'Azran', x1: 2432, y1: 1672, x2: 2675, y2: 1767 },
  { name: 'Erion', x1: 2448, y1: 1966, x2: 2476, y2: 2024 },
  { name: 'Nippleheim', x1: 3605, y1: 3090, x2: 3690, y2: 3260 },
  { name: 'Noatum', x1: 1036, y1: 1700, x2: 1072, y2: 1760 },
] as const;

export function village(x: number, y: number): number {
  return VILLAGES.findIndex((v) => x >= v.x1 && x <= v.x2 && y >= v.y1 && y <= v.y2);
}

/** O retângulo sem loja dentro de Armia (_MSG_SendAutoTrade.cpp:57). */
export function inForbiddenRect(x: number, y: number): boolean {
  return x >= 2123 && x <= 2148 && y >= 2139 && y <= 2157;
}

/** Onde o bot fica em cada caso de posição. */
export const SPOT = {
  /** Fora de Armia, ao sul do limite (y > 2163). */
  outside: { x: 2095, y: 2172 },
  /** Dentro do retângulo proibido. */
  forbidden: { x: 2135, y: 2148 },
} as const;

/** Imposto e o que o baú do vendedor ganha (_MSG_ReqBuy.cpp:138-160). */
export function saleSplit(price: number, tax = CITY_TAX): { tax: number; net: number } {
  const t = price >= TAX_THRESHOLD ? Math.trunc(price / 100) * tax : 0;
  return { tax: t, net: price - t };
}

/** Textos do legado (Language.txt), mandados com SendClientMessage (MessagePanel). */
export const TEXT = {
  onlyVillage: 'Apenas na cidade.', // _NN_OnlyVillage 172
  cantWhenAutoTrade: 'Não é possiível durante a auto venda.', // _NN_CantWhenAutoTrade 170
  cantMoveItem: 'Este item não pode ser movimentado.', // _NN_Cant_MoveItem 379
  cantGetMore2G: 'Não é possível armazenar mais que 2 bilhões de Gold.', // _NN_Cant_get_more_than_2G 273
  noSpaceToTrade: 'Não há espaço no inventário para realizar transações.', // _NN_You_Have_No_Space_To_Trade 86
  itemSold: 'O item foi vendido.', // _NN_ItemSold 171
  medalCantDrop: 'Este item não pode ser descartado.', // _NN_Guild_Medal_Cant_Be_Droped 73
  newbieEventServer: 'Recomendado somente no servidor novato.', // _NN_NEWBIEEVENTSERVER 492
} as const;

/** Códigos do MessageBoxOk do Go (handler/notice.go, iota em main f0f79bf7). */
export const GO_NOTICE = {
  cantAutoTrade: 10,
  onlyVillage: 42,
  notEnoughMoney: 43,
  cantGetMore2G: 44,
  noSpaceToTrade: 45,
  itemSold: 46,
} as const;
