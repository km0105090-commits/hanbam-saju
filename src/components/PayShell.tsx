import Link from "next/link";
import "@/app/policy.css";
import "@/app/pay.css";

/** 결제·선물·운영자 화면이 같이 쓰는 간단한 틀 */
export default function PayShell({ title, children, wide }: { title: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={"pol pay" + (wide ? " pay-wide" : "")}>
      <header className="pol-top">
        <Link href="/" className="pol-brand" aria-label="한밤사주 홈으로">
          <span className="pol-seal" aria-hidden="true">한밤</span>한밤사주
        </Link>
      </header>
      <main className="pol-body">
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}
