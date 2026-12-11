"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- 첫 화면(샘플 화면 스크립트)은 새로 불러와야 제대로 떠서 일반 링크를 써요 */

import { useEffect, useState } from "react";
import PayShell from "@/components/PayShell";
import { loadPurchases, savePurchase } from "@/lib/client/purchases";

type Gift = { product: string; title: string; guide: string; toName: string; fromName: string; message: string; redeemed: boolean };

export default function GiftClient({ code }: { code: string }) {
  const [g, setG] = useState<Gift | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/gift/${encodeURIComponent(code)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setG(d);
      })
      .catch((e: Error) => setErr(e.message || "선물을 찾을 수 없어요."));
  }, [code]);

  async function accept() {
    setBusy(true);
    setErr("");
    const mine = loadPurchases().find((p) => p.gift && p.orderId.startsWith("gift:" + code));
    try {
      const r = await fetch(`/api/gift/${encodeURIComponent(code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: mine?.token }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      savePurchase({ orderId: d.orderId, token: d.token, products: d.products, gift: true });
      savePurchase({ orderId: "gift:" + code, token: d.token, products: [], gift: true });
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- 첫 화면은 새로 불러와야 해요
      window.location.href = `/#${d.products[0]}`;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "선물을 받지 못했어요.");
      setBusy(false);
    }
  }

  if (err && !g) return <PayShell title="선물"><p className="pay-msg pay-err">{err}</p><a className="pay-btn" href="/">한밤사주 둘러보기</a></PayShell>;
  if (!g) return <PayShell title="선물"><p className="pay-msg">선물을 여는 중…</p></PayShell>;

  return (
    <PayShell title={`${g.toName}님께 선물이 도착했어요`}>
      <div className="gift-letter">
        <small>{g.fromName}님이 보낸 {g.guide}의 {g.title}</small>
        {g.message && <p>{g.message}</p>}
      </div>
      <p className="pay-msg">
        선물을 받으면 이 휴대폰(브라우저)에 저장돼요. 다음 화면에서 내 생년월일과 궁금한 상대의 정보를 넣으면 전체 풀이가 열려요.
      </p>
      {err && <p className="pay-msg pay-err">{err}</p>}
      <button className="pay-btn" type="button" onClick={accept} disabled={busy}>
        {g.redeemed ? "받은 선물 다시 열기" : "선물 받기"}
      </button>
    </PayShell>
  );
}
