import { NextResponse, connection } from "next/server";
import { activeSales, upcomingSales } from "@/config/timesale";

/**
 * GET /api/timesale — 지금 진행 중인 타임세일과 다음 세일 예고.
 * 화면은 이 값으로 할인 배지·카운트다운을 그려요. 세일 일정은 src/config/timesale.ts 에서 바꿔요.
 * 개발 중에는 ?at=2026-12-08T09:00:00%2B09:00 처럼 시각을 바꿔서 미리 볼 수 있어요. (실서버에서는 무시)
 */
export async function GET(req: Request) {
  await connection();
  let now = Date.now();
  const at = new URL(req.url).searchParams.get("at");
  if (at && process.env.NODE_ENV !== "production" && !Number.isNaN(Date.parse(at))) now = Date.parse(at);
  return NextResponse.json(
    { now: new Date(now).toISOString(), sales: activeSales(now), upcoming: upcomingSales(now, 3) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
