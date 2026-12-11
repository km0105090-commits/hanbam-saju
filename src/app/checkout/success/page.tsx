"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- 첫 화면(샘플 화면 스크립트)은 새로 불러와야 제대로 떠서 일반 링크를 써요 */

import { useEffect, useRef, useState } from "react";
import PayShell from "@/components/PayShell";
import { loadPending, clearPending, savePurchase } from "@/lib/client/purchases";

type Done = { orderName: string; amount: number; product?: string; giftCode?: string };

export default function SuccessPage() {
  const [done, setDone] = useState<Done | null>(null);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const once = useRef(false);

  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const q = new URLSearchParams(window.location.search);
    const paymentKey = q.get("paymentKey"), orderId = q.get("orderId"), amount = Number(q.get("amount"));
    const p = loadPending();
    if (!paymentKey || !orderId || !p || p.orderId !== orderId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소·주소창 값은 화면이 뜬 뒤에만 읽을 수 있어요
      setErr("결제 정보를 확인하지 못했어요. 결제가 됐는데 이 화면이 보이면 고객센터로 주문번호를 알려 주세요.");
      return;
    }
    fetch("/api/payments/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentKey, orderId, amount, token: p.token }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "결제 승인에 실패했어요.");
        if (!p.gift) savePurchase({ orderId, token: p.token, products: [] });
        clearPending();
        setDone({ orderName: p.orderName, amount: p.amount, product: p.product, giftCode: d.gift?.code });
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  if (err)
    return (
      <PayShell title="결제를 마치지 못했어요">
        <p className="pay-msg pay-err">{err}</p>
        <a className="pay-btn" href="/">처음으로</a>
      </PayShell>
    );
  if (!done) return <PayShell title="결제 확인 중"><p className="pay-msg">결제를 확인하고 있어요. 창을 닫지 말아 주세요…</p></PayShell>;

  const giftUrl = done.giftCode ? `${window.location.origin}/gift/${done.giftCode}` : "";
  return (
    <PayShell title={done.giftCode ? "선물이 준비됐어요" : "결제가 완료됐어요"}>
      <div className="pay-card">
        <div className="pay-row"><span>{done.orderName}</span><strong>{done.amount.toLocaleString("ko-KR")}원</strong></div>
      </div>
      {done.giftCode ? (
        <>
          <p className="pay-msg">아래 링크를 받는 분께 카카오톡이나 문자로 보내 주세요. 링크를 처음 연 휴대폰에서 선물을 받을 수 있어요.</p>
          <div className="pay-copy">
            <input readOnly value={giftUrl} aria-label="선물 링크" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" onClick={() => navigator.clipboard?.writeText(giftUrl).then(() => setCopied(true))}>{copied ? "복사됨" : "복사"}</button>
          </div>
          <p className="pay-msg" style={{ fontSize: 13 }}>받는 분이 선물을 받기 전이라면 결제일로부터 7일 안에 전액 환불돼요.</p>
        </>
      ) : (
        <p className="pay-msg">이 브라우저에 풀이가 저장됐어요. 언제든 다시 열 수 있어요.</p>
      )}
      <a className="pay-btn" href={done.giftCode ? "/" : "/#result"} style={{ marginTop: 16 }}>
        {done.giftCode ? "처음으로" : "풀이 보러 가기"}
      </a>
    </PayShell>
  );
}
