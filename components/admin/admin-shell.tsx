"use client";
// 관리자 화면 뼈대: 헤더 + 사이드바 + 콘텐츠 (Figma ADMIN 01 ①②)
// 지금 보고 있는 메뉴를 표시하려면 현재 주소가 필요해서 클라이언트 컴포넌트예요.
// 토스트와 확인 팝업도 여기서 한 번만 준비해 두면, 모든 관리자 화면에서 바로 쓸 수 있어요.
//
// 화면 너비별
//   폰(~767px): 사이드바를 숨기고, 헤더 왼쪽 ☰ 버튼으로 여는 메뉴(왼쪽에서 밀려 나옴)
//   태블릿 · 작은 노트북(768~1279px): 아이콘만 있는 사이드바 64
//   PC(1280px~): 글자까지 있는 사이드바 220
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { useModal } from "@/components/use-modal";
import { signOut } from "@/app/login/actions";
import { ConfirmProvider } from "./confirm";
import { AICON, ChartColumn, House, ImageIcon, LogOut, Megaphone, RectangleHorizontal, Users } from "./icons";
import { NotificationBell } from "./notification-bell";
import { AdminToaster } from "./toast";

type MenuItem = { href: string; label: string; icon: React.ComponentType<typeof AICON>; ready: boolean; exact?: boolean };

// 와이어프레임 순서: 홈 / 디자인 / 회원 / 배너 / 공지사항 / 통계
const MENU: MenuItem[] = [
  { href: "/admin", label: "홈", icon: House, ready: true, exact: true },
  { href: "/admin/designs", label: "디자인", icon: ImageIcon, ready: true },
  { href: "/admin/members", label: "회원", icon: Users, ready: true },
  { href: "/admin/banners", label: "배너", icon: RectangleHorizontal, ready: true },
  { href: "/admin/notices", label: "공지사항", icon: Megaphone, ready: true },
  { href: "/admin/stats", label: "통계", icon: ChartColumn, ready: true },
];

export function AdminShell({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <ConfirmProvider>
      <AdminHeader name={name} />
      <div className="flex">
        <AdminSidebar />
        {/* 콘텐츠: 안쪽 여백 위 40 / 좌우 48
            넓은 모니터에서 표 · 버튼이 양 끝으로 벌어지지 않도록 최대 1180px로 가운데 모아요. (카카오 비즈니스 파트너센터 참고) */}
        <main className="min-w-0 flex-1 px-4 pt-6 pb-16 md:px-8 md:pt-10 md:pb-20 xl:px-12">
          <div className="mx-auto w-full max-w-[1180px]">{children}</div>
        </main>
      </div>
      <AdminToaster />
    </ConfirmProvider>
  );
}

// 헤더 (높이 64 · 스크롤해도 위에 고정)
function AdminHeader({ name }: { name: string }) {
  const [menuOpen, setMenuOpen] = useState(false); // 메뉴 항목을 누르면 이동하면서 닫혀요.

  return (
    <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-a-line bg-a-base pr-3 pl-2 md:pr-4 md:pl-6">
      {/* 폰에서만: 메뉴 열기 */}
      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        aria-label="관리자 메뉴 열기"
        aria-expanded={menuOpen}
        className="mr-1 flex size-11 items-center justify-center rounded-lg text-a-fg hover:bg-a-muted md:hidden"
      >
        <Menu {...AICON} size={24} />
      </button>
      {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}
      <Link href="/admin" className="mr-auto flex items-center gap-2" aria-label="관리자 홈">
        {/* 사용자 사이트와 같은 로고(검정 버전) + 검정 "관리자" 배지 → 사용자 사이트와 헷갈리지 않게 */}
        <Image src="/brand/naily-wordmark-black.png" alt="Naily" width={232} height={96} className="h-[26px] w-auto" />
        <span className="rounded-md bg-a-inverse px-2 py-0.5 text-xs leading-[18px] font-bold text-a-fg-inverse">관리자</span>
      </Link>
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-a-muted text-[13px] font-bold text-a-fg-secondary">
          {name.slice(0, 1)}
        </span>
        <span className="hidden text-sm leading-[22px] font-medium sm:inline">{name} 관리자님</span>
        {/* 알림 (Figma ADMIN 07): 안 읽은 수 배지 + 누르면 알림 패널 */}
        <NotificationBell />
      </div>
    </header>
  );
}

// 사이드바 (너비 220 · 1280px보다 좁은 화면에서는 아이콘만 남겨 64로 접혀요)
function AdminSidebar() {
  const pathname = usePathname();
  const isActive = (item: MenuItem) => (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <aside className="sticky top-16 hidden h-[calc(100dvh-64px)] w-16 shrink-0 flex-col border-r border-a-line bg-a-base px-2 py-4 md:flex xl:w-[220px] xl:px-4">
      <nav aria-label="관리자 메뉴" className="flex flex-1 flex-col gap-1">
        {MENU.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          const content = (
            <>
              <Icon {...AICON} />
              <span className="hidden xl:inline">{item.label}</span>
              {!item.ready && <span className="ml-auto hidden text-[11px] font-normal text-a-fg-tertiary xl:inline">준비 중</span>}
            </>
          );
          const base = "flex h-10 items-center justify-center gap-2.5 rounded-lg px-3 text-sm leading-[22px] xl:justify-start";

          if (!item.ready) {
            return (
              <span key={item.href} aria-disabled="true" title={`${item.label} (준비 중)`} className={`${base} cursor-not-allowed text-a-fg-tertiary`}>
                {content}
              </span>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              aria-current={active ? "page" : undefined}
              className={`${base} transition-colors ${active ? "bg-a-muted font-bold text-a-fg" : "text-a-fg hover:bg-a-subtle"}`}
            >
              {content}
            </Link>
          );
        })}
      </nav>

      {/* 맨 아래 구분선 아래에 로그아웃 */}
      <form action={signOut} className="border-t border-a-line pt-3">
        <button
          type="submit"
          title="로그아웃"
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg px-3 text-sm leading-[22px] text-a-fg transition-colors hover:bg-a-subtle xl:justify-start"
        >
          <LogOut {...AICON} />
          <span className="hidden xl:inline">로그아웃</span>
        </button>
      </form>
    </aside>
  );
}

// 폰 전용 메뉴: 왼쪽에서 밀려 나오는 패널 (너비 280) · 딤 · ESC · ✕로 닫혀요
function MobileMenu({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, onClose);
  const isActive = (item: MenuItem) => (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="관리자 메뉴">
      <button type="button" tabIndex={-1} aria-label="닫기" onClick={onClose} className="absolute inset-0 bg-a-dim" />
      <div ref={ref} className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col bg-a-base shadow-xl">
        <div className="flex h-16 items-center justify-between border-b border-a-line pr-2 pl-5">
          <span className="text-base font-bold">메뉴</span>
          <button type="button" onClick={onClose} aria-label="메뉴 닫기" className="flex size-11 items-center justify-center rounded-lg hover:bg-a-muted">
            <X {...AICON} size={22} />
          </button>
        </div>
        <nav aria-label="관리자 메뉴" className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {MENU.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={`flex h-12 items-center gap-3 rounded-lg px-3 text-base ${active ? "bg-a-muted font-bold" : "hover:bg-a-subtle"}`}
              >
                <Icon {...AICON} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <form action={signOut} className="border-t border-a-line p-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
          <button type="submit" className="flex h-12 w-full items-center gap-3 rounded-lg px-3 text-base hover:bg-a-subtle">
            <LogOut {...AICON} />
            로그아웃
          </button>
        </form>
      </div>
    </div>
  );
}
