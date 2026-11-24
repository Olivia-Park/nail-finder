"use client";
// 통계 기간 선택 (Figma ADMIN 10 ①)
// [1일] [7일] [30일] 빠른 선택 (1일 = 오늘) + 시작일 → 종료일 날짜 칸 + [조회]
// - 빠른 선택을 누르면 바로 조회돼요. (1일 = 오늘 하루, 시간별로 보여줘요)
// - 날짜를 직접 고르면 빠른 선택 표시가 꺼지고, [조회]를 눌러야 바뀌어요.
// - 오늘 이후 날짜는 고를 수 없어요. 최대 366일까지.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Button, inputClass } from "@/components/admin/ui";
import { STAT_PRESETS, addDays, presetRange, statsHref, type StatPreset } from "@/lib/admin-stats-query";

export function PeriodPicker({ from, to, preset, today }: { from: string; to: string; preset: StatPreset | null; today: string }) {
  const router = useRouter();
  const [start, setStart] = useState(from);
  const [end, setEnd] = useState(to);

  const edited = start !== from || end !== to;
  const invalid = !start || !end || start > end;
  const tooLong = !invalid && addDays(start, 365) < end;

  function choose(p: StatPreset) {
    const r = presetRange(p, today);
    setStart(r.from);
    setEnd(r.to);
    router.push(statsHref({ preset: p }));
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    if (invalid || tooLong) return;
    router.push(statsHref({ from: start, to: end }));
  }

  return (
    <form onSubmit={search} className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label="빠른 선택" className="flex rounded-lg border border-a-line bg-a-base p-1">
        {STAT_PRESETS.map((p) => {
          const active = preset === p && !edited;
          return (
            <button
              key={p}
              type="button"
              onClick={() => choose(p)}
              aria-pressed={active}
              className={`flex h-9 items-center rounded-md px-4 text-[15px] leading-[22px] ${
                active ? "bg-a-inverse font-bold text-a-fg-inverse" : "text-a-fg-secondary hover:bg-a-muted hover:text-a-fg"
              }`}
            >
              {p}일
            </button>
          );
        })}
      </div>

      <span className="h-6 w-px bg-a-line" aria-hidden />

      <input
        type="date"
        value={start}
        max={end || today}
        onChange={(e) => setStart(e.target.value)}
        aria-label="시작일"
        aria-invalid={invalid || tooLong || undefined}
        className={`${inputClass} w-44!`}
      />
      <ArrowRight size={18} strokeWidth={1.75} className="text-a-fg-tertiary" aria-hidden />
      <input
        type="date"
        value={end}
        min={start || undefined}
        max={today}
        onChange={(e) => setEnd(e.target.value)}
        aria-label="종료일"
        aria-invalid={invalid || tooLong || undefined}
        className={`${inputClass} w-44!`}
      />
      <Button type="submit" variant="primary" disabled={invalid || tooLong || !edited}>
        <Search size={18} strokeWidth={2} aria-hidden />
        조회
      </Button>
      {invalid && start && end && <span className="text-sm text-a-danger">시작일이 종료일보다 늦어요.</span>}
      {tooLong && <span className="text-sm text-a-danger">최대 366일까지 볼 수 있어요.</span>}
    </form>
  );
}
