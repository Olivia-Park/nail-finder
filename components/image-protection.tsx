"use client";
// 디자인 사진 저장 막기 (오른쪽 클릭 메뉴 · 끌어서 저장)
//
// 사진을 감싼 요소에 className="protect-img"를 붙이면 그 안의 사진이 보호돼요.
//   - PC: 사진 위 오른쪽 클릭 메뉴(이미지 저장 · 복사)가 뜨지 않아요. 글자 위 오른쪽 클릭은 그대로예요.
//   - 안드로이드: 사진을 길게 누를 때 뜨는 메뉴도 같은 신호(contextmenu)라 함께 막혀요.
//   - 아이폰: 길게 누르기 메뉴는 CSS(app/globals.css의 .protect-img)로 막아요.
// 화면 캡처까지 막을 수는 없어요. "쉽게 저장되지 않게" 하는 장치예요. (약관 3 · 4항에 저작권 안내)
import { useEffect } from "react";

export function ImageProtection() {
  useEffect(() => {
    const isProtectedImage = (target: EventTarget | null) =>
      target instanceof HTMLImageElement && target.closest(".protect-img") !== null;
    const isInProtected = (target: EventTarget | null) =>
      target instanceof Element && target.closest(".protect-img") !== null;

    const onContextMenu = (e: MouseEvent) => {
      if (isProtectedImage(e.target)) e.preventDefault();
    };
    const onDragStart = (e: DragEvent) => {
      if (isInProtected(e.target)) e.preventDefault();
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
    };
  }, []);

  return null;
}
