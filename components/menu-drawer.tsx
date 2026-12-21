"use client";
// 전체 메뉴 (Figma SCREEN 13): 오른쪽에서 왼쪽으로 열리는 드로어
// - 너비 300px (화면의 최대 80%) · 배경 bg/elevated
// - 지금 보고 있는 메뉴는 흰 글자 + 포인트 컬러 점, 나머지는 회색
// - 딤(뒤 배경) · ✕ · ESC · 메뉴 이동 시 닫혀요
// - 맨 위: 로그인 전에는 카카오 로그인 안내, 로그인 후에는 프로필 → 내 정보
// - 2026-11-25 디자인 수정: 닫기 줄 48 + 구분선, ✕ 44, 프로필 위아래 여백 14, 화면 모드 두 줄, 인스타그램 줄 오른쪽 정렬
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Avatar } from "@/components/avatar";
import { ArrowUpRight, ChevronRight, ICON, InstagramIcon, X } from "@/components/icons";
import { ThemeToggle } from "@/components/theme";
import { useModal } from "@/components/use-modal";
import { session, useSession } from "@/lib/session-store";
import { SITE } from "@/lib/site";

// needsLogin: 로그인 전에 누르면 이동 대신 로그인 바텀시트를 열어요.
type MenuItem = { label: string; href: string; external?: boolean; soon?: boolean; needsLogin?: boolean };

const MENU: MenuItem[] = [
  { label: "홈", href: "/" },
  { label: "찜한 디자인", href: "/saved", needsLogin: true },
  { label: "공지사항", href: "/notice" },
  { label: "후원하기", href: "/support" },
  { label: "제휴 · 문의하기", href: SITE.kakaoChatUrl, external: true },
];

