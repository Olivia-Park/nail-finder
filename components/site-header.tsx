"use client";
// 사용자 화면 상단 헤더: 왼쪽 로고, 오른쪽 검색·메뉴 아이콘
// - 검색 아이콘: 헤더 아래에 검색창이 펼쳐져요.
// - 메뉴 아이콘: 오른쪽에서 서랍(드로어)이 열려요.
// 열고 닫는 상태를 다뤄야 해서 클라이언트 컴포넌트예요.
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SITE } from "@/lib/site";

export function SiteHeader() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-zinc-100 bg-white/90 backdrop-blur dark:border-zinc-900 dark:bg-black/80">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4">
          <Link href="/" aria-label={`${SITE.name} 홈`} className="flex items-center">
            {/* 로고 이미지: 밝은 화면엔 검정, 어두운 화면(다크 모드)엔 흰색 버전을 보여줘요. */}
            <Image src="/brand/naily-wordmark-black.png" alt={SITE.name} width={217} height={96} preload className="h-6 w-auto dark:hidden" />
            <Image src="/brand/naily-wordmark-white.png" alt={SITE.name} width={217} height={96} className="hidden h-6 w-auto dark:block" />
          </Link>
          <div className="flex items-center gap-1">
            <IconButton label="검색" onClick={() => setSearchOpen((v) => !v)}>
              <SearchIcon />
            </IconButton>
            <IconButton label="메뉴 열기" onClick={() => setMenuOpen(true)}>
              <MenuIcon />
            </IconButton>
          </div>
        </div>
        {searchOpen && <SearchBar onClose={() => setSearchOpen(false)} />}
      </header>
      {menuOpen && <MenuDrawer onClose={() => setMenuOpen(false)} />}
    </>
  );
}

function SearchBar({ onClose }: { onClose: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  // next/form의 Form: 제출하면 홈으로 이동하면서 주소가 /?q=검색어 로 바뀌어요.
  // 일반 <form>과 달리 페이지 전체를 새로고침하지 않고 부드럽게 이동해요.
  return (
    <Form action="/" onSubmit={onClose} className="mx-auto flex w-full max-w-3xl gap-2 px-4 pb-3">
      <input
        ref={inputRef}
        name="q"
        type="search"
        enterKeyHint="search"
        placeholder="예: 웨딩, 하트, 자석젤"
        className="w-full rounded-full border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />
      <button type="submit" className="shrink-0 rounded-full bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">
        검색
      </button>
    </Form>
  );
}

function MenuDrawer({ onClose }: { onClose: () => void }) {
  // 서랍이 열려 있는 동안: ESC 키로 닫기 + 뒤 화면 스크롤 막기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const item = "block w-full py-4 text-left text-lg";
  const soon = <span className="ml-2 align-middle text-xs text-zinc-500">준비 중</span>;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="메뉴">
      {/* 어두운 배경: 누르면 닫혀요 */}
      <button type="button" aria-label="메뉴 닫기" onClick={onClose} className="absolute inset-0 bg-black/50" />
      <nav className="absolute inset-y-0 right-0 flex w-[80%] max-w-xs flex-col bg-zinc-900 px-7 pt-4 pb-8 text-white">
        <div className="flex justify-end">
          <IconButton label="메뉴 닫기" onClick={onClose} className="text-white hover:bg-white/10">
            <CloseIcon />
          </IconButton>
        </div>
        <ul className="mt-4">
          <li>
            <span className={`${item} cursor-not-allowed text-zinc-500`}>공지사항{soon}</span>
          </li>
          <li>
            <a href={SITE.kakaoChatUrl} target="_blank" rel="noopener noreferrer" className={item} onClick={onClose}>
              문의하기
              <span className="ml-2 align-middle text-xs text-zinc-400">카카오톡</span>
            </a>
          </li>
        </ul>
        <div className="mt-8">
          <span className="inline-block cursor-not-allowed rounded-full bg-zinc-700 px-7 py-3 font-semibold text-zinc-400">
            로그인 · 준비 중
          </span>
        </div>
        <p className="mt-auto text-xs text-zinc-500">
          {SITE.name} · {SITE.nameKo}
        </p>
      </nav>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
  className = "",
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900 ${className}`}
    >
      {children}
    </button>
  );
}

// 아이콘은 간단한 SVG로 직접 그려요. (아이콘 라이브러리를 설치하지 않아도 돼요)
function SearchIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
