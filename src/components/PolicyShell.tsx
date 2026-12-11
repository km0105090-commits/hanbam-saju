import Link from "next/link";
import { BUSINESS, biz } from "@/config/business";
import "@/app/policy.css";

/** 이용약관·환불 규정·개인정보처리방침 페이지가 같이 쓰는 틀 (위쪽 탭 + 아래쪽 사업자 정보). */
export default function PolicyShell({
  current,
  title,
  children,
}: {
  current: "terms" | "refund" | "privacy";
  title: string;
  children: React.ReactNode;
}) {
  const b = BUSINESS;
  return (
    <div className="pol">
      <header className="pol-top">
        <Link href="/" className="pol-brand" aria-label="한밤사주 홈으로">
          <span className="pol-seal" aria-hidden="true">한밤</span>한밤사주
        </Link>
        <nav className="pol-tabs" aria-label="약관">
          <Link href="/terms" aria-current={current === "terms" ? "page" : undefined}>이용약관</Link>
          <Link href="/refund" aria-current={current === "refund" ? "page" : undefined}>환불 규정</Link>
          <Link href="/privacy" aria-current={current === "privacy" ? "page" : undefined}>개인정보</Link>
        </nav>
      </header>

      <main className="pol-body">
        <h1>{title}</h1>
        <p className="pol-date">시행일: {biz(b.effectiveDate, "시행일")}</p>
        {children}
      </main>

      <footer className="pol-foot">
        <p>
          상호 {biz(b.companyName, "상호")} · 대표 {biz(b.ceo, "대표자")}
        </p>
        <p>
          사업자등록번호 {biz(b.bizNumber, "사업자등록번호")} · 통신판매업 신고 {biz(b.mailOrderNumber, "통신판매업 신고번호")}
        </p>
        <p>주소 {biz(b.address, "사업장 주소")}</p>
        <p>
          고객센터 {biz(b.email, "이메일")}
          {b.phone ? ` · ${b.phone}` : ""}
          {b.kakao ? ` · 카카오톡 ${b.kakao}` : ""} · {b.hours}
        </p>
        <p className="pol-foot-links">
          <Link href="/terms">이용약관</Link> · <Link href="/refund">환불 규정</Link> · <Link href="/privacy"><strong>개인정보처리방침</strong></Link> · <Link href="/">홈으로</Link>
        </p>
      </footer>
    </div>
  );
}
