"use client";
// 드로어, 바텀시트, 필터 패널, 팝업이 공통으로 쓰는 동작을 모은 훅(hook)이에요.
// - 열려 있는 동안 뒤 화면 스크롤 막기
// - ESC 키로 닫기
// - 열리면 안쪽으로 포커스 이동, Tab 키가 안쪽에서만 돌게 하기 (키보드·스크린리더 사용자 배려)
// - 닫히면 원래 누르던 버튼으로 포커스 돌려주기
import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])';

export function useModal(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  // onClose는 화면이 다시 그려질 때마다 새로 만들어질 수 있어요.
  // 그때마다 아래 설정(포커스 이동 등)을 다시 하면 칩을 누를 때마다 포커스가 튀니까,
  // 최신 onClose만 ref에 담아 두고 설정은 "열릴 때 한 번"만 해요.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // 처음 포커스: 안쪽의 첫 번째 누를 수 있는 요소
    const first = ref.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus({ preventScroll: true });

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !ref.current) return;
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [ref]);
}
