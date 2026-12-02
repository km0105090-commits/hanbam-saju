/**
 * 상품과 가격. 결제 금액은 반드시 서버에서 이 표로 확인합니다. (화면에서 보낸 금액을 그대로 믿지 않기)
 */
export const PRODUCTS = {
  newyear: { title: "2027 신년운세", price: 29900, guide: "연지" },
  love: { title: "연애사주", price: 29900, guide: "한결" },
  match: { title: "궁합사주", price: 34900, guide: "홍연" },
  one: { title: "한 가지 질문 풀이", price: 990, guide: "한밤" },
  life: { title: "인생사주", price: 44900, guide: "백운 선생" },
} as const;

export type ProductId = keyof typeof PRODUCTS;

/**
 * 묶음 상품. 결제 화면에서 단품 옆에 "같이 보면 할인"으로 보여 줘요.
 * 가격을 바꾸려면 price 만 고치면 돼요. (정가 합계·할인율은 자동 계산)
 */
export const BUNDLES = {
  "love-match": { title: "연애 + 궁합 묶음", items: ["love", "match"], price: 52900, line: "내 연애 흐름과 그 사람과의 궁합을 함께 열어요" },
  "newyear-life": { title: "신년운세 + 인생사주 묶음", items: ["newyear", "life"], price: 59900, line: "2027년 열두 달과 10년 대운의 큰 물길을 함께 열어요" },
  "love-match-newyear": { title: "연애 + 궁합 + 신년운세 묶음", items: ["love", "match", "newyear"], price: 74900, line: "내 연애, 그 사람과의 궁합, 2027년 열두 달까지 한 번에 열어요" },
  "newyear-life-love": { title: "신년운세 + 인생사주 + 연애 묶음", items: ["newyear", "life", "love"], price: 79900, line: "올해의 날씨, 10년의 물길, 연애의 결까지 한 번에 열어요" },
} as const satisfies Record<string, { title: string; items: readonly ProductId[]; price: number; line: string }>;

export type BundleId = keyof typeof BUNDLES;
export type SellableId = ProductId | BundleId;

/**
 * 각 상품 결제 화면에 같이 보여 줄 묶음 (2개 묶음 → 3개 묶음 순서).
 * 결제 화면은 "단품 / 2개 묶음(추천) / 3개 묶음" 세 줄로 보여 줘요. 기본 선택은 단품이에요.
 */
const BUNDLES_OF: Partial<Record<ProductId, BundleId[]>> = {
  love: ["love-match", "love-match-newyear"],
  match: ["love-match", "love-match-newyear"],
  newyear: ["newyear-life", "newyear-life-love"],
  life: ["newyear-life", "newyear-life-love"],
};

/** 이 상품 결제 화면에 보여 줄 묶음 목록 (없으면 빈 배열) */
export function bundlesFor(prod: string): BundleId[] {
  if (!Object.prototype.hasOwnProperty.call(BUNDLES_OF, prod)) return [];
  return [...(BUNDLES_OF[prod as ProductId] ?? [])];
}

/** 추천 표시를 붙일 묶음 (2개 묶음). 없으면 null */
export function bundleFor(prod: string): BundleId | null {
  return bundlesFor(prod)[0] ?? null;
}

/** 묶음에 든 상품의 정가 합계 */
export function listPriceOf(id: BundleId) {
  return BUNDLES[id].items.reduce((sum, p) => sum + PRODUCTS[p].price, 0);
}

/** 할인율(%) — 소수점은 버려서 실제보다 크게 말하지 않아요 */
export function discountOf(id: BundleId) {
  return Math.floor((1 - BUNDLES[id].price / listPriceOf(id)) * 100);
}

/** 서버 결제 검증용: 상품이든 묶음이든 id 로 가격을 찾아요. 없는 id 면 null */
export function priceOf(id: string): number | null {
  if (Object.prototype.hasOwnProperty.call(PRODUCTS, id)) return PRODUCTS[id as ProductId].price;
  if (Object.prototype.hasOwnProperty.call(BUNDLES, id)) return BUNDLES[id as BundleId].price;
  return null;
}

/** 결제가 끝나면 열어 줄 상품 목록 (묶음이면 안에 든 상품 모두) */
export function unlocksOf(id: string): ProductId[] {
  if (Object.prototype.hasOwnProperty.call(BUNDLES, id)) return [...BUNDLES[id as BundleId].items];
  if (Object.prototype.hasOwnProperty.call(PRODUCTS, id)) return [id as ProductId];
  return [];
}
