import { NextResponse } from "next/server";
import { getOrder, updateOrder } from "@/lib/orders/store";
import { confirmPayment } from "@/lib/toss";

/**
 * POST /api/payments/confirm — 토스 결제창에서 돌아온 뒤 "승인"을 요청해요.
 *
 * 흐름: 결제 화면(/checkout)에서 토스 결제위젯 → 결제 성공 시 /checkout/success?paymentKey&orderId&amount
 *       → 이 API 가 우리가 만들어 둔 주문의 금액과 맞춰 본 뒤 토스에 승인 요청 → 승인되면 주문을 "결제 완료"로 바꿔요.
 * 금액은 화면에서 온 값을 믿지 않고, 주문 만들 때 서버가 정한 금액(/api/orders)과 비교해요.
 */
export async function POST(req: Request) {
  const { paymentKey, orderId, amount, token } = ((await req.json().catch(() => ({}))) ?? {}) as {
    paymentKey?: string;
    orderId?: string;
    amount?: number;
    token?: string;
  };
  if (!paymentKey || !orderId || typeof amount !== "number") {
    return NextResponse.json({ error: "결제 정보가 빠졌어요." }, { status: 400 });
  }
  const order = await getOrder(orderId);
  if (!order || order.token !== token) return NextResponse.json({ error: "주문을 찾을 수 없어요." }, { status: 404 });
  if (order.status === "paid" && order.paymentKey === paymentKey) {
    return NextResponse.json({ ok: true, orderId, already: true }); // 새로고침 등으로 두 번 불려도 괜찮게
  }
  if (order.status !== "pending") return NextResponse.json({ error: "이미 처리된 주문이에요." }, { status: 409 });
  if (order.amount !== amount) return NextResponse.json({ error: "결제 금액이 주문 금액과 달라요." }, { status: 400 });

  const r = await confirmPayment(paymentKey, orderId, amount);
  if (!r.ok) {
    if (r.code !== "ALREADY_PROCESSED_PAYMENT") {
      await updateOrder(orderId, (o) => (o.status === "pending" ? { ...o, status: "failed" } : null));
    }
    return NextResponse.json({ error: r.message, code: r.code }, { status: r.status });
  }
  const paid = await updateOrder(orderId, (o) => ({
    ...o,
    status: "paid",
    paymentKey,
    method: String(r.data.method ?? ""),
    paidAt: String(r.data.approvedAt ?? new Date().toISOString()),
  }));
  // TODO(AI 풀이 연결): 여기서 전체 풀이 생성(AI)을 시작해요. 선물 주문은 받는 분이 정보를 입력한 뒤에 만들어요.
  return NextResponse.json({ ok: true, orderId, gift: paid?.gift ? { code: paid.gift.code } : null });
}