export function MenuDrawer({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const loggedIn = useSession((s) => s.user !== null);
  useModal(panelRef, onClose);

  // 메뉴를 닫고 로그인 바텀시트를 열어요.
  function openLogin(reason: "menu" | "saved", next: string) {
    onClose();
    session.openLogin(reason, next);
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="전체 메뉴">
      <button type="button" aria-label="메뉴 닫기" tabIndex={-1} onClick={onClose} className="absolute inset-0 animate-fade-in bg-dim" />
      <div
        ref={panelRef}
        className="absolute inset-y-0 right-0 flex h-dvh w-[min(300px,80vw)] animate-slide-in-right flex-col bg-elevated"
      >
        {/* 닫기 줄: 높이 48 + 아래 구분선. ✕ 터치 영역은 44×44 (애플 권장 최소 크기) */}
        <div className="flex h-12 shrink-0 items-center justify-end border-b border-line pr-2">
          <button type="button" aria-label="메뉴 닫기" onClick={onClose} className="flex size-11 items-center justify-center rounded-full hover:bg-hover">
            <X size={24} {...ICON} />
          </button>
        </div>

        <AccountArea onClose={onClose} onLogin={() => openLogin("menu", window.location.pathname + window.location.search)} />

        <nav aria-label="전체 메뉴" className="py-2">
          <ul>
            {MENU.map((item) => {
              const current = !item.external && pathname === item.href;
              const row = "flex h-14 w-full items-center gap-2 pr-5 pl-6 text-[17px] leading-6 font-bold tracking-[-0.005em]";

              if (item.soon) {
                return (
                  <li key={item.href}>
                    <span className={`${row} cursor-not-allowed text-fg-tertiary`} aria-disabled="true">
                      {item.label}
                      <span className="text-xs font-normal">준비 중</span>
                    </span>
                  </li>
                );
              }

              if (item.needsLogin && !loggedIn) {
                return (
                  <li key={item.href}>
                    <button type="button" onClick={() => openLogin("saved", item.href)} className={`${row} text-fg-secondary hover:text-fg`}>
                      {item.label}
                      <span className="flex-1" />
                      <ChevronRight size={18} {...ICON} className="text-fg-tertiary" />
                    </button>
                  </li>
                );
              }

              if (item.external) {
                return (
                  <li key={item.href}>
                    <a href={item.href} target="_blank" rel="noopener noreferrer" onClick={onClose} className={`${row} text-fg-secondary hover:text-fg`}>
                      {item.label}
                      <span className="flex-1" />
                      <ArrowUpRight size={16} {...ICON} />
                    </a>
                  </li>
                );
              }

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={current ? "page" : undefined}
                    className={`${row} ${current ? "text-fg" : "text-fg-secondary hover:text-fg"}`}
                  >
                    {item.label}
                    {current && <span className="size-1.5 rounded-full bg-point" aria-hidden />}
                    <span className="flex-1" />
                    <ChevronRight size={18} {...ICON} className="text-fg-tertiary" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex-1" />

        {/* 화면 모드: 시스템 · 라이트 · 다크 (components/theme.tsx) */}
        <div className="border-t border-line px-5 py-4 pl-6">
          <ThemeToggle />
        </div>

        {/* 인스타그램: 오른쪽 정렬, "@" 없이 계정 이름만. 화살표는 글자 아래선에 맞춰요. */}
        <div className="flex justify-end border-t border-line pt-5 pr-5 pb-[max(40px,env(safe-area-inset-bottom))] pl-6">
          <a
            href={SITE.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Naily 인스타그램 (새 창)"
            className="inline-flex items-center gap-1.5 text-sm leading-5 text-fg-secondary hover:text-fg"
          >
            <InstagramIcon size={18} />
            <span className="inline-flex items-end gap-[3px]">
              {SITE.instagramHandle}
              <ArrowUpRight size={14} {...ICON} className="mb-[3px]" />
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}

// 메뉴 맨 위 계정 영역
// 로그인 확인 중(status: loading)에는 자리를 비워 둬요. (잠깐 "로그인" 버튼이 보였다 바뀌는 깜빡임 방지)
function AccountArea({ onClose, onLogin }: { onClose: () => void; onLogin: () => void }) {
  const ready = useSession((s) => s.status === "ready");
  const user = useSession((s) => s.user);
  // 로그인 확인 중 자리: 로그인 후 프로필 줄 높이(아바타 48 + 위아래 14)와 같게
  if (!ready) return <div className="h-[77px] border-b border-line" aria-hidden />;

  if (!user) {
    return (
      <div className="border-b border-line px-5 py-3.5">
        <p className="mb-3.5 text-[15px] leading-[22px] font-medium">
          로그인하고
          <br />
          마음에 드는 디자인을
          <br />
          찜해 두세요
        </p>
        <KakaoMenuButton onClick={onLogin} />
      </div>
    );
  }

  return (
    <div className="border-b border-line">
      <Link href="/me" onClick={onClose} className="flex items-center gap-3 py-3.5 pr-4 pl-5 hover:bg-hover">
        <Avatar url={user.avatarUrl} size={48} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[17px] leading-6 font-bold">{user.nickname ?? "회원"} 님</span>
          {/* 관리자는 /admin/login 이메일 계정이라, 카카오 로그인과 구분해서 보여줘요 */}
          <span className="text-[13px] leading-[18px] text-fg-tertiary">
            {user.isAdmin ? "관리자 계정 로그인 중" : "카카오 로그인 중"}
          </span>
        </span>
        <ChevronRight size={20} {...ICON} className="text-fg-tertiary" />
      </Link>
    </div>
  );
}

// 메뉴 안의 카카오 버튼: 바로 카카오로 보내지 않고, 약관 안내가 있는 로그인 시트를 먼저 띄워요.
function KakaoMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-kakao text-base leading-6 font-bold text-black/85 hover:brightness-95"
    >
      <svg width="20" height="20" viewBox="0 0 18 18" aria-hidden>
        <path
          fill="#000000"
          d="M9 1.5C4.58 1.5 1 4.29 1 7.71c0 2.2 1.47 4.13 3.68 5.23l-.94 3.46c-.08.3.26.54.52.37l4.13-2.73c.2.02.4.03.61.03 4.42 0 8-2.79 8-6.21S13.42 1.5 9 1.5Z"
        />
      </svg>
      카카오 로그인
    </button>
  );
}
