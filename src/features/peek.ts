/**
 * 무료 미리보기 "살짝 보이는 칸" — 실제 사주로 앞쪽 칸은 보여 주고, 가장 궁금한 칸만 블러로 가려요.
 * 무료 장(사주 구성·오행 균형) 바로 뒤, 잠긴 장 앞에 끼워요. 규칙은 src/lib/peek.ts 에 있어요.
 */
import { elementBalance } from "@/lib/saju";
import { buildPeek } from "@/lib/peek";
import { esc } from "./profile";
import { legacySaju, type LegacyState } from "./views";

const LOCK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

export function decoratePeek(s: LegacyState) {
  const body = document.getElementById("resultBody");
  if (!body || !s?.birth || body.querySelector("[data-peek]")) return;
  const anchor = body.querySelector(".locked-wrap");
  if (!anchor) return;
  const r = legacySaju(s);
  if (!r) return;
  const bal = elementBalance(r);
  const pk = buildPeek(s.prod || "love", {
    name: s.name || "",
    dayElement: bal.dayElement,
    strongest: bal.strongest,
    weakest: bal.weakest[0],
    strongSelf: bal.strongSelf,
  });

  const sec = document.createElement("section");
  sec.className = "fx-peek";
  sec.dataset.peek = "";
  sec.innerHTML =
    `<p class="fx-peek-eyebrow">${esc(pk.eyebrow)}</p>` +
    `<p class="fx-peek-lead">${esc(pk.lead)}</p>` +
    `<div class="fx-peek-card"><h3>${esc(pk.card.title)}</h3><dl>` +
    pk.card.rows.map((row) =>
      `<div class="fx-peek-row${row.hidden ? " is-hidden" : ""}"><dt>${esc(row.label)}</dt>` +
      (row.hidden
        ? `<dd><span class="fx-peek-blur" aria-hidden="true">${esc(row.value)}</span><span class="fx-peek-lock">${LOCK}<span class="fx-sr">전체 풀이에서 열려요</span></span></dd>`
        : `<dd>${esc(row.value)}</dd>`) +
      `</div>`).join("") +
    `</dl></div>` +
    `<div class="fx-peek-list"><h3>${esc(pk.list.title)}</h3><ol>` +
    pk.list.items.map((it, i) =>
      `<li class="${it.hidden ? "is-hidden" : ""}"><span class="fx-peek-no">${String(i + 1).padStart(2, "0")}</span>` +
      (it.hidden
        ? `<span class="fx-peek-blur" aria-hidden="true">${esc(it.text)}</span><span class="fx-peek-lock">${LOCK}<span class="fx-sr">전체 풀이에서 열려요</span></span>`
        : `<span>${esc(it.text)}</span>`) +
      `</li>`).join("") +
    `</ol></div>` +
    `<p class="fx-peek-foot">${esc(pk.foot)}</p>` +
    `<button type="button" class="btn fx-peek-go">가려진 칸 이어서 읽기</button>`;
  anchor.before(sec);
  sec.querySelector(".fx-peek-go")!.addEventListener("click", () => {
    document.getElementById("unlockBtn")?.click();
  });
}
