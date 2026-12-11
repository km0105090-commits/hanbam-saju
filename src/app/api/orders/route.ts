import { NextResponse } from "next/server";
import { resolveItem, currentPrice, normalizePhone, GIFTABLE, type Order } from "@/lib/orders/policy";
import { createOrder, newOrderId, secret } from "@/lib/orders/store";
import type { ProductId } from "@/config/products";

/**
 * POST /api/orders — 결제 전에 주문을 먼저 만들어요. (금액은 서버가 상품표·타임세일로 정해요)
 * 받는 값: { item, phone, agreed: true, profile?, gift?: { toName, fromName, message } }
 * 돌려주는 값: { orderId, orderName, amount, token, customerKey }
 */
const clip = (s: unknown, n: number) => (typeof s === "string" ? s.trim().slice(0, n) : "");

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "요청 형식이 올바르지 않아요." }, { status: 400 });
  const info = resolveItem(String(body.item ?? ""));
  if (!info) return NextResponse.json({ error: "없는 상품이에요." }, { status: 400 });
  const phone = normalizePhone(body.phone);
  if (!phone) return NextResponse.json({ error: "휴대폰 번호를 확인해 주세요." }, { status: 400 });
  if (body.agreed !== true) return NextResponse.json({ error: "필수 약관에 동의해 주세요." }, { status: 400 });

  let gift: Order["gift"];
  if (body.gift && typeof body.gift === "object") {
    const g = body.gift as Record<string, unknown>;
    if (info.products.length !== 1 || !GIFTABLE.includes(info.products[0] as ProductId)) {
      return NextResponse.json({ error: "이 상품은 선물하기가 안 돼요." }, { status: 400 });
    }
    const toName = clip(g.toName, 20), fromName = clip(g.fromName, 20);
    if (!toName || !fromName) return NextResponse.json({ error: "보내는 분과 받는 분 이름을 적어 주세요." }, { status: 400 });
    gift = { code: secret(9), toName, fromName, message: clip(g.message, 200) };
  }

  let profile: Record<string, unknown> | undefined;
  if (!gift && body.profile && typeof body.profile === "object") {
    // 화면에서 계산한 만세력(sj)은 서버가 다시 계산하니 빼고 저장해요.
    const { sj: _sj, ...rest } = body.profile as Record<string, unknown>;
    void _sj;
    const s = JSON.stringify(rest);
    if (s.length <= 4000) profile = JSON.parse(s);
  }

  const now = new Date();
  const order: Order = {
    orderId: newOrderId(now),
    item: String(body.item),
    products: info.products,
    orderName: gift ? `[선물] ${info.orderName}` : info.orderName,
    amount: currentPrice(info),
    status: "pending",
    createdAt: now.toISOString(),
    phone,
    profile,
    token: secret(),
    opened: {},
    gift,
    refunds: [],
  };
  await createOrder(order);
  return NextResponse.json({
    orderId: order.orderId,
    orderName: order.orderName,
    amount: order.amount,
    token: order.token,
    // 토스 결제위젯용 구매자 구분 값(22자 이상). 비회원이라 주문마다 새로 만들어요.
    customerKey: "guest_" + secret(16),
  });
}
