"use client";
// 예약 등록 팝오버 (Figma ADMIN 05-1)
// [예약 등록]을 누르면 버튼 위로 작은 창이 열려 날짜(달력)와 시간(시 · 10분 단위)을 골라요.
// - 오늘은 테두리, 고른 날은 검정 원 · 오늘 이전 날짜는 흐리게 + 선택 불가 · ‹ › 로 달 이동
// - 현재 시각 이전을 고르면 파란 안내 토스트 · [적용] → 닫히고 예약 태그 표시
// - [취소] · 바깥 클릭 · ESC → 바뀐 것 없이 닫힘
// 날짜 계산은 모두 한국 시간 기준이에요. (서버 · 브라우저 시간대가 달라도 같은 날짜)
import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { notify } from "@/components/admin/toast";
import { Button, Select } from "@/components/admin/ui";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = ["00", "10", "20", "30", "40", "50"];

// 한국 시간 기준 "오늘" (YYYY-MM-DD)
function kstToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

// ISO → 한국 시간 { date: "YYYY-MM-DD", hour: "07", minute: "00" }
function splitKst(iso: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, hour: p.hour, minute: MINUTES.includes(p.minute) ? p.minute : "00" };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function SchedulePicker({ value, onApply }: { value: string | null; onApply: (iso: string) => void }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const dialogId = useId();

  // 바깥 클릭 · ESC로 닫기
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      <Button aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? dialogId : undefined} onClick={() => setOpen((v) => !v)}>
        <Clock size={18} strokeWidth={1.75} aria-hidden />
        예약 등록
      </Button>
      {open && (
        <SchedulePanel
          id={dialogId}
          value={value}
          onCancel={() => setOpen(false)}
          onApply={(iso) => {
            onApply(iso);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function SchedulePanel({ id, value, onCancel, onApply }: { id: string; value: string | null; onCancel: () => void; onApply: (iso: string) => void }) {
  const today = kstToday();
  const initial = value ? splitKst(value) : null;
  const [date, setDate] = useState<string | null>(initial?.date ?? null);
  const [hour, setHour] = useState(initial?.hour ?? "09");
  const [minute, setMinute] = useState(initial?.minute ?? "00");
  // 달력에 보이는 달 (고른 날짜가 있으면 그 달, 없으면 이번 달)
  const [view, setView] = useState(() => {
    const [y, m] = (initial?.date ?? today).split("-").map(Number);
    return { year: y, month: m }; // month: 1~12
  });

  const firstWeekday = new Date(Date.UTC(view.year, view.month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.year, view.month, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const thisMonth = today.slice(0, 7);
  const viewMonth = `${view.year}-${pad(view.month)}`;
  const move = (step: number) =>
    setView((v) => {
      const m = v.month + step;
      return m < 1 ? { year: v.year - 1, month: 12 } : m > 12 ? { year: v.year + 1, month: 1 } : { year: v.year, month: m };
    });

  function apply() {
    if (!date) return;
    const iso = `${date}T${hour}:${minute}:00+09:00`; // 한국 시간으로 저장 (서버에서 UTC로 바꿔 저장돼요)
    if (Date.parse(iso) <= Date.now()) {
      notify.info("예약 시간은 현재 이후로만 선택할 수 있어요");
      return;
    }
    onApply(iso);
  }

  return (
    <div
      id={id}
      role="dialog"
      aria-label="예약 등록"
      className="absolute bottom-full left-0 z-30 mb-2 w-[340px] animate-fade-in rounded-xl border border-a-line bg-a-base p-5 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
    >
      <p className="text-base leading-6 font-bold">예약 등록</p>

      {/* 1. 달력 */}
      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          aria-label="이전 달"
          disabled={viewMonth <= thisMonth}
          onClick={() => move(-1)}
          className="flex size-9 items-center justify-center rounded-full text-a-fg-secondary hover:bg-a-muted disabled:text-a-line-strong disabled:hover:bg-transparent"
        >
          <ChevronLeft size={20} strokeWidth={1.75} aria-hidden />
        </button>
        <p className="text-base leading-6 font-bold tabular-nums" aria-live="polite">
          {view.year}년 {view.month}월
        </p>
        <button type="button" aria-label="다음 달" onClick={() => move(1)} className="flex size-9 items-center justify-center rounded-full text-a-fg-secondary hover:bg-a-muted">
          <ChevronRight size={20} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-[13px] leading-8">
        {WEEKDAYS.map((w, i) => (
          <span key={w} className={i === 0 ? "text-a-danger" : "text-a-fg-tertiary"}>
            {w}
          </span>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <span key={`blank-${i}`} />;
          const key = `${viewMonth}-${pad(day)}`;
          const past = key < today;
          const selected = key === date;
          const isToday = key === today;
          return (
            <button
              key={key}
              type="button"
              disabled={past}
              aria-pressed={selected}
              aria-label={`${view.month}월 ${day}일${isToday ? " (오늘)" : ""}`}
              onClick={() => setDate(key)}
              className={`mx-auto my-0.5 flex size-9 items-center justify-center rounded-full text-[15px] tabular-nums transition-colors ${
                selected
                  ? "bg-a-inverse font-bold text-a-fg-inverse"
                  : past
                    ? "cursor-not-allowed text-a-line-strong"
                    : `text-a-fg hover:bg-a-muted ${isToday ? "ring-1 ring-a-line-strong" : ""}`
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* 2. 시간 */}
      <div className="mt-4 flex items-center gap-2">
        <span className="w-9 shrink-0 text-sm text-a-fg-secondary">시간</span>
        <Select value={hour} onChange={(e) => setHour(e.target.value)} aria-label="시" className="flex-1">
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}시
            </option>
          ))}
        </Select>
        <span aria-hidden>:</span>
        <Select value={minute} onChange={(e) => setMinute(e.target.value)} aria-label="분" className="flex-1">
          {MINUTES.map((m) => (
            <option key={m} value={m}>
              {m}분
            </option>
          ))}
        </Select>
      </div>

      {/* 3. 취소 · 적용 */}
      <div className="mt-5 flex justify-end gap-2">
        <Button size="s" onClick={onCancel}>
          취소
        </Button>
        <Button size="s" variant="primary" onClick={apply} disabled={!date}>
          적용
        </Button>
      </div>
    </div>
  );
}
