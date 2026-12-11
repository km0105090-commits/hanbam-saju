import { NextResponse } from "next/server";
import { findByGiftCode, updateOrder, secret } from "@/lib/orders/store";
import { PRODUCTS } from "@/config/products";

/** GET /api/gift/{code} — 선물 카드에 보여 줄 내용 (보낸 사람·메시지·상품) */
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const o = await findByGiftCode(code);
  if (!o?.gift || (o.status !== "paid" && o.status !== "partially_refunded")) {
    return NextResponse.json({ error: "선물을 찾을 수 없어요. 링크를 다시 확인해 주세요." }, { status: 404 });
  }
  const p = o.products[0];
  return NextResponse.json({
    product: p,
    title: PRODUCTS[p].title,
    guide: PRODUCTS[p].guide,
    toName: o.gift.toName,
    fromName: o.gift.fromName,
    message: o.gift.message,
    redeemed: !!o.gift.redeemedAt,
  });
}

/**
 * POST /api/gift/{code} — 선물 받기. 처음 한 번만 되고, 받은 브라우저에 열람 토큰을 줘요.
 * 이미 받은 선물은 같은 토큰을 가진 브라우저에서만 다시 열 수 있어요.
 */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const { token } = (await req.json().catch(() => ({}))) as { token?: string };
  const o = await findByGiftCode(code);
  if (!o?.gift || (o.status !== "paid" && o.status !== "partially_refunded")) {
    return NextResponse.json({ error: "선물을 찾을 수 없어요." }, { status: 404 });
  }
  if (o.gift.redeemedAt) {
    if (token && token === o.gift.recipientToken) return NextResponse.json({ orderId: o.orderId, token, products: o.products });
    return NextResponse.json({ error: "이미 받은 선물이에요. 처음 받은 휴대폰에서 열어 주세요." }, { status: 409 });
  }
  const t = secret();
  const next = await updateOrder(o.orderId, (cur) => {
    if (!cur.gift || cur.gift.redeemedAt) return null;
    cur.gift.redeemedAt = new Date().toISOString();
    cur.gift.recipientToken = t;
    return cur;
  });
  if (next?.gift?.recipientToken !== t) return NextResponse.json({ error: "이미 받은 선물이에요." }, { status: 409 });
  return NextResponse.json({ orderId: o.orderId, token: t, products: o.products });
}
