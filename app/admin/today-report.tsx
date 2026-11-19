"use client";
// Today Report 카드 (Figma ADMIN 01 ③)
// 방문자 · 찜 · 신규 가입을 세로 구분선으로 나눈 3칸. 숫자 32px Bold + 작은 회색 단위, 1,000 단위 쉼표.
// 오른쪽 위: 마지막 집계 시각 "2026-11-19(목) 16:02" + 새로고침 버튼
// 다른 창을 보다가 이 화면으로 돌아와도 숫자를 새로 불러와요. (너무 자주 부르지 않게 30초 간격 제한)
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { AICON, RotateCw } from "@/components/admin/icons";
import { Card } from "@/components/admin/ui";
import type { TodayStats } from "@/lib/data/admin-stats";

const REFRESH_GAP = 30_000;

// "2026-11-19(목) 16:02" 처럼 한국 시간으로
const FORMAT = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function formatUpdatedAt(iso: string) {
  const p = Object.fromEntries(FORMAT.formatToParts(new Date(iso)).map((part) => [part.type, part.value]));
  return `${p.year}-${p.month}-${p.day}(${p.weekday}) ${p.hour}:${p.minute}`;
}

export function TodayReport({ stats }: { stats: TodayStats }) {
  const router = useRouter();
  const lastRefresh = useRef(0);
  // useTransition: 새로 불러오는 동안 isPending이 true → 아이콘을 돌려서 "불러오는 중"을 보여줘요.
  const [isPending, startTransition] = useTransition();

  function refreshNow() {
    lastRefresh.current = Date.now();
    startTransition(() => router.refresh()); // 서버에서 이 화면을 다시 그려 최신 숫자를 받아와요.
  }

  useEffect(() => {
    lastRefresh.current = Date.now();
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastRefresh.current < REFRESH_GAP) return;
      lastRefresh.current = Date.now();
      startTransition(() => router.refresh());
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return (
    <Card className="max-w-[860px]">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl leading-7 font-bold">Today Report</h2>
        <div className="flex items-center gap-1">
          <time dateTime={stats.updatedAt} className="text-sm leading-5 text-a-fg-tertiary tabular-nums">
            {formatUpdatedAt(stats.updatedAt)}
          </time>
          <button
            type="button"
            onClick={refreshNow}
            disabled={isPending}
            aria-label="Today Report 새로고침"
            title="새로고침"
            className="flex size-9 items-center justify-center rounded-full text-a-fg-secondary transition-colors hover:bg-a-muted hover:text-a-fg focus-visible:outline-2 focus-visible:outline-a-inverse disabled:cursor-wait"
          >
            <RotateCw {...AICON} size={18} className={isPending ? "animate-spin" : ""} />
          </button>
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-3 divide-x divide-a-line">
        <Stat label="방문자" value={stats.visits} unit="명" />
        <Stat label="찜" value={stats.saves} />
        <Stat label="신규 가입" value={stats.signups} unit="명" />
      </dl>
    </Card>
  );
}

function Stat({ label, value, unit }: { label: string; value: number; unit?: string }) {
  return (
    // 첫 칸은 왼쪽 여백 없이, 나머지는 구분선 오른쪽으로 32px
    <div className="flex flex-col gap-2 pl-8 first:pl-0">
      <dt className="text-[15px] leading-[22px] text-a-fg-secondary">{label}</dt>
      <dd className="flex items-baseline gap-1">
        <span className="text-[32px] leading-10 font-bold tabular-nums">{value.toLocaleString("ko-KR")}</span>
        {unit && <span className="text-[15px] leading-[22px] text-a-fg-tertiary">{unit}</span>}
      </dd>
    </div>
  );
}

export function TodayReportSkeleton() {
  return (
    <Card className="max-w-[860px]">
      <div className="h-7 w-36 animate-pulse rounded bg-a-muted" />
      <div className="mt-6 grid grid-cols-3 gap-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="h-5 w-14 animate-pulse rounded bg-a-muted" />
            <div className="h-10 w-24 animate-pulse rounded bg-a-muted" />
          </div>
        ))}
      </div>
    </Card>
  );
}
