/**
 * 무료 미리보기 "살짝 보이는 칸" + 결제 화면 3단 묶음 테스트
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EL_NAME, HIDDEN_MARK, buildPeek } from "../src/lib/peek.ts";
import { BUNDLES, PRODUCTS, bundleFor, bundlesFor, discountOf, listPriceOf, priceOf, unlocksOf } from "../src/config/products.ts";

const BANNED = /반드시|100%|놓치면|무조건|큰일|위험/;

test("보이는 칸은 실제 사주의 기운을 쓰고, 궁금한 칸은 가려져 있음", () => {
  for (const prod of ["love", "match", "newyear", "life"]) {
    for (let w = 0; w < 5; w++) {
      const pk = buildPeek(prod, { name: "민", dayElement: (w + 1) % 5, strongest: (w + 2) % 5, weakest: w, strongSelf: w % 2 === 0 });
      const shown = pk.card.rows.filter((r) => !r.hidden);
      const hidden = pk.card.rows.filter((r) => r.hidden);
      assert.ok(shown.length >= 2 && hidden.length >= 2, prod);
      hidden.forEach((r) => assert.equal(r.value, HIDDEN_MARK, "가린 칸에 실제 답을 넣지 않아요"));
      const listShown = pk.list.items.filter((x) => !x.hidden).length;
      assert.ok(listShown >= 1 && listShown < pk.list.items.length);
      // 앞의 칸이 보이고 뒤쪽이 가려지는 순서
      const flags = pk.list.items.map((x) => x.hidden);
      assert.deepEqual(flags, [...flags].sort((a, b) => Number(a) - Number(b)));
      const text = JSON.stringify(pk);
      assert.ok(text.includes(EL_NAME[w]), "가장 옅은 기운이 문장에 들어 있어요");
      assert.ok(!BANNED.test(text), `금지어: ${text.match(BANNED)?.[0]}`);
    }
  }
});

test("인생사주는 재물 글자(내가 이기는 오행)를 보여 줌", () => {
  const pk = buildPeek("life", { name: "민", dayElement: 1, strongest: 1, weakest: 4, strongSelf: true });
  assert.equal(pk.card.rows[0].value, "쇠(金)"); // 화(火) 일간 → 금(金)
});

test("결제 화면: 단품 + 2개 묶음(추천) + 3개 묶음, 모두 자기 상품 포함", () => {
  for (const p of ["love", "match", "newyear", "life"]) {
    const list = bundlesFor(p);
    assert.equal(list.length, 2, p);
    assert.equal(bundleFor(p), list[0]);
    assert.equal(BUNDLES[list[0]].items.length, 2);
    assert.equal(BUNDLES[list[1]].items.length, 3);
    list.forEach((b) => assert.ok((BUNDLES[b].items as readonly string[]).includes(p)));
    // 많이 담을수록 할인이 같거나 커요
    assert.ok(discountOf(list[1]) >= discountOf(list[0]));
  }
  assert.deepEqual(bundlesFor("one"), []);
  assert.deepEqual(bundlesFor("__proto__"), []);
});

test("3개 묶음 가격: 따로 살 때 합계보다 싸고, 서버가 같은 값으로 확인", () => {
  assert.equal(listPriceOf("love-match-newyear"), PRODUCTS.love.price + PRODUCTS.match.price + PRODUCTS.newyear.price);
  assert.equal(priceOf("love-match-newyear"), 74900);
  assert.equal(priceOf("newyear-life-love"), 79900);
  assert.deepEqual(unlocksOf("newyear-life-love"), ["newyear", "life", "love"]);
});
