"use client";
// 조회수(눈) · 찜 수(하트) 표시 (가오픈 피드백 · 2026-11-25)
// 디자인 상세 화면 제목 아래 한 줄에만 보여요.
// (2026-11-25 저녁 결정: 목록 카드 — 홈 · 검색 · 찜한 디자인 — 에서는 빼고 상세에서만)
//
// 숫자는 서버에 몇 분 동안 저장(캐시)된 값이라, 내가 방금 찜하거나 해제한 건 화면에서 바로 +1 / -1 해 줘요.
import { Eye, Heart } from "lucide-react";
import { useSession } from "@/lib/session-store";

type Props = { designId: string; viewCount: number; saveCount: number; variant: "detail" };

export function DesignStats({ designId, viewCount, saveCount }: Props) {
  const savedNow = useSession((s) => s.saved.has(designId));
  const savedAtLoad = useSession((s) => s.savedAtLoad.has(designId));
  const saves = Math.max(0, saveCount + (savedNow ? 1 : 0) - (savedAtLoad ? 1 : 0));

  return (
    <p className="flex items-center gap-3 text-sm leading-5 text-fg-secondary tabular-nums">
      <span className="flex items-center gap-1">
        <Eye size={16} strokeWidth={1.75} aria-hidden />
        <span className="sr-only">조회</span>
        {viewCount.toLocaleString("ko-KR")}
      </span>
      <span className="flex items-center gap-1">
        <Heart size={16} strokeWidth={1.75} aria-hidden className={savedNow ? "fill-point text-point" : ""} />
        <span className="sr-only">찜</span>
        {saves.toLocaleString("ko-KR")}
      </span>
    </p>
  );
}
