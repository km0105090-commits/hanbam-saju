import type { Metadata } from "next";

export const metadata: Metadata = { title: "운영자 · 한밤사주", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
