/**
 * 타임세일 설정 — 상품이 돌아가면서 정해진 시간 동안만 할인돼요.
 *
 * ✏️ 운영자가 바꾸는 곳은 아래 TIMESALE 한 군데예요.
 *   - on: false 로 바꾸면 모든 세일이 꺼지고 원래 가격으로 돌아가요.
 *   - rotation: "순환 세일". start 부터 hours 시간마다 order 순서대로 다음 상품이 할인돼요.
 *               end 가 지나면 순환이 멈추고 원래 가격으로 돌아가요.
 *   - specials: "특별 세일". 날짜를 직접 정한 세일이에요. 순환 세일보다 먼저 적용돼요.
 *               (같은 시간에 특별 세일이 있으면 그 상품만 특별 세일로, 순환은 그대로 계속)
 *   - 시각은 한국 시간으로 "2026-12-08T00:00:00+09:00" 처럼 적어요.
 *   - percent 는 할인율(%)이에요. 할인가는 100원 단위로 내림해요. (예: 29,900원 20% → 23,900원)
 *   - emblem 은 할인 배지 모양: "burst"(별 모양), "tag"(가격표), "flame"(불꽃)
 *
 * ⚖️ 정직하게 운영하기
 *   - 카운트다운은 실제 세일이 끝나는 시각까지예요. 끝나면 정말로 원래 가격으로 돌아가요.
 *   - 같은 상품을 쉬지 않고 계속 할인하면 "기간 한정"이 거짓말이 되니(표시광고법), 순환 간격을 두세요.
 *     지금 설정은 상품 4개를 하루씩 돌려서, 한 상품은 나흘 중 하루만 할인돼요.
 *   - 결제 서버도 이 표로 금액을 확인해요. 화면에서 보낸 금액을 그대로 믿지 않아요.
 */
import { PRODUCTS, type ProductId } from "./products.ts";

export type Emblem = "burst" | "tag" | "flame";

export const TIMESALE = {
  on: true,
  rotation: {
    start: "2026-12-07T00:00:00+09:00",
    end: "2027-02-01T00:00:00+09:00",
    hours: 24,
    order: ["match", "love", "newyear", "life"] as ProductId[],
    percent: { match: 20, love: 25, newyear: 20, life: 15 } as Partial<Record<ProductId, number>>,
    emblem: { match: "burst", love: "flame", newyear: "tag", life: "burst" } as Partial<Record<ProductId, Emblem>>,
    label: "오늘의 타임세일",
  },
  specials: [
    {
      product: "newyear",
      percent: 30,
      start: "2026-12-31T00:00:00+09:00",
      end: "2027-01-02T00:00:00+09:00",
      emblem: "tag",
      label: "새해맞이 특별 세일",
    },
  ] as { product: ProductId; percent: number; start: string; end: string; emblem?: Emblem; label?: string }[],
};

/* ---------- 아래는 계산 코드예요. 보통은 고칠 필요 없어요. ---------- */

/** 결제창을 연 뒤 세일이 끝나도, 이 시간(분) 안에 결제하면 세일가를 인정해요. */
export const GRACE_MINUTES = 15;

export type Sale = {
  product: ProductId;
  title: string;
  percent: number;
  price: number; // 원래 가격
  salePrice: number; // 할인가
  start: string; // ISO (UTC)
  end: string; // ISO (UTC)
  emblem: Emblem;
  label: string;
  kind: "rotation" | "special";
};

const HOUR = 3600_000;

export function discounted(price: number, percent: number): number {
  return Math.floor((price * (100 - percent)) / 100 / 100) * 100;
}

function make(product: ProductId, percent: number, start: number, end: number, emblem: Emblem, label: string, kind: Sale["kind"]): Sale {
  const price = PRODUCTS[product].price;
  return {
    product,
    title: PRODUCTS[product].title,
    percent,
    price,
    salePrice: discounted(price, percent),
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
    emblem,
    label,
    kind,
  };
}

/** 순환 세일 중 at 시각에 걸리는 칸(0부터). 순환 기간 밖이면 null. */
function rotationSlot(at: number): number | null {
  const R = TIMESALE.rotation;
  const s = Date.parse(R.start), e = Date.parse(R.end);
  if (!R.order.length || R.hours <= 0 || at < s || at >= e) return null;
  return Math.floor((at - s) / (R.hours * HOUR));
}

function rotationSale(slot: number): Sale | null {
  const R = TIMESALE.rotation;
  const s = Date.parse(R.start) + slot * R.hours * HOUR;
  const endAll = Date.parse(R.end);
  if (s >= endAll) return null;
  const product = R.order[slot % R.order.length];
  const percent = R.percent[product] ?? 0;
  if (percent <= 0) return null;
  return make(product, percent, s, Math.min(s + R.hours * HOUR, endAll), R.emblem[product] ?? "burst", R.label, "rotation");
}

/** at 시각에 진행 중인 세일 목록 (상품마다 최대 하나, 특별 세일 우선). */
export function activeSales(at: number = Date.now()): Sale[] {
  if (!TIMESALE.on) return [];
  const out = new Map<ProductId, Sale>();
  for (const sp of TIMESALE.specials) {
    const s = Date.parse(sp.start), e = Date.parse(sp.end);
    if (at >= s && at < e && sp.percent > 0 && !out.has(sp.product)) {
      out.set(sp.product, make(sp.product, sp.percent, s, e, sp.emblem ?? "tag", sp.label ?? "특별 세일", "special"));
    }
  }
  const slot = rotationSlot(at);
  if (slot !== null) {
    const r = rotationSale(slot);
    if (r && !out.has(r.product)) out.set(r.product, r);
  }
  return [...out.values()];
}

/** 다음에 시작할 세일들 (예고용). 가장 빠른 것부터 count 개. */
export function upcomingSales(at: number = Date.now(), count = 3): Sale[] {
  if (!TIMESALE.on) return [];
  const list: Sale[] = [];
  for (const sp of TIMESALE.specials) {
    const s = Date.parse(sp.start);
    if (s > at && sp.percent > 0) list.push(make(sp.product, sp.percent, s, Date.parse(sp.end), sp.emblem ?? "tag", sp.label ?? "특별 세일", "special"));
  }
  const R = TIMESALE.rotation;
  const s0 = Date.parse(R.start);
  let slot = at < s0 ? 0 : (rotationSlot(at) ?? -2) + 1;
  for (let k = 0; slot >= 0 && k < count + R.order.length; k++, slot++) {
    const r = rotationSale(slot);
    if (!r) break;
    if (Date.parse(r.start) > at) list.push(r);
  }
  return list.sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).slice(0, count);
}

/**
 * 결제 서버가 받아도 되는 단품 금액들. 원래 가격 + (지금 또는 GRACE_MINUTES 안에 끝난) 세일가.
 * 모르는 상품이면 빈 배열.
 */
export function acceptablePrices(productId: string, at: number = Date.now()): number[] {
  if (!(productId in PRODUCTS)) return [];
  const id = productId as ProductId;
  const ok = new Set<number>([PRODUCTS[id].price]);
  for (const t of [at, at - GRACE_MINUTES * 60_000]) {
    for (const s of activeSales(t)) if (s.product === id) ok.add(s.salePrice);
  }
  return [...ok];
}
