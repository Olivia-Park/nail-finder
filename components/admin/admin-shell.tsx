"use client";
// 관리자 화면 뼈대: 헤더 + 사이드바 + 콘텐츠 (Figma ADMIN 01 ①②)
// 지금 보고 있는 메뉴를 표시하려면 현재 주소가 필요해서 클라이언트 컴포넌트예요.
// 토스트와 확인 팝업도 여기서 한 번만 준비해 두면, 모든 관리자 화면에서 바로 쓸 수 있어요.
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/login/actions";
import { ConfirmProvider } from "./confirm";
import { AICON, Bell, ChartColumn, House, ImageIcon, LogOut, Megaphone, RectangleHorizontal, Users } from "./icons";
import { AdminToaster, notify } from "./toast";

type MenuItem = { href: string; label: string; icon: React.ComponentType<typeof AICON>; ready: boolean; exact?: boolean };

// 와이어프레임 순서: 홈 / 디자인 / 회원 / 배너 / 공지사항 / 통계
const MENU: MenuItem[] = [
  { href: "/admin", label: "홈", icon: House, ready: true, exact: true },
  { href: "/admin/designs", label: "디자인", icon: ImageIcon, ready: true },
  { href: "/admin/members", label: "회원", icon: Users, ready: false },
  { href: "/admin/banners", label: "배너", icon: RectangleHorizontal, ready: true },
  { href: "/admin/notices", label: "공지사항", icon: Megaphone, ready: true },
  { href: "/admin/stats", label: "통계", icon: ChartColumn, ready: false },
];

export function AdminShell({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <ConfirmProvider>
      <AdminHeader name={name} />
      <div className="flex">
        <AdminSidebar />
        {/* 콘텐츠: 안쪽 여백 위 40 / 좌우 48
            넓은 모니터에서 표 · 버튼이 양 끝으로 벌어지지 않도록 최대 1180px로 가운데 모아요. (카카오 비즈니스 파트너센터 참고) */}
        <main className="min-w-0 flex-1 px-12 pt-10 pb-20">
          <div className="mx-auto w-full max-w-[1180px]">{children}</div>
        </main>
      </div>
      <AdminToaster />
    </ConfirmProvider>
  );
}

// 헤더 (높이 64 · 스크롤해도 위에 고정)
function AdminHeader({ name }: { name: string }) {
  return (
    <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-a-line bg-a-base pr-4 pl-6">
      <Link href="/admin" className="flex items-center gap-2" aria-label="관리자 홈">
        {/* 사용자 사이트와 같은 로고(검정 버전) + 검정 "관리자" 배지 → 사용자 사이트와 헷갈리지 않게 */}
        <Image src="/brand/naily-wordmark-black.png" alt="Naily" width={232} height={96} className="h-[26px] w-auto" />
        <span className="rounded-md bg-a-inverse px-2 py-0.5 text-xs leading-[18px] font-bold text-a-fg-inverse">관리자</span>
      </Link>
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-a-muted text-[13px] font-bold text-a-fg-secondary">
          {name.slice(0, 1)}
        </span>
        <span className="text-sm leading-[22px] font-medium">{name} 관리자님</span>
        {/* 알림: 자리만 만들어 두고, 누르면 "준비 중" 안내 (ADMIN 07은 회원 · 찜 기능 이후에 만들어요) */}
        <button
          type="button"
          aria-label="알림"
          onClick={() => notify.info("알림 기능은 준비 중이에요")}
          className="ml-1 flex size-10 items-center justify-center rounded-full text-a-fg transition-colors hover:bg-a-muted focus-visible:outline-2 focus-visible:outline-a-inverse"
        >
          <Bell {...AICON} size={22} />
        </button>
      </div>
    </header>
  );
}

// 사이드바 (너비 220 · 1280px보다 좁은 화면에서는 아이콘만 남겨 64로 접혀요)
function AdminSidebar() {
  const pathname = usePathname();
  const isActive = (item: MenuItem) => (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <aside className="sticky top-16 flex h-[calc(100dvh-64px)] w-16 shrink-0 flex-col border-r border-a-line bg-a-base px-2 py-4 xl:w-[220px] xl:px-4">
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
