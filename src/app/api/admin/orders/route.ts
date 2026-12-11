import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/admin";
import { listOrders } from "@/lib/orders/store";
import { refundQuote, remaining } from "@/lib/orders/policy";

/** GET /api/admin/orders — 운영자 화면용 주문 목록 (결제 대기 중인 건은 빼고, 최근 200건) */
export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "운영자 비밀번호가 맞지 않아요." }, { status: 401 });
  const list = (await listOrders()).filter((o) => o.status !== "pending").slice(0, 200);
  return NextResponse.json({
    orders: list.map((o) => ({
      orderId: o.orderId,
      orderName: o.orderName,
      amount: o.amount,
      remaining: remaining(o),
      status: o.status,
      createdAt: o.createdAt,
      paidAt: o.paidAt ?? null,
      method: o.method ?? null,
      phone: o.phone.replace(/^(\d{3})\d+(\d{4})$/, "$1-****-$2"),
      phoneFull: o.phone,
      opened: o.opened,
      gift: o.gift ? { toName: o.gift.toName, fromName: o.gift.fromName, redeemed: !!o.gift.redeemedAt } : null,
      refunds: o.refunds,
      quote: {
        change_of_mind: refundQuote(o, "change_of_mind"),
        our_fault: refundQuote(o, "our_fault"),
        duplicate: refundQuote(o, "duplicate"),
      },
    })),
  });
}
