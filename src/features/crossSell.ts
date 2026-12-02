/**
 * 영상 참고 기능 두 가지
 *  1) 결과 아래 "이어서 보면 좋은 풀이" — 지금 본 풀이·고른 상태·실제 사주로 다음 풀이 2~3개 추천
 *  2) 결제 화면 단품/묶음 선택 — 단품이 기본 선택, 묶음은 할인된 값으로 옆에 보여 줌
 * 추천 규칙은 src/lib/upsell.ts, 가격은 src/config/products.ts 에 있어요.
 */
import { BUNDLES, PRODUCTS, bundleFor, bundlesFor, discountOf, listPriceOf, type ProductId } from "@/config/products";
import { ELEMENT_NAME, elementBalance } from "@/lib/saju";
import { nextHeadline, recommendNext } from "@/lib/upsell";
import { esc } from "./profile";
import { legacySaju, type LegacyState } from "./views";

const won = (n: number) => n.toLocaleString("ko-KR") + "원";

export function decorateNext(s: LegacyState) {
  const body = document.getElementById("resultBody");
  if (!body || !s?.birth || body.querySelector("[data-next]")) return;
  const r = legacySaju(s);
  const bal = r ? elementBalance(r) : null;
  const ctx = {
    name: s.name || "",
    status: s.status,
    strong: bal ? ELEMENT_NAME[bal.strongest] : undefined,
    weak: bal ? ELEMENT_NAME[bal.weakest[0]] : undefined,
  };
  const picks = recommendNext(s.prod || "love", ctx);
  if (!picks.length) return;
  const sec = document.createElement("section");
  sec.className = "fx-next";
  sec.dataset.next = "";
  sec.innerHTML =
    `<p class="fx-next-eyebrow">이어서 보면 좋은 풀이</p>` +
    `<p class="fx-next-lead">${esc(nextHeadline(ctx))}</p>` +
    `<div class="fx-next-list">` +
    picks.map((p) => {
      const P = PRODUCTS[p.id];
      return `<button type="button" class="fx-next-card" data-next-go="${p.id}">` +
        `<span class="fx-next-tag">${esc(P.guide)} · ${esc(P.title)}</span>` +
        `<span class="fx-next-line">${esc(p.line)}</span>` +
        `<span class="fx-next-foot"><b>${esc(p.btn)}</b><span>${won(P.price)}</span></span></button>`;
    }).join("") +
    `</div>`;
  // 마무리 편지 바로 앞에 끼워요. (편지·안내문은 맨 끝에 남도록)
  const secs = body.querySelectorAll(":scope > .r-sec");
  const closing = secs[secs.length - 1];
  if (closing) closing.before(sec); else body.appendChild(sec);
  sec.querySelectorAll<HTMLElement>("[data-next-go]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.nextGo!;
    if (location.hash === "#" + id) window.dispatchEvent(new HashChangeEvent("hashchange"));
    else location.hash = id;
  }));
}

/**
 * 결제 시트의 가격 칸: 단품 / 2개 묶음(추천) / 3개 묶음. 묶음이 없으면 null (기존 화면 그대로)
 * 줄 그은 값은 지어낸 정가가 아니라 "따로 살 때 합계"예요. 기본 선택은 단품이에요.
 */
export function payOptions(prod: string): string | null {
  const P = PRODUCTS[prod as ProductId];
  const bids = bundlesFor(prod);
  if (!P || !bids.length) return null;
  const pick = bundleFor(prod);
  const plan = (id: string, title: string, sub: string, price: string, checked: boolean, tag = "") =>
    `<label class="fx-plan"><input type="radio" name="fx-plan" value="${id}"${checked ? " checked" : ""}>` +
    `<span class="fx-plan-txt"><b>${tag}${esc(title)}</b><small>${sub}</small></span>` +
    `<span class="fx-plan-price">${price}</span></label>`;
  return `<div class="fx-plans" role="radiogroup" aria-label="결제할 풀이 고르기">` +
    plan(prod, `${P.title}만`, "11개 장 · 웹 + PDF", `<b>${won(P.price)}</b>`, true) +
    bids.map((bid) => {
      const B = BUNDLES[bid];
      const others = B.items.filter((x) => x !== prod).map((x) => PRODUCTS[x].title).join(", ");
      return plan(bid, B.title, `${esc(others)}도 함께 열려요 · ${esc(B.line)}`,
        `<s aria-label="따로 사면 ${won(listPriceOf(bid))}">따로 ${won(listPriceOf(bid))}</s><b>${won(B.price)}</b><em>${discountOf(bid)}% 할인</em>`,
        false, bid === pick ? `<span class="fx-plan-tag">추천</span>` : "");
    }).join("") +
    `</div>`;
}
