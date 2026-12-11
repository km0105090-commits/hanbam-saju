/**
 * 개인정보처리방침(/privacy)에 들어가는 "맡기는 곳·해외로 보내는 곳" 목록.
 * null 인 칸은 화면에 "[오픈 전 입력: …]" 으로 보여요. 오픈 전에 채워 주세요.
 *
 * ✏️ 바꿔야 할 때
 *  - 호스팅(사이트를 올리는 곳)을 정하면 processors 와 overseas 에 적어요. (예: Vercel 이면 미국)
 *  - 문자(알림톡) 발송 업체를 쓰기 시작하면 processors 에 추가해요.
 *  - 방문 통계(구글 애널리틱스 등)를 넣으면 analytics 에 이름을 적어요.
 */
type Processor = { name: string | null; job: string };
type Overseas = {
  company: string | null;
  country: string | null;
  contact: string | null;
  items: string;
  purpose: string;
  when: string;
  retention: string | null;
};

export const PRIVACY = {
  /** 유료 풀이 열람 기간(일). 환불 규정의 "열람 기간"과 같아야 해요. */
  readingDays: 30,
  processors: [
    { name: "토스페이먼츠 주식회사", job: "결제 처리, 결제 취소·환불" },
    { name: null, job: "웹사이트 호스팅·서버 운영 (호스팅 업체를 정하면 입력)" },
  ] as Processor[],
  overseas: [
    {
      company: "Anthropic, PBC",
      country: "미국",
      contact: "privacy@anthropic.com",
      items: "이름 또는 별명, 생년월일시, 성별, 고른 고민, 궁합 상대방의 같은 정보",
      purpose: "AI로 유료 사주 풀이 문장 만들기",
      when: "유료 풀이를 만들 때마다 암호화된 네트워크로 전송",
      retention: null,
    },
  ] as Overseas[],
  /** 방문 통계 도구 이름 (없으면 null) */
  analytics: null as string | null,
};
