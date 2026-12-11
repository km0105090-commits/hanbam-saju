/**
 * 주문 기록 저장소.
 *
 * ⚠️ 지금은 서버 폴더의 파일(.data/orders.json)에 저장해요. 내 컴퓨터·테스트 결제에는 충분하지만,
 *    Vercel 같은 서버리스 호스팅에서는 파일이 지워져요. 실제 오픈 전에 데이터베이스(예: Supabase, Neon)로
 *    바꿔야 해요. 바꿀 때는 이 파일의 함수 5개(createOrder·getOrder·updateOrder·findByGiftCode·listOrders)만
 *    같은 모양으로 다시 만들면 나머지 코드는 그대로 둬도 돼요.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { Order } from "./policy";

const FILE = path.join(process.env.ORDERS_DIR || path.join(process.cwd(), ".data"), "orders.json");

let queue: Promise<unknown> = Promise.resolve();
/** 동시에 두 요청이 파일을 덮어쓰지 않도록 한 줄로 세워요. */
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<Record<string, Order>> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw e;
  }
}

async function writeAll(all: Record<string, Order>) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(all, null, 1));
  await fs.rename(tmp, FILE);
}

/** 추측하기 어려운 무작위 문자열 */
export function secret(bytes = 18): string {
  return randomBytes(bytes).toString("base64url");
}

/** 토스 규칙(6~64자, 영문·숫자·-_=)에 맞는 주문번호. 예: HB20261211-Ab3dE9xK */
export function newOrderId(now = new Date()): string {
  const d = new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10).replace(/-/g, "");
  return `HB${d}-${randomBytes(6).toString("base64url")}`;
}

export function createOrder(o: Order): Promise<Order> {
  return locked(async () => {
    const all = await readAll();
    if (all[o.orderId]) throw new Error("주문번호가 겹쳤어요.");
    all[o.orderId] = o;
    await writeAll(all);
    return o;
  });
}

export async function getOrder(orderId: string): Promise<Order | null> {
  const all = await readAll();
  return all[orderId] ?? null;
}

/** 주문을 읽어 바꾼 뒤 저장. fn 이 null 을 돌려주면 저장하지 않아요. */
export function updateOrder(orderId: string, fn: (o: Order) => Order | null): Promise<Order | null> {
  return locked(async () => {
    const all = await readAll();
    const cur = all[orderId];
    if (!cur) return null;
    const next = fn(structuredClone(cur));
    if (!next) return cur;
    all[orderId] = next;
    await writeAll(all);
    return next;
  });
}

export async function findByGiftCode(code: string): Promise<Order | null> {
  const all = await readAll();
  return Object.values(all).find((o) => o.gift?.code === code) ?? null;
}

export async function listOrders(): Promise<Order[]> {
  const all = await readAll();
  return Object.values(all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
