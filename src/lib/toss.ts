/**
 * 토스페이먼츠 서버 API (승인·취소). 비밀 키는 .env.local 의 TOSS_SECRET_KEY 에만 둬요.
 * 테스트 키(test_ 로 시작)면 실제 돈이 나가지 않아요.
 */
const API = "https://api.tosspayments.com/v1/payments";

function auth(): string | null {
  const k = process.env.TOSS_SECRET_KEY;
  return k ? "Basic " + Buffer.from(k + ":").toString("base64") : null;
}

export const tossReady = () => Boolean(process.env.TOSS_SECRET_KEY);
export const tossIsTest = () => (process.env.TOSS_SECRET_KEY ?? "").startsWith("test_");

type TossResult = { ok: true; data: Record<string, unknown> } | { ok: false; status: number; message: string; code?: string };

async function call(url: string, body: unknown, idempotencyKey?: string): Promise<TossResult> {
  const a = auth();
  if (!a) return { ok: false, status: 503, message: "아직 결제 키가 설정되지 않았어요. (TOSS_SECRET_KEY)" };
  const headers: Record<string, string> = { Authorization: a, "Content-Type": "application/json" };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  try {
    const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) return { ok: false, status: res.status, message: String(data.message ?? "결제사 요청에 실패했어요."), code: data.code as string };
    return { ok: true, data };
  } catch {
    return { ok: false, status: 502, message: "결제사에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
}

/** 결제 승인 */
export function confirmPayment(paymentKey: string, orderId: string, amount: number) {
  return call(`${API}/confirm`, { paymentKey, orderId, amount }, `confirm-${orderId}`);
}

/** 결제 취소(환불). amount 를 빼면 남은 금액 전부 취소. */
export function cancelPayment(paymentKey: string, reason: string, amount?: number, idempotencyKey?: string) {
  return call(`${API}/${encodeURIComponent(paymentKey)}/cancel`, amount ? { cancelReason: reason, cancelAmount: amount } : { cancelReason: reason }, idempotencyKey);
}
