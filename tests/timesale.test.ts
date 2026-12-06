/** 타임세일 일정 테스트 — `npm test` 로 같이 돌아가요. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { activeSales, upcomingSales, acceptablePrices, discounted, TIMESALE } from "../src/config/timesale.ts";

const T = (s: string) => Date.parse(s);

test("할인가는 100원 단위 내림", () => {
  assert.equal(discounted(29900, 20), 23900);
  assert.equal(discounted(34900, 20), 27900);
  assert.equal(discounted(44900, 15), 38100);
  assert.equal(discounted(29900, 25), 22400);
});

test("순환 시작 전에는 세일 없음, 첫 상품 예고", () => {
  assert.deepEqual(activeSales(T("2026-12-06T23:59:00+09:00")), []);
  const up = upcomingSales(T("2026-12-06T23:59:00+09:00"), 2);
  assert.equal(up[0].product, TIMESALE.rotation.order[0]);
  assert.equal(up[0].start, new Date(TIMESALE.rotation.start).toISOString());
});

test("하루마다 다음 상품으로 넘어가고 한 바퀴 돌면 처음으로", () => {
  const order = TIMESALE.rotation.order;
  for (let d = 0; d < 9; d++) {
    const at = T(TIMESALE.rotation.start) + d * 86400_000 + 3600_000;
    const s = activeSales(at).filter((x) => x.kind === "rotation");
    assert.equal(s.length, 1);
    assert.equal(s[0].product, order[d % order.length]);
    assert.equal(Date.parse(s[0].end) - Date.parse(s[0].start), 86400_000);
  }
});

test("세일이 끝나는 순간 원래 가격으로 (카운트다운 끝 = 실제 끝)", () => {
  const s = activeSales(T("2026-12-07T12:00:00+09:00"))[0];
  const end = Date.parse(s.end);
  assert.ok(activeSales(end - 1).some((x) => x.product === s.product));
  assert.ok(!activeSales(end).some((x) => x.product === s.product && x.kind === s.kind));
});

test("특별 세일이 그 상품의 순환 세일보다 우선", () => {
  const s = activeSales(T("2026-12-31T10:00:00+09:00")).find((x) => x.product === "newyear");
  assert.equal(s?.kind, "special");
  assert.equal(s?.percent, 30);
});

test("순환 기간이 끝나면 세일 없음", () => {
  assert.deepEqual(activeSales(T("2027-02-01T00:00:00+09:00")), []);
});

test("결제 서버: 세일가·원가는 받고, 아무 금액은 거절, 끝나고 15분까지 세일가 인정", () => {
  const at = T("2026-12-07T12:00:00+09:00");
  const s = activeSales(at)[0];
  assert.ok(acceptablePrices(s.product, at).includes(s.salePrice));
  assert.ok(acceptablePrices(s.product, at).includes(s.price));
  assert.ok(!acceptablePrices(s.product, at).includes(100));
  const end = Date.parse(s.end);
  assert.ok(acceptablePrices(s.product, end + 10 * 60_000).includes(s.salePrice));
  assert.ok(!acceptablePrices(s.product, end + 20 * 60_000).includes(s.salePrice));
  assert.deepEqual(acceptablePrices("love-2", at), []);
});
