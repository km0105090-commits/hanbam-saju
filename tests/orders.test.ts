/** 주문·환불 규칙 테스트 — /refund 페이지의 환불 규정과 같은지 확인해요. `npm test` 로 같이 돌아가요. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveItem, currentPrice, refundQuote, entitlements, normalizePhone, type Order } from "../src/lib/orders/policy.ts";

const PAID_AT = "2027-01-10T03:00:00.000Z";
const T = (days: number) => Date.parse(PAID_AT) + days * 86_400_000;

function order(p: Partial<Order> = {}): Order {
  return {
    orderId: "HB20270110-test01", item: "love", products: ["love"], orderName: "연애사주", amount: 29900,
    status: "paid", createdAt: PAID_AT, paidAt: PAID_AT, paymentKey: "pk", phone: "01012345678",
    token: "buyer", opened: {}, refunds: [], ...p,
  };
}

test("상품·묶음 금액은 서버 상품표에서 정해요", () => {
  const off = Date.parse("2030-01-01T00:00:00Z"); // 세일 기간 밖
  assert.deepEqual(resolveItem("love", off)?.acceptable, [29900]);
  assert.equal(currentPrice(resolveItem("love-3", off)!), 59900);
  assert.deepEqual(resolveItem("love-3", off)?.products, ["love", "match", "newyear"]);
  assert.equal(resolveItem("없는상품"), null);
});

test("타임세일 중이면 할인가로 주문돼요", () => {
  const at = Date.parse("2026-12-07T09:00:00+09:00"); // 순환 첫날: 궁합 20%
  assert.equal(currentPrice(resolveItem("match", at)!), 27900);
});

test("안 열어 봤으면 7일 안 전액 환불, 7일 지나면 불가", () => {
  assert.deepEqual(refundQuote(order(), "change_of_mind", T(6.9)).amount, 29900);
  assert.equal(refundQuote(order(), "change_of_mind", T(7.1)).ok, false);
});

test("단품을 열어 봤으면 단순 변심 환불 불가, 우리 잘못·중복 결제는 전액", () => {
  const o = order({ opened: { love: PAID_AT } });
  assert.equal(refundQuote(o, "change_of_mind", T(1)).ok, false);
  assert.equal(refundQuote(o, "our_fault", T(40)).amount, 29900);
  assert.equal(refundQuote(o, "duplicate", T(1)).amount, 29900);
});

test("묶음 일부만 열어 봤으면: 결제 금액 − 열어 본 정가 (환불 규정 예시와 같아요)", () => {
  const o = order({ item: "love-3", products: ["love", "match", "newyear"], amount: 59900, opened: { love: PAID_AT } });
  assert.equal(refundQuote(o, "change_of_mind", T(2)).amount, 30000);
  const two = { ...o, opened: { love: PAID_AT, match: PAID_AT } };
  assert.equal(refundQuote(two, "change_of_mind", T(2)).ok, false); // 29,900 + 34,900 > 59,900
});

test("이미 일부 환불했으면 남은 금액까지만", () => {
  const o = order({ amount: 29900, status: "partially_refunded", refunds: [{ at: PAID_AT, amount: 10000, reason: "x", by: "admin" }] });
  assert.equal(refundQuote(o, "our_fault", T(1)).amount, 19900);
  assert.equal(refundQuote(order({ status: "refunded" }), "our_fault", T(1)).ok, false);
});

test("선물: 받기 전이면 7일 안 전액 환불, 받은 뒤엔 불가", () => {
  const g = order({ item: "match", products: ["match"], amount: 34900, gift: { code: "c", toName: "a", fromName: "b", message: "" } });
  assert.equal(refundQuote(g, "change_of_mind", T(3)).amount, 34900);
  const got = { ...g, gift: { ...g.gift!, redeemedAt: PAID_AT, recipientToken: "r" } };
  assert.equal(refundQuote(got, "change_of_mind", T(3)).ok, false);
});

test("열람 권한: 산 사람 토큰, 선물은 받은 사람 토큰만", () => {
  assert.deepEqual(entitlements(order(), "buyer"), ["love"]);
  assert.deepEqual(entitlements(order(), "nope"), []);
  assert.deepEqual(entitlements(order({ status: "pending" }), "buyer"), []);
  assert.deepEqual(entitlements(order({ status: "refunded" }), "buyer"), []);
  const g = order({ products: ["match"], gift: { code: "c", toName: "a", fromName: "b", message: "", recipientToken: "r", redeemedAt: PAID_AT } });
  assert.deepEqual(entitlements(g, "buyer"), []);
  assert.deepEqual(entitlements(g, "r"), ["match"]);
  const part = order({ products: ["love", "match"], status: "partially_refunded", opened: { love: PAID_AT } });
  assert.deepEqual(entitlements(part, "buyer"), ["love"]);
});

test("휴대폰 번호 확인", () => {
  assert.equal(normalizePhone("010-1234-5678"), "01012345678");
  assert.equal(normalizePhone("0101234"), null);
  assert.equal(normalizePhone(12), null);
});
