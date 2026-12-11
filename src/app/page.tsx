import { LEGACY_MARKUP } from "@/legacy/markup";
import LegacyBoot from "@/components/LegacyBoot";
import { BUSINESS, biz } from "@/config/business";

/** 사이트 아래쪽 사업자 정보 한 줄 (전자상거래법상 표시 의무). 값은 src/config/business.ts 에서 바꿔요. */
function bizInfo(): string {
  const b = BUSINESS;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc(
    [
      `상호 ${biz(b.companyName, "상호")}`,
      `대표 ${biz(b.ceo, "대표자")}`,
      `사업자등록번호 ${biz(b.bizNumber, "사업자등록번호")}`,
      `통신판매업 신고 ${biz(b.mailOrderNumber, "통신판매업 신고번호")}`,
      `주소 ${biz(b.address, "사업장 주소")}`,
      `고객센터 ${biz(b.email, "이메일")}${b.phone ? " · " + b.phone : ""}`,
    ].join(" · "),
  );
}

/**
 * 한밤사주 첫 화면.
 * 지금은 claude.ai 에서 만든 샘플 화면을 그대로 옮겨 왔고, 만세력 계산만 진짜 엔진(src/lib/saju)으로 바꿨어요.
 * 앞으로 화면을 하나씩 React 컴포넌트로 옮기면 됩니다.
 */
export default function Home() {
  const html = LEGACY_MARKUP.replaceAll("{{BIZ_INFO}}", bizInfo());
  return (
    <>
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: html }} />
      <LegacyBoot />
    </>
  );
}
