"use client";

import { useState } from "react";
import PayShell from "@/components/PayShell";

type Quote = { amount: number; ok: boolean; why: string };
type Row = {
  orderId: string; orderName: string; amount: number; remaining: number; status: string; createdAt: string; paidAt: string | null;
  method: string | null; phone: string; phoneFull: string; opened: Record<string, string>;
  gift: { toName: string; fromName: string; redeemed: boolean } | null;
  refunds: { at: string; amount: number; reason: string }[];
  quote: Record<"change_of_mind" | "our_fault" | "duplicate", Quote>;
};

const STATUS: Record<string, string> = { paid: "결제 완료", partially_refunded: "부분 환불", refunded: "환불 완료", failed: "결제 실패" };
const REASON = { change_of_mind: "고객 요청(단순 변심)", our_fault: "풀이 문제(우리 잘못)", duplicate: "중복 결제" } as const;
const won = (n: number) => n.toLocaleString("ko-KR") + "원";
const kst = (s: string | null) => (s ? new Date(s).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) : "-");

/** 운영자 화면: 주문 목록 보기, 환불 규정대로 환불하기. 비밀번호는 .env.local 의 ADMIN_PASSWORD */
export default function AdminPage() {
  const [key, setKey] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [reason, setReason] = useState<Record<string, keyof typeof REASON>>({});

  async function load(k = key) {
    setErr("");
    const r = await fetch("/api/admin/orders", { headers: { "x-admin-key": k } });
    const d = await r.json();
    if (!r.ok) return setErr(d.error);
    setRows(d.orders);
  }

  async function refund(row: Row) {
    const rs = reason[row.orderId] ?? "change_of_mind";
    const qt = row.quote[rs];
    if (!qt.ok) return setErr(qt.why);
    if (!window.confirm(`${row.orderId}\n${won(qt.amount)} 환불할까요?\n(${qt.why})\n\n되돌릴 수 없어요.`)) return;
    const r = await fetch("/api/admin/refund", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ orderId: row.orderId, reason: rs }),
    });
    const d = await r.json();
    if (!r.ok) return setErr(d.error);
    await load();
  }

  if (!rows)
    return (
      <PayShell title="운영자 · 주문 관리">
        <form className="adm-login" onSubmit={(e) => { e.preventDefault(); load(); }}>
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="운영자 비밀번호" aria-label="운영자 비밀번호" />
          <button className="pay-btn" style={{ width: "auto" }} type="submit">들어가기</button>
        </form>
        {err && <p className="pay-msg pay-err">{err}</p>}
      </PayShell>
    );

  const t = q.replace(/\D/g, "");
  const shown = rows.filter((r) => !q || r.orderId.includes(q) || (t.length >= 4 && r.phoneFull.includes(t)));
  return (
    <PayShell title="운영자 · 주문 관리" wide>
      <div className="adm-login" style={{ marginBottom: 12 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="주문번호 또는 휴대폰 번호(4자리 이상)로 찾기" />
        <button className="pay-btn" style={{ width: "auto" }} type="button" onClick={() => load()}>새로고침</button>
      </div>
      {err && <p className="pay-msg pay-err">{err}</p>}
      <table className="adm-table">
        <thead><tr><th>주문</th><th>금액</th><th>상태</th><th>열람</th><th>환불</th></tr></thead>
        <tbody>
          {shown.map((r) => {
            const rs = reason[r.orderId] ?? "change_of_mind";
            const qt = r.quote[rs];
            return (
              <tr key={r.orderId}>
                <td>{r.orderName}<small>{r.orderId}</small><small>{r.phone} · 결제 {kst(r.paidAt)}</small>
                  {r.gift && <small>선물: {r.gift.fromName} → {r.gift.toName} ({r.gift.redeemed ? "받음" : "아직 안 받음"})</small>}</td>
                <td>{won(r.amount)}{r.remaining !== r.amount && <small>남은 금액 {won(r.remaining)}</small>}</td>
                <td>{STATUS[r.status] ?? r.status}{r.refunds.map((f, i) => <small key={i}>{kst(f.at)} {won(f.amount)} · {f.reason}</small>)}</td>
                <td>{Object.keys(r.opened).length ? Object.entries(r.opened).map(([p, at]) => <small key={p}>{p} {kst(at)}</small>) : <small>안 열어 봄</small>}</td>
                <td>
                  {r.remaining > 0 && (r.status === "paid" || r.status === "partially_refunded") ? (
                    <>
                      <select value={rs} onChange={(e) => setReason({ ...reason, [r.orderId]: e.target.value as keyof typeof REASON })}>
                        {Object.entries(REASON).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                      <small>{qt.ok ? `${won(qt.amount)} · ${qt.why}` : qt.why}</small>
                      <button type="button" disabled={!qt.ok} onClick={() => refund(r)}>환불하기</button>
                    </>
                  ) : <small>-</small>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!shown.length && <p className="pay-msg">주문이 없어요.</p>}
    </PayShell>
  );
}
