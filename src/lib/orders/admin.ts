import { timingSafeEqual } from "node:crypto";

/** 운영자 화면(/admin) 비밀번호 확인. .env.local 의 ADMIN_PASSWORD 와 같아야 해요. */
export function isAdmin(req: Request): boolean {
  const want = process.env.ADMIN_PASSWORD ?? "";
  const got = req.headers.get("x-admin-key") ?? "";
  if (want.length < 8) return false; // 비밀번호가 없거나 너무 짧으면 운영자 화면을 잠가요.
  const a = Buffer.from(want), b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}
