"use client";
// 스위치 (Figma Admin/Switch · 44×26으로 조금 키움) — 공개/노출 on·off 공통
// 켜짐: 초록 · 꺼짐: 회색 · 비활성(예: 예약 공지): 연한 회색
// <button role="switch" aria-checked>: 화면 낭독기가 "스위치, 켜짐"처럼 읽어 줘요.
export function Switch({
  checked,
  onChange,
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string; // 화면에는 안 보이지만 낭독기에 읽어 줄 이름 (예: "공개")
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation(); // 표의 줄 클릭(수정 화면 이동)과 겹치지 않게
        onChange(!checked);
      }}
      className={`relative inline-flex h-[26px] w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-a-inverse disabled:cursor-not-allowed ${
        disabled ? "bg-a-line" : checked ? "bg-a-success" : "bg-a-line-strong"
      }`}
    >
      <span
        aria-hidden
        className={`absolute top-0.5 left-0.5 size-[22px] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform ${checked ? "translate-x-[18px]" : ""} ${
          disabled ? "bg-a-subtle" : "bg-a-base"
        }`}
      />
    </button>
  );
}
