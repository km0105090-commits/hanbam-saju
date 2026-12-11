"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- 첫 화면(샘플 화면 스크립트)은 새로 불러와야 제대로 떠서 일반 링크를 써요 */

import { useEffect, useState } from "react";
import PayShell from "@/components/PayShell";

export default function FailPage() {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소·주소창 값은 화면이 뜬 뒤에만 읽을 수 있어요
    setMsg(q.get("code") === "PAY_PROCESS_CANCELED" ? "결제를 취소하셨어요." : q.get("message") || "결제가 완료되지 않았어요.");
  }, []);
  return (
    <PayShell title="결제가 되지 않았어요">
      <p className="pay-msg">{msg} 돈은 빠져나가지 않았어요.</p>
      <a className="pay-btn" href="/checkout">다시 결제하기</a>
      <a className="pay-btn ghost" href="/">처음으로</a>
    </PayShell>
  );
}
