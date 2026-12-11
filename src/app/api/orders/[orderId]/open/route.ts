import { NextResponse } from "next/server";
import { updateOrder, getOrder } from "@/lib/orders/store";
import { entitlements } from "@/lib/orders/policy";
import type { ProductId } from "@/config/products";

/**
 * POST /api/orders/{orderId}/open  { token, product }
 * 유료 풀이 "본문"을 처음 화면에 띄울 때 불러요. 환불 규정의 "열어 봤는지"를 여기서 기록해요.
 * (본문이 실제로 보이기 전에 부르면 안 돼요. 고객이 환불을 못 받게 돼요.)
 */
export async function POST(req: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await ctx.params;
  const { token, product } = (await req.json().catch(() => ({}))) as { token?: string; product?: ProductId };
  const o = await getOrder(orderId);
  if (!o || !token || !product || !entitlements(o, token).includes(product)) {
    return NextResponse.json({ error: "열 수 없는 풀이예요." }, { status: 403 });
  }
  const next = await updateOrder(orderId, (cur) => {
    if (cur.opened[product]) return null;
    cur.opened[product] = new Date().toISOString();
    return cur;
  });
  return NextResponse.json({ ok: true, openedAt: next?.opened[product] });
}
