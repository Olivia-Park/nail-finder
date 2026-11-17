"use client";
// 정렬 선택 (Figma SCREEN 03)
// - 모바일: 아래에서 올라오는 바텀시트. 딤을 누르거나 손잡이를 아래로 끌어내리면 닫혀요.
// - PC: 버튼 바로 아래 작은 드롭다운(너비 160)
// - 옵션을 누르면 확인 버튼 없이 바로 적용돼요.
import { useRef } from "react";
import { createPortal } from "react-dom";
import { Check, ICON } from "@/components/icons";
import { useModal } from "@/components/use-modal";
import { SORT_LABELS, type SortKey } from "@/lib/design-filter";

type Props = {
  variant: "sheet" | "dropdown";
  value: SortKey;
  onSelect: (sort: SortKey) => void;
  onClose: () => void;
};

const OPTIONS: SortKey[] = ["latest", "popular"];

export function SortMenu(props: Props) {
  return props.variant === "sheet" ? <SortSheet {...props} /> : <SortDropdown {...props} />;
}

function SortSheet({ value, onSelect, onClose }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef<number | null>(null);
  useModal(sheetRef, onClose);

  // 바텀시트는 <body> 바로 아래에 그려서 헤더보다 위에 보이게 해요. (필터 패널과 같은 이유)
  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="sort-title">
      <button type="button" aria-label="정렬 닫기" tabIndex={-1} onClick={onClose} className="absolute inset-0 animate-fade-in bg-dim" />
      <div
        ref={sheetRef}
        className="absolute inset-x-0 bottom-0 animate-slide-up rounded-t-[20px] bg-elevated pt-2 pb-[calc(16px+env(safe-area-inset-bottom))]"
        // 손잡이 영역을 아래로 끌어내리면(60px 이상) 닫혀요.
        onTouchStart={(e) => (dragStartY.current = e.touches[0].clientY)}
        onTouchEnd={(e) => {
          if (dragStartY.current !== null && e.changedTouches[0].clientY - dragStartY.current > 60) onClose();
          dragStartY.current = null;
        }}
      >
        <div className="mx-auto h-[5px] w-9 rounded-[3px] bg-muted" aria-hidden />
        <h2 id="sort-title" className="px-5 pt-4 pb-2 text-xl leading-7 font-bold tracking-[-0.01em]">
          정렬
        </h2>
        <ul role="radiogroup" aria-labelledby="sort-title">
          {OPTIONS.map((key) => {
            const on = key === value;
            return (
              <li key={key}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => onSelect(key)}
                  className={`flex h-14 w-full items-center justify-between px-5 text-base leading-6 ${on ? "text-fg" : "text-fg-secondary"}`}
                >
                  {SORT_LABELS[key]}
                  {on && <Check size={20} {...ICON} />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

function SortDropdown({ value, onSelect, onClose }: Props) {
  const menuRef = useRef<HTMLDivElement>(null);
  useModal(menuRef, onClose);

  return (
    <>
      {/* 바깥을 누르면 닫히도록 투명한 배경을 깔아요 */}
      <button type="button" aria-label="정렬 닫기" tabIndex={-1} onClick={onClose} className="fixed inset-0 z-40 cursor-default" />
      <div
        ref={menuRef}
        role="listbox"
        aria-label="정렬"
        className="absolute top-full right-0 z-50 mt-1 w-40 animate-fade-in overflow-hidden rounded-xl border border-line bg-elevated py-1 shadow-xl"
      >
        {OPTIONS.map((key) => {
          const on = key === value;
          return (
            <button
              key={key}
              type="button"
              role="option"
              aria-selected={on}
              onClick={() => onSelect(key)}
              className={`flex h-11 w-full items-center justify-between px-4 text-sm hover:bg-white/5 ${on ? "text-fg" : "text-fg-secondary"}`}
            >
              {SORT_LABELS[key]}
              {on && <Check size={18} {...ICON} />}
            </button>
          );
        })}
      </div>
    </>
  );
}
