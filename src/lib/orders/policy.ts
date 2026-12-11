/**
 * 주문·환불 규칙 (계산만 하는 순수 함수). `npm test` 의 tests/orders.test.ts 로 확인해요.
 *
 * 환불 규칙은 /refund 페이지(src/app/refund/page.tsx)와 같아야 해요. 한쪽을 바꾸면 다른 쪽도 같이 바꿔 주세요.
 *  - 한 번도 안 열어 봤으면 결제일로부터 7일 안에 전액 환불
 *  - 묶음에서 일부만 열어 봤으면: 결제 금액 − 열어 본 풀이들의 단품 정가 합계 (0원 이하면 환불 없음)
 *  - 단품을 열어 봤으면 단순 변심 환불 불가
 *  - 저희 잘못(풀이 생성 실패 등)·중복 결제는 열어 봤어도 전액 환불 (운영자가 사유를 골라서 처리)
 *  - 선물: 받는 사람이 아직 선물을 받지(등록하지) 않았으면 7일 안에 전액 환불
 */
import { PRODUCTS, BUNDLES, type ProductId } from "../../config/products.ts";
import { acceptablePrices } from "../../config/timesale.ts";

export const REFUND_DAYS = 7;
/** 선물하기가 되는 상품. (궁합 선물하기부터 시작) */
export const GIFTABLE: readonly ProductId[] = ["match"];

const DAY = 86_400_000;

export type OrderStatus = "pending" | "paid" | "partially_refunded" | "refunded" | "failed";

export type Order = {
  orderId: string;
  /** 단품 id(love 등) 또는 묶음 id(love-2 등) */
  item: string;
  products: ProductId[];
  orderName: string;
  amount: number;
  status: OrderStatus;
  createdAt: string;
  paidAt?: string;
  /** 토스페이먼츠 결제 키 (승인 후) */
  paymentKey?: string;
  method?: string;
  /** 산 사람 휴대폰 (환불·문의 때 본인 확인용) */
  phone: string;
  /** 풀이에 쓸 입력값 (이름·생년월일시·성별 등). 선물이면 받는 사람이 나중에 입력해요. */
  profile?: Record<string, unknown>;
  /** 열람 권한 확인용 비밀 값. 산 사람 브라우저에만 저장돼요. */
  token: string;
  /** 상품별로 처음 열어 본 시각. 환불 계산에 써요. */
  opened: Partial<Record<ProductId, string>>;
  gift?: {
    code: string;
    toName: string;
    fromName: string;
    message: string;
    redeemedAt?: string;
    recipientToken?: string;
  };
  refunds: { at: string; amount: number; reason: string; by: "admin" }[];
};

export type ItemInfo = { products: ProductId[]; orderName: string; acceptable: number[]; listPrice: number };

/** 주문할 수 있는 상품인지 보고, 받아도 되는 금액(타임세일 포함)을 돌려줘요. 모르는 id 면 null. */
export function resolveItem(item: string, at: number = Date.now()): ItemInfo | null {
  if (item in PRODUCTS) {
    const id = item as ProductId;
    return { products: [id], orderName: PRODUCTS[id].title, acceptable: acceptablePrices(id, at), listPrice: PRODUCTS[id].price };
  }
  if (item in BUNDLES) {
    const b = BUNDLES[item as keyof typeof BUNDLES];
    const products = [...b.items] as ProductId[];
    const names = products.map((p) => PRODUCTS[p].title.replace("2027 ", ""));
    return { products, orderName: `${names.join(" + ")} 묶음`, acceptable: [b.price], listPrice: b.price };
  }
  return null;
}

/** 지금 받을 금액: 할인가가 있으면 가장 낮은 값. */
export function currentPrice(info: ItemInfo): number {
  return Math.min(...info.acceptable);
}

export type RefundReason = "change_of_mind" | "our_fault" | "duplicate";

export type RefundQuote = { amount: number; ok: boolean; why: string };

/** 남은(아직 환불 안 된) 결제 금액 */
export function remaining(o: Order): number {
  return o.amount - o.refunds.reduce((a, r) => a + r.amount, 0);
}

/**
 * 환불 금액 계산. 실제 취소는 운영자가 /admin 에서 버튼을 눌러야 일어나요.
 */
export function refundQuote(o: Order, reason: RefundReason = "change_of_mind", now: number = Date.now()): RefundQuote {
  if (o.status !== "paid" && o.status !== "partially_refunded") return { amount: 0, ok: false, why: "결제 완료 상태가 아니에요." };
  const left = remaining(o);
  if (left <= 0) return { amount: 0, ok: false, why: "이미 모두 환불했어요." };
  if (reason === "our_fault" || reason === "duplicate") {
    return { amount: left, ok: true, why: reason === "our_fault" ? "저희 잘못이라 전액 환불해요." : "중복 결제라 전액 환불해요." };
  }
  const paidAt = Date.parse(o.paidAt ?? o.createdAt);
  if (now - paidAt > REFUND_DAYS * DAY) return { amount: 0, ok: false, why: `결제일로부터 ${REFUND_DAYS}일이 지났어요.` };
  if (o.gift) {
    if (o.gift.redeemedAt) return { amount: 0, ok: false, why: "받는 분이 이미 선물을 받았어요." };
    return { amount: left, ok: true, why: "선물을 아직 받지 않아 전액 환불해요." };
  }
  const openedList = o.products.filter((p) => o.opened[p]);
  if (openedList.length === 0) return { amount: left, ok: true, why: "열어 본 풀이가 없어 전액 환불해요." };
  if (o.products.length === 1) return { amount: 0, ok: false, why: "풀이를 이미 열어 봐서 단순 변심 환불이 어려워요." };
  const used = openedList.reduce((a, p) => a + PRODUCTS[p].price, 0);
  const amt = Math.min(left, Math.max(0, o.amount - used));
  if (amt <= 0) return { amount: 0, ok: false, why: "열어 본 풀이의 정가 합계가 결제 금액 이상이라 환불 금액이 없어요." };
  return { amount: amt, ok: true, why: `묶음 일부만 열어 봐서 ${o.amount.toLocaleString("ko-KR")}원 − 열어 본 정가 ${used.toLocaleString("ko-KR")}원을 환불해요.` };
}

/** 이 토큰으로 열 수 있는 상품 목록 */
export function entitlements(o: Order, token: string): ProductId[] {
  if (o.status !== "paid" && o.status !== "partially_refunded") return [];
  if (o.gift) return o.gift.recipientToken && o.gift.recipientToken === token ? o.products : [];
  if (o.token !== token) return [];
  // 묶음 부분 환불 뒤에는 열어 본 풀이만 남겨요.
  if (o.status === "partially_refunded") return o.products.filter((p) => o.opened[p]);
  return o.products;
}

/** 휴대폰 번호를 숫자만 남겨 확인. 010xxxxxxxx 형태(10~11자리)만 통과. */
export function normalizePhone(s: unknown): string | null {
  if (typeof s !== "string") return null;
  const d = s.replace(/\D/g, "");
  return /^01\d{8,9}$/.test(d) ? d : null;
}
