"use client";
// 필터 패널 (Figma SCREEN 04)
// - 모바일: 왼쪽에서 오른쪽으로 슬라이드되는 전체 화면
// - PC(1024px~): 왼쪽 사이드 패널(너비 400) + 오른쪽 딤
// - 패널 안의 선택은 "임시 상태(draft)"예요. [디자인 보기]를 눌러야 홈에 적용되고,
//   ✕나 뒤로가기로 닫으면 이번에 바꾼 선택은 버려요.
// - 휴대폰의 뒤로가기 버튼을 누르면 페이지를 떠나지 않고 패널만 닫혀요.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ICON, RotateCcw, X } from "@/components/icons";
import { useModal } from "@/components/use-modal";
import { filterByTags } from "@/lib/design-filter";
import { FILTER_GROUPS, type Tag } from "@/lib/tag-types";

type Props = {
  tags: Tag[];
  initialSelected: string[];
  designTagIds: number[][];
  onClose: () => void;
  onApply: (tags: string[]) => void;
};

export function FilterPanel({ tags, initialSelected, designTagIds, onClose, onApply }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<string[]>(initialSelected);

  // 뒤로가기 처리: 열 때 기록을 하나 추가해 두고, 뒤로가기가 눌리면(popstate) 패널만 닫아요.
  // (열릴 때 한 번만 실행되도록 onClose는 ref로 최신 값만 참조해요)
  const closingByHistory = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    // 개발 모드에서는 React가 이 코드를 두 번 실행해서 기록이 두 번 쌓이지 않게 확인해요.
    if (window.history.state?.nailyPanel !== "filter") {
      window.history.pushState({ ...window.history.state, nailyPanel: "filter" }, "");
    }
    const onPopState = () => {
      closingByHistory.current = true;
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // ✕ · 딤 · ESC로 닫을 때는 추가해 둔 기록을 되돌려요. (popstate가 와서 onClose가 불려요)
  const close = () => {
    if (!closingByHistory.current) window.history.back();
  };
  useModal(panelRef, close);

  // 고른 조건으로 몇 개가 나오는지 바로 계산해요. (서버에 다시 묻지 않아도 돼요)
  const resultCount = useMemo(
    () => filterByTags(designTagIds.map((tagIds) => ({ tagIds })), draft, tags).length,
    [designTagIds, draft, tags],
  );

  function toggle(slug: string) {
    setDraft((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  }

  function apply() {
    // 추가해 둔 기록 자리에 새 주소를 넣어요. (replace) → 뒤로가기를 누르면 필터 적용 전 화면으로 가요.
    onApply(draft);
  }

  // createPortal: 패널을 툴바 안이 아니라 <body> 바로 아래에 그려요.
  // 툴바는 sticky라서 자기만의 "층(z-index)"을 갖는데, 그 안에 그리면 사이트 헤더 아래에 깔려 버려요.
  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="filter-title">
      {/* PC에서만 보이는 오른쪽 딤 */}
      <button type="button" aria-label="필터 닫기" tabIndex={-1} onClick={close} className="absolute inset-0 hidden animate-fade-in bg-dim lg:block" />
      <div ref={panelRef} className="absolute inset-y-0 left-0 flex h-dvh w-full animate-slide-in-left flex-col bg-canvas lg:w-[400px] lg:border-r lg:border-line">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line pr-1 pl-5">
          <h2 id="filter-title" className="text-xl leading-7 font-bold tracking-[-0.01em]">
            필터
          </h2>
          <button type="button" aria-label="필터 닫기" onClick={close} className="flex size-11 items-center justify-center rounded-full hover:bg-white/10">
            <X size={24} {...ICON} />
          </button>
        </div>

        {/* 이 영역만 스크롤돼요 */}
        <div className="flex flex-1 flex-col gap-8 overflow-y-auto px-5 py-6">
          {FILTER_GROUPS.map((group) => {
            const groupTags = tags.filter((t) => group.categories.includes(t.category));
            if (groupTags.length === 0) return null;
            return (
              <section key={group.label} className="flex flex-col gap-3">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-[17px] leading-6 font-bold tracking-[-0.005em]">{group.label}</h3>
                  <span className="text-xs leading-4 text-fg-tertiary">중복 선택 가능</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {groupTags.map((tag) => {
                    const on = draft.includes(tag.slug);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(tag.slug)}
                        className={`flex h-9 items-center gap-1 rounded-full text-sm leading-5 font-medium transition-colors ${
                          on ? "bg-inverse pr-4 pl-3 text-fg-inverse" : "bg-muted px-4 text-fg hover:bg-[#3a3a3c]"
                        }`}
                      >
                        {on && <Check size={16} {...ICON} />}
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* 하단 고정 버튼 */}
        <div className="flex shrink-0 gap-2 border-t border-line bg-canvas px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:pb-6">
          <button
            type="button"
            onClick={() => setDraft([])}
            className="flex h-[52px] w-28 shrink-0 items-center justify-center gap-2 rounded-xl bg-muted text-base leading-6 font-bold text-fg"
          >
            <RotateCcw size={20} {...ICON} />
            초기화
          </button>
          <button
            type="button"
            onClick={apply}
            disabled={resultCount === 0}
            className="flex h-[52px] flex-1 items-center justify-center rounded-xl bg-inverse text-base leading-6 font-bold text-fg-inverse disabled:bg-muted disabled:text-fg-tertiary"
          >
            {resultCount}개 디자인 보기
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
