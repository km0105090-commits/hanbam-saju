/**
 * 사업자 정보. 이용약관·환불 규정·사이트 아래쪽에 그대로 표시돼요.
 * 오픈 전에 null 인 칸을 모두 채워 주세요. (null 이면 화면에 "오픈 전 입력" 표시가 떠요)
 * 통신판매업 신고번호는 사업자등록 뒤 관할 구청에 신고하면 받아요.
 */
export const BUSINESS = {
  serviceName: "한밤사주",
  /** 상호 (사업자등록증의 상호) */
  companyName: null as string | null,
  /** 대표자 이름 */
  ceo: null as string | null,
  /** 사업자등록번호 (예: 123-45-67890) */
  bizNumber: null as string | null,
  /** 통신판매업 신고번호 (예: 2027-서울강남-01234) */
  mailOrderNumber: null as string | null,
  /** 사업장 주소 */
  address: null as string | null,
  /** 고객센터 이메일 */
  email: null as string | null,
  /** 고객센터 전화 (없으면 null 로 두고 카카오 채널만 적어도 돼요) */
  phone: null as string | null,
  /** 카카오톡 채널 이름 또는 주소 */
  kakao: null as string | null,
  /** 고객센터 답변 시간 */
  hours: "평일 10:00 ~ 18:00 (주말·공휴일 제외)",
  /** 약관 시행일 (예: "2027년 1월 1일") */
  effectiveDate: null as string | null,
};

/** 비어 있는 칸은 "[오픈 전 입력: 이름]" 으로 보여 줘요. */
export function biz(value: string | null, label: string): string {
  return value ?? `[오픈 전 입력: ${label}]`;
}
