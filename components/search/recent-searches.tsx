"use client";
// 최근 검색어 (Figma SCREEN 05 ②)
// 행을 누르면 바로 검색, ✕로 하나씩 삭제, [전체 삭제]. 기록이 없으면 이 영역은 숨겨요.
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Clock, ICON, X } from "@/components/icons";
import { searchHref } from "@/lib/design-filter";
import { recentSearches } from "@/lib/recent-searches";

export function RecentSearches() {
  const list = useSyncExternalStore(recentSearches.subscribe, recentSearches.getSnapshot, recentSearches.getServerSnapshot);
  if (list.length === 0) return null;

  return (
    <section className="flex flex-col gap-1 pt-6 pb-2">
      <div className="flex items-center justify-between pb-2">
        <h2 className="text-[17px] leading-6 font-bold tracking-[-0.005em]">최근 검색어</h2>
        <button type="button" onClick={() => recentSearches.clear()} className="text-[13px] leading-[18px] font-medium text-fg-tertiary hover:text-fg-secondary">
          전체 삭제
        </button>
      </div>
      <ul>
        {list.map((q) => (
          <li key={q} className="flex h-12 items-center gap-3">
            <Clock size={18} {...ICON} className="shrink-0 text-fg-tertiary" />
            <Link href={searchHref(q)} onClick={() => recentSearches.add(q)} className="min-w-0 flex-1 truncate text-base leading-6 text-fg">
              {q}
            </Link>
            <button type="button" aria-label={`${q} 삭제`} onClick={() => recentSearches.remove(q)} className="-mr-2 flex size-8 shrink-0 items-center justify-center text-fg-tertiary hover:text-fg-secondary">
              <X size={16} {...ICON} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
