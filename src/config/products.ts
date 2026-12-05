/**
 * 상품과 가격. 결제 금액은 반드시 서버에서 이 표로 확인합니다. (화면에서 보낸 금액을 그대로 믿지 않기)
 */
export const PRODUCTS = {
  newyear: { title: "2027 신년운세", price: 29900, guide: "연지" },
  love: { title: "연애사주", price: 29900, guide: "한결" },
  match: { title: "궁합사주", price: 34900, guide: "달래" },
  life: { title: "인생사주", price: 44900, guide: "백운 선생" },
} as const;

export type ProductId = keyof typeof PRODUCTS;

/**
 * 결제 화면의 3단 묶음 (단품 / 2개 / 3개). 할인율은 30~40% 안에서 정직하게.
 * 화면(public/legacy/app.js 의 BUNDLES)과 같은 표여야 해요. 금액을 바꾸면 두 곳을 같이 바꿔 주세요.
 */
export const BUNDLES = {
  "love-2": { items: ["love", "match"], price: 44900 },
  "love-3": { items: ["love", "match", "newyear"], price: 59900 },
  "match-2": { items: ["match", "love"], price: 44900 },
  "match-3": { items: ["match", "love", "newyear"], price: 59900 },
  "newyear-2": { items: ["newyear", "love"], price: 41900 },
  "newyear-3": { items: ["newyear", "love", "life"], price: 64900 },
  "life-2": { items: ["life", "newyear"], price: 52900 },
  "life-3": { items: ["life", "newyear", "love"], price: 64900 },
} as const satisfies Record<string, { items: readonly ProductId[]; price: number }>;

export type BundleId = keyof typeof BUNDLES;

/** 단품 id 또는 묶음 id 로 서버가 받아야 할 금액을 돌려줘요. 모르는 id 면 null. */
export function priceOf(id: string): number | null {
  if (id in PRODUCTS) return PRODUCTS[id as ProductId].price;
  if (id in BUNDLES) return BUNDLES[id as BundleId].price;
  return null;
}
