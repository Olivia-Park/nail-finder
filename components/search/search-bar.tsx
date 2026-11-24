"use client";
// 검색창 (Figma SCREEN 05 ①)
// - 검색어 없이 열리면 바로 입력할 수 있게 자동 포커스
// - 입력하면 오른쪽에 지우기(✕), 키보드의 "검색"으로 실행
// - 맨 오른쪽 ✕: 검색 화면 닫기
// - 글자 크기 16px: 아이폰 사파리는 16px보다 작은 입력창을 누르면 화면을 확대해 버려요.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ICON, Search, X } from "@/components/icons";
import { searchHref } from "@/lib/design-filter";
import { recentSearches } from "@/lib/recent-searches";

export function SearchBar({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = value.trim();
    if (!q) return;
    recentSearches.add(q);
    (document.activeElement as HTMLElement | null)?.blur(); // 결과를 보기 쉽게 키보드 내리기
    router.push(searchHref(q));
  }

  function close() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  return (
    <div className="sticky top-0 z-40 bg-canvas">
      {/* 높이: 사이트 헤더와 같게 모바일 64 · PC 80 */}
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-1 pr-1 pl-4 md:pl-6 lg:h-20 lg:pr-6 lg:pl-8 xl:pr-0 xl:pl-0">
        <form role="search" onSubmit={submit} className="flex h-12 flex-1 items-center gap-2 rounded-xl bg-surface px-3.5">
          <Search size={22} {...ICON} className="shrink-0 text-fg-tertiary" />
          <input
            type="search"
            name="q"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            enterKeyHint="search"
            autoComplete="off"
            autoFocus={!initialQuery}
            placeholder="네일 디자인, 태그를 검색해 보세요"
            aria-label="검색어"
            className="h-full w-full min-w-0 bg-transparent text-base leading-6 text-fg outline-none placeholder:text-fg-tertiary [&::-webkit-search-cancel-button]:hidden"
          />
          {value && (
            <button type="button" aria-label="검색어 지우기" onClick={() => setValue("")} className="shrink-0 rounded-full bg-muted p-0.5 text-fg-secondary">
              <X size={14} {...ICON} />
            </button>
          )}
        </form>
        <button type="button" aria-label="검색 닫기" onClick={close} className="flex size-12 shrink-0 items-center justify-center rounded-full hover:bg-white/10">
          <X size={26} {...ICON} />
        </button>
      </div>
    </div>
  );
}
