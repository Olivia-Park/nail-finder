"use client";
// 홈 필터·정렬 툴바 (Figma SCREEN 01~04)
// - [필터] 버튼: 필터 패널 열기. 적용된 태그가 있으면 개수를 포인트 컬러 배지로 표시
// - [최신순 ▾]: 정렬 선택. 모바일은 바텀시트, PC(1024px~)는 버튼 아래 드롭다운
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ICON, ListFilter } from "@/components/icons";
import { homeHref, SORT_LABELS, type SortKey } from "@/lib/design-filter";
import type { Tag } from "@/lib/tag-types";
import { FilterPanel } from "./filter-panel";
import { SortMenu } from "./sort-menu";

type Props = {
  tags: Tag[];
  selected: string[];
  sort: SortKey;
  // 필터 패널에서 "N개 디자인 보기"를 바로 계산하려고 각 디자인의 태그 목록만 받아요.
  designTagIds: number[][];
};

export function HomeToolbar({ tags, selected, sort, designTagIds }: Props) {
  const router = useRouter();
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const count = selected.length;

  return (
    <div className="relative flex items-center justify-between">
      <button
        type="button"
        onClick={() => setFilterOpen(true)}
        aria-haspopup="dialog"
        className={`flex h-9 items-center gap-1 rounded-full bg-muted pl-3 text-sm leading-5 font-medium text-fg hover:bg-[#3a3a3c] ${count > 0 ? "pr-2" : "pr-4"}`}
      >
        <ListFilter size={18} {...ICON} />
        필터
        {count > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-point text-xs leading-4 font-bold text-fg-inverse">
            {count}
          </span>
        )}
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setSortOpen((v) => !v)}
          aria-haspopup={isDesktop ? "listbox" : "dialog"}
          aria-expanded={sortOpen}
          className="flex h-9 items-center gap-1 pr-1 pl-2 text-sm leading-5 font-medium text-fg-secondary hover:text-fg"
        >
          {SORT_LABELS[sort]}
          <ChevronDown size={16} {...ICON} />
        </button>
        {sortOpen && (
          <SortMenu
            variant={isDesktop ? "dropdown" : "sheet"}
            value={sort}
            onClose={() => setSortOpen(false)}
            onSelect={(next) => {
              setSortOpen(false);
              // replace: 정렬을 바꿀 때마다 뒤로가기 기록이 쌓이지 않게
              router.replace(homeHref({ tags: selected, sort: next }), { scroll: false });
            }}
          />
        )}
      </div>

      {filterOpen && (
        <FilterPanel
          tags={tags}
          initialSelected={selected}
          designTagIds={designTagIds}
          onClose={() => setFilterOpen(false)}
          onApply={(nextTags) => {
            setFilterOpen(false);
            router.replace(homeHref({ tags: nextTags, sort }), { scroll: false });
          }}
        />
      )}
    </div>
  );
}

// 화면 폭 조건이 맞는지 알려주는 작은 훅. 처음 그릴 때는 모바일로 가정해요.
function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}
