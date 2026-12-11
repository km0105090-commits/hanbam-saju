import { NextResponse } from "next/server";
import { getOrder } from "@/lib/orders/store";
import { entitlements } from "@/lib/orders/policy";

/**
 * GET /api/orders/{orderId}?token=… — 내 주문 상태와 열 수 있는 풀이 목록.
 * 토큰은 주문할 때 받은 값(산 사람) 또는 선물 받을 때 받은 값(받는 사람)이에요.
 */
export async function GET(req: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await ctx.params;
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const o = await getOrder(orderId);
  const isBuyer = !!o && o.token === token;
  const isRecipient = !!o?.gift?.recipientToken && o.gift.recipientToken === token;
  if (!o || (!isBuyer && !isRecipient)) return NextResponse.json({ error: "주문을 찾을 수 없어요." }, { status: 404 });
  return NextResponse.json({
    orderId: o.orderId,
    orderName: o.orderName,
    amount: o.amount,
    status: o.status,
    paidAt: o.paidAt ?? null,
    unlocked: entitlements(o, token),
    opened: o.opened,
    gift: o.gift && isBuyer ? { code: o.gift.code, toName: o.gift.toName, redeemed: !!o.gift.redeemedAt } : null,
  });
}
