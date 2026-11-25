"use client";
// 사용자 화면 상단 헤더 (Figma: Header/Mobile 64px · Header/PC 80px)
// 2026-11-19: 상단 바가 잘 보이도록 키웠어요. (예전 56 · 72px / 로고 24 · 28px / 아이콘 24px)
// - 왼쪽 로고: 누르면 홈으로 이동 + 맨 위로
// - 오른쪽 돋보기: 검색 화면(/search)
// - 오른쪽 3줄 메뉴: 오른쪽에서 열리는 전체 메뉴(드로어)
// - 화면을 조금이라도 내리면 헤더 아래에 얇은 선이 생겨요.
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ICON, Menu, Search } from "@/components/icons";
import { MenuDrawer } from "@/components/menu-drawer";
import { SITE } from "@/lib/site";

export const iconButtonClass =
  "flex size-12 shrink-0 items-center justify-center rounded-full text-fg transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-fg";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b bg-canvas transition-colors ${scrolled ? "border-line-subtle" : "border-transparent"}`}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between pr-1 pl-4 md:pl-6 lg:h-20 lg:pr-6 lg:pl-8 xl:pr-0 xl:pl-0">
          <Link
            href="/"
            aria-label={`${SITE.name} 홈`}
            onClick={() => window.scrollTo({ top: 0 })}
            className="flex items-center"
          >
            {/* Logo 폴더의 "Naily Profile 640×640"에서 글자만 잘라낸 이미지 · 높이 모바일 28px / PC 32px */}
            {/* 로고: 라이트 모드는 검정 글자, 다크 모드는 흰 글자 */}
            <Image src="/brand/naily-wordmark-black.png" alt={SITE.name} width={232} height={96} preload className="h-7 w-auto lg:h-8 dark:hidden" />
            <Image src="/brand/naily-wordmark-white.png" alt="" aria-hidden width={232} height={96} preload className="hidden h-7 w-auto lg:h-8 dark:block" />
          </Link>
          <div className="flex items-center lg:gap-2">
            <Link href="/search" aria-label="검색" className={iconButtonClass}>
              <Search size={26} {...ICON} />
            </Link>
            <button type="button" aria-label="전체 메뉴 열기" aria-haspopup="dialog" onClick={() => setMenuOpen(true)} className={iconButtonClass}>
              <Menu size={26} {...ICON} />
            </button>
          </div>
        </div>
      </header>
      {menuOpen && <MenuDrawer onClose={() => setMenuOpen(false)} />}
    </>
  );
}

// 서브 페이지용 헤더 (Figma: 공지사항 화면의 Header (Sub))
// 왼쪽 ← 뒤로가기 + 페이지 제목. 이전 기록이 없으면(링크로 바로 들어온 경우) 홈으로 가요.
// narrow: 본문 폭이 좁은 페이지(공지사항 720px)에서 PC 헤더도 같은 폭으로 맞춰요.
export function SubHeader({ title, narrow = false }: { title: string; narrow?: boolean }) {
  return (
    <header className="sticky top-0 z-40 bg-canvas">
      <div className={`mx-auto flex h-16 w-full items-center gap-1 pr-4 pl-1 lg:h-20 ${narrow ? "max-w-[720px] lg:-translate-x-3" : "max-w-[1200px]"}`}>
        <BackButton />
        <h1 className="text-lg leading-[26px] font-bold tracking-[-0.005em] lg:text-xl lg:leading-7">{title}</h1>
      </div>
    </header>
  );
}

function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="뒤로 가기"
      className={iconButtonClass}
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push("/");
      }}
    >
      <BackArrow />
    </button>
  );
}

function BackArrow() {
  // 아이콘 모듈을 따로 불러오지 않고 같은 모양을 바로 그려요. (Lucide arrow-left와 동일)
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  );
}
