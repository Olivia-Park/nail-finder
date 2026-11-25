"use client";
// 조회수(눈) · 찜 수(하트) 표시 (가오픈 피드백 · 2026-11-25)
// - card:   카드 사진 왼쪽 아래, 사진 위에 작게 (흰 글자 + 반투명 검정 바탕 → 라이트/다크 모두 잘 보임)
// - detail: 상세 화면 제목 아래 한 줄
//
// 숫자는 서버에 몇 분 동안 저장(캐시)된 값이라, 내가 방금 찜하거나 해제한 건 화면에서 바로 +1 / -1 해 줘요.
// 큰 숫자는 짧게: 1,234 → 1.2천, 35,000 → 3.5만
import { Eye, Heart } from "lucide-react";
import { useSession } from "@/lib/session-store";

const compact = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });

type Props = { designId: string; viewCount: number; saveCount: number; variant: "card" | "detail" };

export function DesignStats({ designId, viewCount, saveCount, variant }: Props) {
  const savedNow = useSession((s) => s.saved.has(designId));
  const savedAtLoad = useSession((s) => s.savedAtLoad.has(designId));
  const saves = Math.max(0, saveCount + (savedNow ? 1 : 0) - (savedAtLoad ? 1 : 0));

  if (variant === "card") {
    return (
      <span
        className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-2 rounded-full bg-black/45 px-2 py-0.5 text-[11px] leading-4 font-medium text-white tabular-nums backdrop-blur-[2px]"
        aria-label={`조회 ${viewCount.toLocaleString("ko-KR")}회, 찜 ${saves.toLocaleString("ko-KR")}개`}
      >
        <span className="flex items-center gap-0.5" aria-hidden>
          <Eye size={12} strokeWidth={2} />
          {compact.format(viewCount)}
        </span>
        <span className="flex items-center gap-0.5" aria-hidden>
          <Heart size={12} strokeWidth={2} />
          {compact.format(saves)}
        </span>
      </span>
    );
  }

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
