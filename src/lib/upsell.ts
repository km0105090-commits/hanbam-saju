/**
 * 결과 아래 "이어서 보면 좋은 풀이" 추천 규칙.
 * 지금 본 상품 + 고른 상태(연애 중/혼자 등) + 실제 사주(가장 짙은·옅은 기운)로 다음 풀이 2~3개를 골라요.
 * 겁주거나 단정하는 말은 쓰지 않아요. ("반드시", "놓치면" 금지)
 */
import { PRODUCTS, type ProductId } from "../config/products.ts";

export type NextPick = { id: ProductId; line: string; btn: string };
export type NextContext = {
  name: string;
  /** 고른 상태 문장 (예: "썸 타는 중이에요") */
  status?: string;
  /** 가장 짙은 기운 이름 (예: "불") */
  strong?: string;
  /** 가장 옅은 기운 이름 */
  weak?: string;
};

const HAS_SOMEONE = ["썸 타는 중이에요", "연애 중이에요", "헤어진 지 얼마 안 됐어요", "연인이에요", "짝사랑이에요", "헤어진 사이예요"];

function pick(id: ProductId, line: string, btn?: string): NextPick {
  return { id, line, btn: btn ?? `${PRODUCTS[id].title} 보기` };
}

export function recommendNext(prod: string, c: NextContext): NextPick[] {
  const n = c.name || "당신";
  const someone = !!c.status && HAS_SOMEONE.includes(c.status);
  const one = pick("one", "딱 하나만 궁금하다면, 질문 하나를 골라 여덟 글자로 짧게 답해 드려요.", "한 가지 질문 풀이");
  const cards: Record<string, NextPick[]> = {
    love: someone
      ? [
          pick("match", `마음에 둔 사람이 있다면, 그 사람의 여덟 글자도 나란히 놓고 볼 차례예요. 두 사람의 실이 어디서 이어지고 어디서 엇갈리는지 홍연이 짚어 드려요.`, "그 사람과 궁합 보기"),
          pick("newyear", `2027 정미년, ${n}님에게 사람이 가까워지는 달과 쉬어 가면 좋은 달을 연지가 열두 달 편지로 열어 드려요.`),
          one,
        ]
      : [
          pick("newyear", `2027 정미년, ${n}님에게 인연의 기운이 짙어지는 달이 언제인지 연지가 열두 달 편지로 열어 드려요.`),
          pick("match", `새 인연이 다가왔을 때, 나와 결이 맞는 사람인지 두 사람의 여덟 글자로 확인해 볼 수 있어요.`, "궁합사주 보기"),
          one,
        ],
    match: [
      pick("love", `두 사람 사이에서 ${n}님이 되풀이하는 연애 습관은 혼자의 사주에서 더 또렷하게 보여요. 한결이 ${n}님 쪽 실만 따로 풀어 드려요.`),
      pick("newyear", `두 사람의 2027년이 궁금했다면, ${n}님의 열두 달 흐름부터 먼저 열어 보세요.`),
      one,
    ],
    newyear: c.status === "좋은 사람을 만나는 해"
      ? [
          pick("love", `좋은 사람을 바란다면, 어떤 얼굴의 인연이 ${n}님과 잘 맞는지 한결이 열한 장으로 짚어 드려요.`),
          pick("life", `한 해 너머의 큰 물길, 10년마다 바뀌는 대운을 백운 선생이 짚어 드려요.`),
          one,
        ]
      : [
          pick("life", `한 해의 날씨 너머, 10년마다 바뀌는 대운의 물길이 ${n}님 삶의 어디를 지나는지 백운 선생이 짚어 드려요.`),
          pick("love", `${n}님이 어떤 사람에게 끌리고 어디서 부딪히는지, 연애의 결을 한결이 풀어 드려요.`),
          one,
        ],
    life: [
      pick("newyear", `큰 물길을 봤다면 이제 가까운 날씨를 볼 차례예요. 2027년 열두 달을 연지가 한 장씩 열어 드려요.`),
      pick("love", `${n}님의 그릇이 사람을 만날 때는 어떤 모습이 되는지, 한결이 연애의 결로 풀어 드려요.`),
      one,
    ],
  };
  const list = (cards[prod] ?? cards.love).filter((x) => x.id !== prod);
  return list.slice(0, 3);
}

/** 추천 위에 붙는 한 줄: 실제 사주에서 가장 짙은·옅은 기운을 짚어요 */
export function nextHeadline(c: NextContext) {
  const n = c.name || "당신";
  if (c.strong && c.weak && c.strong !== c.weak) return `${n}님 사주에는 ${c.strong}의 기운이 가장 짙고 ${c.weak}의 기운이 옅게 나왔어요. 이 흐름과 이어지는 풀이를 골라 봤어요.`;
  return `${n}님의 여덟 글자와 이어지는 풀이를 골라 봤어요.`;
}
