"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- 첫 화면(샘플 화면 스크립트)은 새로 불러와야 제대로 떠서 일반 링크를 써요 */

import { useEffect, useRef, useState } from "react";
import PayShell from "@/components/PayShell";
import { loadPending, type PendingCheckout } from "@/lib/client/purchases";

/* 토스페이먼츠 결제위젯 v2 (https://docs.tosspayments.com) — 결제수단 목록·약관은 토스 상점관리자에서 켜고 꺼요. */
type Widgets = {
  setAmount(a: { currency: "KRW"; value: number }): Promise<void>;
  renderPaymentMethods(o: { selector: string; variantKey?: string }): Promise<unknown>;
  renderAgreement(o: { selector: string; variantKey?: string }): Promise<unknown>;
  requestPayment(o: Record<string, unknown>): Promise<void>;
};
declare global {
  interface Window {
    TossPayments?: (clientKey: string) => { widgets(o: { customerKey: string }): Widgets };
  }
}

const SDK = "https://js.tosspayments.com/v2/standard";
const CLIENT_KEY = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? "";

function loadSdk(): Promise<void> {
  if (window.TossPayments) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = SDK;
    s.onload = () => ok();
    s.onerror = () => fail(new Error("결제 모듈을 불러오지 못했어요."));
    document.head.appendChild(s);
  });
}

export default function CheckoutPage() {
  const [order, setOrder] = useState<PendingCheckout | null | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState("");
  const widgets = useRef<Widgets | null>(null);

  useEffect(() => {
    const o = loadPending();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소·주소창 값은 화면이 뜬 뒤에만 읽을 수 있어요
    setOrder(o);
    if (!o) return;
    if (!CLIENT_KEY) {
      setErr("아직 결제 키가 설정되지 않았어요. (.env.local 의 NEXT_PUBLIC_TOSS_CLIENT_KEY)");
      return;
    }
    let dead = false;
    (async () => {
      try {
        await loadSdk();
        if (dead || !window.TossPayments) return;
        const w = window.TossPayments(CLIENT_KEY).widgets({ customerKey: o.customerKey });
        await w.setAmount({ currency: "KRW", value: o.amount });
        await Promise.all([
          w.renderPaymentMethods({ selector: "#payment-method", variantKey: "DEFAULT" }),
          w.renderAgreement({ selector: "#agreement", variantKey: "AGREEMENT" }),
        ]);
        widgets.current = w;
        setReady(true);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "결제 화면을 여는 중 문제가 생겼어요.");
      }
    })();
    return () => {
      dead = true;
    };
  }, []);

  async function pay() {
    if (!order || !widgets.current) return;
    setErr("");
    try {
      const origin = window.location.origin;
      await widgets.current.requestPayment({
        orderId: order.orderId,
        orderName: order.orderName,
        successUrl: `${origin}/checkout/success`,
        failUrl: `${origin}/checkout/fail`,
        ...(order.phone ? { customerMobilePhone: order.phone } : {}),
      });
    } catch (e) {
      // 사용자가 결제창을 닫은 경우 등
      const m = e instanceof Error ? e.message : "";
      if (m) setErr(m);
    }
  }

  if (order === undefined) return <PayShell title="결제하기"><p className="pay-msg">불러오는 중…</p></PayShell>;
  if (!order)
    return (
      <PayShell title="결제하기">
        <p className="pay-msg">결제할 주문을 찾지 못했어요. 처음 화면에서 다시 시작해 주세요.</p>
        <a className="pay-btn" href="/">처음으로</a>
      </PayShell>
    );

  return (
    <PayShell title="결제하기">
      {CLIENT_KEY.startsWith("test_") && <span className="pay-test">테스트 결제 · 실제로 돈이 나가지 않아요</span>}
      <div className="pay-card">
        <div className="pay-row"><span>{order.orderName}</span></div>
        <div className="pay-row" style={{ marginTop: 8 }}><span>결제 금액</span><strong>{order.amount.toLocaleString("ko-KR")}원</strong></div>
        <p className="pay-msg" style={{ margin: "10px 0 0", fontSize: 13 }}>
          주문번호 {order.orderId} · 풀이를 열어 본 뒤에는 청약철회가 제한돼요. <a href="/refund" target="_blank">환불 규정</a>
        </p>
      </div>
      <div className="pay-widget">
        <div id="payment-method" />
        <div id="agreement" />
      </div>
      {err && <p className="pay-msg pay-err">{err}</p>}
      <button className="pay-btn" type="button" disabled={!ready} onClick={pay}>
        {order.amount.toLocaleString("ko-KR")}원 결제하기
      </button>
      <a className="pay-btn ghost" href="/">취소하고 돌아가기</a>
    </PayShell>
  );
}
