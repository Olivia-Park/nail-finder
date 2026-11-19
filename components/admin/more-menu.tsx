"use client";
// "⋯ 더보기" 메뉴 (관리 열 공통)
// 동그란 ⋯ 버튼을 누르면 바로 아래 · 오른쪽 끝에 맞춰 메뉴가 열려요. (화면 아래쪽이 모자라면 위로 열림)
// - 메뉴 바깥 클릭 · ESC · 스크롤 → 닫힘
// - 키보드: ↑↓로 이동, Enter로 선택, Tab으로 닫기
// - 표 안에 넣어도 잘리지 않도록 <body> 바로 아래에 그려요(createPortal).
//
// 사용법:
//   <MoreMenu label="공지 관리" items={[
//     { label: "고정하기", onSelect: () => ... },
//     { label: "삭제하기", danger: true, onSelect: () => ... },
//   ]} />
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AICON, Ellipsis } from "./icons";

export type MoreMenuItem = {
  label: string;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
};

type Position = { right: number; top?: number; bottom?: number };

export function MoreMenu({ items, label = "더보기" }: { items: MoreMenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const focusFirstRef = useRef(false); // 키보드로 열었을 때만 첫 항목에 포커스
  const menuId = useId();

  // 메뉴 위치 계산: 버튼 바로 아래(4px), 오른쪽 끝을 버튼에 맞춰요.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = menuRef.current?.offsetHeight ?? 200;
    const right = window.innerWidth - rect.right;
    const fitsBelow = rect.bottom + 4 + menuHeight <= window.innerHeight - 8;
    setPosition(fitsBelow ? { right, top: rect.bottom + 4 } : { right, bottom: window.innerHeight - rect.top + 4 });
  }, [open]);

  // 열려 있는 동안: 바깥 클릭 · 스크롤 · 창 크기 변경 → 닫기
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", close, true); // true: 표 안쪽 스크롤도 감지
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  // 위치가 정해진 뒤 (키보드로 열었다면) 첫 항목에 포커스
  useEffect(() => {
    if (open && position && focusFirstRef.current) {
      menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
      focusFirstRef.current = false;
    }
  }, [open, position]);

  function toggle(byKeyboard: boolean) {
    focusFirstRef.current = byKeyboard;
    setPosition(null);
    setOpen((v) => !v);
  }

  function closeAndFocusButton() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onMenuKeyDown(e: React.KeyboardEvent) {
    const list = [...(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [])];
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = e.key === "ArrowDown" ? (index + 1) % list.length : (index - 1 + list.length) % list.length;
      list[next]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      list[e.key === "Home" ? 0 : list.length - 1]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeAndFocusButton();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(e) => {
          e.stopPropagation(); // 표의 줄 클릭과 겹치지 않게
          toggle(e.detail === 0); // detail 0 = 마우스가 아니라 키보드(Enter/Space)로 누름
        }}
        className={`flex size-9 items-center justify-center rounded-full border border-a-line-strong bg-a-base text-a-fg transition-colors hover:bg-a-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-a-inverse ${
          open ? "bg-a-muted" : ""
        }`}
      >
        <Ellipsis {...AICON} />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={onMenuKeyDown}
            onClick={(e) => e.stopPropagation()}
            style={position ? { right: position.right, top: position.top, bottom: position.bottom } : { visibility: "hidden", top: 0, right: 0 }}
            className="admin-light fixed z-[55] min-w-[148px] animate-fade-in rounded-lg border border-a-line bg-a-base py-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.10)]"
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className={`flex h-11 w-full items-center px-4 text-left text-[15px] leading-[22px] whitespace-nowrap outline-none hover:bg-a-subtle focus-visible:bg-a-muted disabled:cursor-not-allowed disabled:text-a-fg-tertiary disabled:hover:bg-transparent ${
                  item.danger ? "text-a-danger" : "text-a-fg"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
