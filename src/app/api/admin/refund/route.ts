import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/admin";
import { getOrder, updateOrder } from "@/lib/orders/store";
import { refundQuote, remaining, type RefundReason } from "@/lib/orders/policy";
import { cancelPayment } from "@/lib/toss";

const LABEL: Record<RefundReason, string> = {
  change_of_mind: "고객 요청(단순 변심)",
  our_fault: "풀이 제공 문제(회사 책임)",
  duplicate: "중복 결제",
};

/**
 * POST /api/admin/refund  { orderId, reason }
 * 환불 규정대로 금액을 계산해서 토스에 결제 취소를 요청해요. 금액은 직접 적지 않고 규정 계산을 따라요.
 */
export async function POST(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "운영자 비밀번호가 맞지 않아요." }, { status: 401 });
  const { orderId, reason } = (await req.json().catch(() => ({}))) as { orderId?: string; reason?: RefundReason };
  if (!orderId || !reason || !(reason in LABEL)) return NextResponse.json({ error: "주문번호와 사유를 골라 주세요." }, { status: 400 });
  const o = await getOrder(orderId);
  if (!o || !o.paymentKey) return NextResponse.json({ error: "결제된 주문을 찾을 수 없어요." }, { status: 404 });
  const q = refundQuote(o, reason);
  if (!q.ok) return NextResponse.json({ error: q.why }, { status: 400 });

  const partial = q.amount < remaining(o);
  const r = await cancelPayment(o.paymentKey, LABEL[reason], partial ? q.amount : undefined, `refund-${orderId}-${o.refunds.length}`);
  if (!r.ok) return NextResponse.json({ error: r.message }, { status: r.status });

  const next = await updateOrder(orderId, (cur) => {
    cur.refunds.push({ at: new Date().toISOString(), amount: q.amount, reason: LABEL[reason], by: "admin" });
    cur.status = remaining(cur) <= 0 ? "refunded" : "partially_refunded";
    return cur;
  });
  return NextResponse.json({ ok: true, refunded: q.amount, status: next?.status, why: q.why });
}
