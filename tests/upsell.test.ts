/**
 * 묶음 가격 · 서버 결제 검증 · 결과 아래 추천 규칙 테스트
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { BUNDLES, PRODUCTS, bundleFor, discountOf, listPriceOf, priceOf, unlocksOf, type BundleId } from "../src/config/products.ts";
import { nextHeadline, recommendNext } from "../src/lib/upsell.ts";

test("묶음은 정가 합계보다 싸고, 할인율은 부풀리지 않음", () => {
  for (const id of Object.keys(BUNDLES) as BundleId[]) {
    const list = listPriceOf(id);
    assert.ok(BUNDLES[id].price < list, `${id} 는 정가 합계보다 싸야 해요`);
    assert.ok(discountOf(id) > 0 && discountOf(id) <= Math.round((1 - BUNDLES[id].price / list) * 100));
  }
});

test("서버 가격 확인: 단품·묶음은 표의 가격, 모르는 id 는 null", () => {
  assert.equal(priceOf("love"), PRODUCTS.love.price);
  assert.equal(priceOf("love-match"), BUNDLES["love-match"].price);
  assert.equal(priceOf("toString"), null);
  assert.equal(priceOf("없는상품"), null);
  assert.deepEqual(unlocksOf("love-match"), ["love", "match"]);
  assert.deepEqual(unlocksOf("one"), ["one"]);
  assert.deepEqual(unlocksOf("__proto__"), []);
});

test("묶음 짝: 각 상품의 묶음에는 자기 자신이 들어 있음", () => {
  for (const p of ["love", "match", "newyear", "life"]) {
    const b = bundleFor(p);
    assert.ok(b, p);
    assert.ok((BUNDLES[b!].items as readonly string[]).includes(p));
  }
  assert.equal(bundleFor("one"), null);
});

test("추천: 지금 본 상품은 빼고 2~3개, 모두 실제 상품", () => {
  for (const prod of ["love", "match", "newyear", "life"]) {
    const list = recommendNext(prod, { name: "민" });
    assert.ok(list.length >= 2 && list.length <= 3);
    list.forEach((x) => { assert.notEqual(x.id, prod); assert.ok(PRODUCTS[x.id]); });
  }
});

test("추천: 연애 중이면 궁합이 먼저, 혼자면 신년운세가 먼저", () => {
  assert.equal(recommendNext("love", { name: "민", status: "썸 타는 중이에요" })[0].id, "match");
  assert.equal(recommendNext("love", { name: "민", status: "혼자인 지 꽤 됐어요" })[0].id, "newyear");
  assert.equal(recommendNext("newyear", { name: "민", status: "좋은 사람을 만나는 해" })[0].id, "love");
  assert.equal(recommendNext("newyear", { name: "민", status: "돈이 모이는 해" })[0].id, "life");
});

test("추천 문구: 겁주거나 단정하는 말 없음", () => {
  const banned = /반드시|100%|놓치면|큰일|무조건|경고/;
  for (const prod of ["love", "match", "newyear", "life"]) {
    for (const status of [undefined, "연애 중이에요", "좋은 사람을 만나는 해"]) {
      recommendNext(prod, { name: "민", status }).forEach((x) => assert.doesNotMatch(x.line, banned));
    }
  }
  assert.match(nextHeadline({ name: "민", strong: "불", weak: "물" }), /불의 기운이 가장 짙고 물의 기운/);
});
