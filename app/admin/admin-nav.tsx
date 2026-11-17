"use client";
// 관리자 상단 메뉴. 지금 보고 있는 메뉴를 강조하려면 현재 주소를 알아야 해서 클라이언트 컴포넌트예요.
import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU = [
  { href: "/admin/designs/new", label: "디자인 등록", ready: true },
  { href: "/admin/designs", label: "디자인 목록", ready: true },
  { href: "/admin/notices", label: "공지사항", ready: true },
  { href: "/admin/banners", label: "배너", ready: true },
  { href: "/admin/members", label: "회원 관리", ready: false },
];

export function AdminNav() {
  const pathname = usePathname();

  // "/admin/designs/new"에 있을 때 "디자인 목록"까지 같이 켜지지 않도록 가장 긴(구체적인) 메뉴 하나만 선택해요.
  const active = MENU.filter((m) => pathname === m.href || pathname.startsWith(`${m.href}/`)).sort(
    (a, b) => b.href.length - a.href.length,
  )[0]?.href;

  return (
    <nav className="-mx-4 mb-6 flex gap-1 overflow-x-auto px-4 text-sm">
      {MENU.map((item) =>
        item.ready ? (
          <Link
            key={item.href}
            href={item.href}
            className={`shrink-0 rounded-lg px-3 py-1.5 ${
              active === item.href
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
            }`}
          >
            {item.label}
          </Link>
        ) : (
          <span key={item.href} className="shrink-0 cursor-not-allowed rounded-lg px-3 py-1.5 text-zinc-300 dark:text-zinc-700">
            {item.label}
            <span className="ml-1 text-[10px]">준비 중</span>
          </span>
        ),
      )}
    </nav>
  );
}
