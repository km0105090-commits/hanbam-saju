/**
 * 브라우저에 저장하는 "내가 산 풀이" 목록. 가입 없이 이 브라우저에서 다시 열 수 있게 해 줘요.
 * 화면 스크립트(public/legacy/app.js)도 같은 이름(hanbam-orders)으로 읽어요.
 */
export type Purchase = { orderId: string; token: string; products: string[]; gift?: boolean };
export type PendingCheckout = {
  orderId: string;
  orderName: string;
  amount: number;
  token: string;
  customerKey: string;
  phone?: string;
  product?: string;
  gift?: boolean;
};

const KEY = "hanbam-orders";
const PENDING = "hanbam-checkout";

export function loadPurchases(): Purchase[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function savePurchase(p: Purchase) {
  const list = loadPurchases().filter((x) => x.orderId !== p.orderId || x.token !== p.token);
  list.unshift(p);
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));
  } catch {}
}

export function loadPending(): PendingCheckout | null {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING) || "null");
  } catch {
    return null;
  }
}

export function clearPending() {
  try {
    sessionStorage.removeItem(PENDING);
  } catch {}
}
