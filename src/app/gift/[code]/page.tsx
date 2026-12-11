import { Suspense } from "react";
import type { Metadata } from "next";
import GiftClient from "./GiftClient";

export const metadata: Metadata = { title: "선물이 도착했어요 · 한밤사주", robots: { index: false } };

async function Gift({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <GiftClient code={code} />;
}

/** /gift/{코드} — 선물 받는 화면 */
export default function GiftPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={null}>
      <Gift params={params} />
    </Suspense>
  );
}
