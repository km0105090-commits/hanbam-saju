/**
 * 무료 미리보기의 "살짝 보이는 칸" 규칙.
 * 실제 사주(가장 짙은·옅은 기운, 일간)로 앞쪽 몇 칸은 그대로 보여 주고,
 * 가장 궁금한 칸만 블러로 가려서 "이어서 읽기"로 이어지게 해요.
 *
 * 원칙
 *  - 보이는 칸은 모두 실제 사주에서 나온 말이에요. (지어낸 숫자·사진 없음)
 *  - 가려진 칸에는 실제 답을 넣지 않아요. 화면에는 "○○" 자리 표시만 흐리게 보여요.
 *  - 겁주거나 단정하지 않기. "반드시", "100%", "놓치면" 같은 말은 쓰지 않아요. (tests/peek.test.ts 에서 검사)
 */

export const EL_NAME = ["나무", "불", "흙", "쇠", "물"];
export const EL_HANJA = "木火土金水";

export type PeekInput = {
  name: string;
  /** 일간 오행 0~4 */
  dayElement: number;
  /** 가장 짙은 기운 0~4 */
  strongest: number;
  /** 가장 옅은 기운 0~4 */
  weakest: number;
  /** 일간을 돕는 기운이 절반 이상인지 */
  strongSelf: boolean;
};

export type PeekRow = { label: string; value: string; hidden: boolean };
export type PeekCard = { title: string; rows: PeekRow[] };
export type PeekList = { title: string; items: { text: string; hidden: boolean }[] };
export type Peek = { eyebrow: string; lead: string; card: PeekCard; list: PeekList; foot: string };

/** 기운별 첫인상 (곁에 머물 사람 카드에 씀) */
const FIRST_LOOK = [
  "곧고 차분해 보이는 사람",
  "표정이 밝고 말에 온기가 있는 사람",
  "듬직하고 곁에 있으면 편안한 사람",
  "단정하고 말이 분명한 사람",
  "조용하고 생각이 깊어 보이는 사람",
];

/** 기운별 사람 사이 결 */
const STRONG_HABIT = [
  "새로운 일을 먼저 벌이고 앞장서는",
  "마음을 먼저 꺼내 보이고 분위기를 데우는",
  "자리를 지키며 사람을 받쳐 주는",
  "선을 분명히 긋고 약속을 지키는",
  "말보다 먼저 상대 마음을 살피는",
];

/** 재물 글자: 내가 이기는 오행 */
function wealthOf(dayElement: number) {
  return (dayElement + 2) % 5;
}

const el = (i: number) => `${EL_NAME[i]}(${EL_HANJA[i]})`;

/** 가린 칸에 흐리게 깔리는 자리 표시. 실제 답은 넣지 않아요. */
export const HIDDEN_MARK = "○○ ○○○ ○○";

export function buildPeek(prod: string, c: PeekInput): Peek {
  const n = c.name || "당신";
  if (prod === "life") {
    const w = wealthOf(c.dayElement);
    return {
      eyebrow: "백운 선생이 먼저 펼쳐 본 것",
      lead: `${n}님 사주에서 바로 보이는 것부터 적었네. 가장 궁금할 칸은 전체 풀이에서 이어서 짚어 주겠네.`,
      card: {
        title: `${n}님의 일과 재물 지도`,
        rows: [
          { label: "재물 글자", value: el(w), hidden: false },
          { label: "타고난 힘", value: `${el(c.strongest)}의 기운이 가장 짙음`, hidden: false },
          { label: "잘 맞는 일의 형태", value: HIDDEN_MARK, hidden: true },
          { label: "재물이 모이기 쉬운 때", value: HIDDEN_MARK, hidden: true },
        ],
      },
      list: {
        title: "앞으로 10년, 눈여겨볼 다섯 가지",
        items: [
          { text: c.strongSelf ? "스스로 서는 힘이 넉넉해서, 힘을 밖으로 쓰는 자리에서 흐름이 풀리기 쉬워요" : "혼자 버티기보다 받쳐 주는 사람과 자리가 있을 때 힘이 붙기 쉬워요", hidden: false },
          { text: `${el(c.weakest)}의 기운을 채워 주는 사람과 일할 때 균형이 편해지기 쉬워요`, hidden: false },
          { text: "다음 대운에서 달라지는 것과 준비해 두면 좋은 것", hidden: true },
          { text: "돈이 새기 쉬운 습관과 막는 방법", hidden: true },
          { text: "쉬어 가면 좋은 해와 그때의 마음가짐", hidden: true },
        ],
      },
      foot: "가려진 칸은 전체 풀이에서 여덟 글자를 하나씩 짚으며 채워 드려요.",
    };
  }
  // 연애·궁합·신년운세는 인연 쪽으로 보여 줘요.
  return {
    eyebrow: "먼저 살짝 보여 드려요",
    lead: `${n}님 여덟 글자에서 바로 읽히는 것부터 적었어요. 가장 궁금한 칸은 전체 풀이에서 이어서 열어 드려요.`,
    card: {
      title: `${n}님 곁에 오래 머물 사람`,
      rows: [
        { label: "끌리는 기운", value: el(c.weakest), hidden: false },
        { label: "첫인상", value: FIRST_LOOK[c.weakest], hidden: false },
        { label: "말투와 연락 습관", value: HIDDEN_MARK, hidden: true },
        { label: "만나게 되기 쉬운 곳", value: HIDDEN_MARK, hidden: true },
      ],
    },
    list: {
      title: "2027년 인연 흐름, 눈여겨볼 다섯 가지",
      items: [
        { text: `${n}님은 ${STRONG_HABIT[c.strongest]} 쪽이라, 관계에서도 그 역할을 먼저 맡기 쉬워요`, hidden: false },
        { text: `${el(c.weakest)}의 기운을 가진 사람 곁에서 마음이 편해지기 쉬워요`, hidden: false },
        { text: "인연의 기운이 짙어지는 달과 그 달에 해 보면 좋은 것", hidden: true },
        { text: "지난 인연과 비슷한 매듭이 보일 때 알아차리는 신호", hidden: true },
        { text: "마음을 꺼내기 좋은 타이밍", hidden: true },
      ],
    },
    foot: "가려진 칸은 전체 풀이에서 여덟 글자를 하나씩 짚으며 채워 드려요.",
  };
}
