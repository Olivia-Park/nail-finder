"use client";
// 관리자 통계 차트 (Figma ADMIN 10) — 라이브러리 없이 SVG로 그려요.
// 규칙 (데이터 시각화 가이드):
// - 선 2px · 막대 최대 24px · 막대 끝 모서리 4px(바닥은 직각) · 눈금선은 옅게 · y축은 하나만
// - 색은 이름표 역할만: 시리즈 1 파랑 #2a78d6 · 시리즈 2 주황 #eb6834 (색약 구분 검증 통과)
// - 가로축 = 날짜(여러 날) 또는 시간(하루), 세로축 = 센 숫자. 두 축 모두 설명 글자를 붙여요.
// - 마우스를 올리거나(선: 세로 안내선) 키보드 ←/→로 칸을 옮기면 그 칸의 값이 말풍선으로 보여요.
// - 모든 값은 [표로 보기]로도 볼 수 있어요. (마우스 없이도 읽을 수 있게)
import { useEffect, useId, useRef, useState } from "react";

export type Series = { key: string; label: string; color: string; values: number[] };

const HEIGHT = 240;
const PAD_BASE = { top: 16, bottom: 52, left: 64 };

// 0부터 시작하는 "보기 좋은" 눈금 (예: 0 · 5 · 10 · 15 · 20)
function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 100) / 100);
}

// x축 이름표: 날짜 "2026-11-24" → "11/24" / 시간 "09" → "9시"
export type XUnit = "day" | "hour";
const shortLabel = (label: string, unit: XUnit) =>
  unit === "hour" ? `${Number(label)}시` : `${Number(label.slice(5, 7))}/${Number(label.slice(8, 10))}`;
// 말풍선 제목: 날짜 "2026-11-24" / 시간 "2026-11-24 9시 ~ 10시"
const longLabel = (label: string, unit: XUnit, date: string) =>
  unit === "hour" ? `${date} ${Number(label)}시 ~ ${Number(label) + 1}시` : label;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

type ChartProps = {
  title: string;
  labels: string[]; // x축 칸: 날짜(YYYY-MM-DD) 또는 시간(00~23)
  xUnit: XUnit;
  date: string; // 시간별일 때 그날 날짜 (말풍선 제목용)
  series: Series[];
  kind: "line" | "bar";
  unit: string; // 값 단위 (명 · 개 · 회)
  yTitle: string; // 세로축 설명 (예: "가입자 수 (명)")
};

export function StatChart({ title, labels: days, xUnit, date, series, kind, unit, yTitle }: ChartProps) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const descId = useId();

  // 선 차트는 오른쪽에 선 이름표 자리를 남겨요.
  const PAD = { ...PAD_BASE, right: kind === "line" ? 64 : 12 };
  const n = days.length;
  const max = Math.max(0, ...series.flatMap((s) => s.values));
  const ticks = niceTicks(max);
  const yMax = ticks[ticks.length - 1];
  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const band = n > 0 ? innerW / n : 0;
  const x = (i: number) => PAD.left + band * i + band / 2;
  const y = (v: number) => PAD.top + innerH - (yMax ? (v / yMax) * innerH : 0);

  // x축 이름표: 최대 8개만 골고루 (시간별이면 3시간마다)
  const labelEvery = xUnit === "hour" ? 3 : Math.max(1, Math.ceil(n / 7));
  const xTitle = xUnit === "hour" ? "시간 (한국 시간)" : "날짜";

  function indexAt(clientX: number, rect: DOMRect) {
    const i = Math.floor((clientX - rect.left - PAD.left) / band);
    return Math.min(n - 1, Math.max(0, i));
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") setActive((i) => Math.min(n - 1, (i ?? -1) + 1));
    else if (e.key === "ArrowLeft") setActive((i) => Math.max(0, (i ?? n) - 1));
    else if (e.key === "Escape") setActive(null);
    else return;
    e.preventDefault();
  }

  const barW = Math.min(24, Math.max(2, band - 2)); // 막대 사이 최소 2px 틈

  return (
    <figure className="rounded-xl border border-a-line bg-a-base p-6">
      <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-lg leading-7 font-bold">{title}</span>
        {/* 시리즈가 2개 이상이면 범례 */}
        {series.length > 1 && (
          <span className="flex gap-4 text-sm leading-5 text-a-fg-secondary">
            {series.map((s) => (
              <span key={s.key} className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} aria-hidden />
                {s.label}
              </span>
            ))}
          </span>
        )}
      </figcaption>

      <div ref={ref} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`${title} 차트. 키보드 ←/→로 날짜별 값을 볼 수 있어요.`}
            aria-describedby={descId}
            tabIndex={0}
            onKeyDown={onKey}
            onBlur={() => setActive(null)}
            onPointerMove={(e) => setActive(indexAt(e.clientX, e.currentTarget.getBoundingClientRect()))}
            onPointerLeave={() => setActive(null)}
            className="block touch-pan-y outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-a-inverse"
          >
            {/* 눈금선 + y축 숫자 (옅게) */}
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-a-line)" strokeWidth={1} />
                <text x={PAD.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="fill-a-fg-tertiary text-xs tabular-nums">
                  {t.toLocaleString("ko-KR")}
                </text>
              </g>
            ))}
            {/* x축 이름표 */}
            {days.map((d, i) =>
              i % labelEvery === 0 || (xUnit === "day" && i === n - 1) ? (
                <text key={d} x={x(i)} y={PAD.top + innerH + 20} textAnchor="middle" className="fill-a-fg-tertiary text-xs tabular-nums">
                  {shortLabel(d, xUnit)}
                </text>
              ) : null,
            )}
            {/* 축 설명: 가로 = 날짜/시간, 세로 = 무엇을 센 숫자인지 */}
            <text x={PAD.left + innerW / 2} y={HEIGHT - 6} textAnchor="middle" className="fill-a-fg-secondary text-xs font-medium">
              {xTitle} →
            </text>
            <text
              transform={`translate(14 ${PAD.top + innerH / 2}) rotate(-90)`}
              textAnchor="middle"
              className="fill-a-fg-secondary text-xs font-medium"
            >
              {yTitle} →
            </text>

            {kind === "bar" &&
              series.slice(0, 1).map((s) =>
                s.values.map((v, i) => {
                  const top = y(v);
                  const h = PAD.top + innerH - top;
                  const left = x(i) - barW / 2;
                  const r = Math.min(4, h, barW / 2);
                  // 위쪽 모서리만 둥글게, 바닥은 직각
                  const d =
                    h <= 0
                      ? ""
                      : `M${left},${top + h} V${top + r} Q${left},${top} ${left + r},${top} H${left + barW - r} Q${left + barW},${top} ${left + barW},${top + r} V${top + h} Z`;
                  return <path key={i} d={d} fill={s.color} opacity={active === null || active === i ? 1 : 0.45} />;
                }),
              )}

            {kind === "line" && (
              <>
                {active !== null && (
                  <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--color-a-line-strong)" strokeWidth={1} />
                )}
                {series.map((s) => (
                  <g key={s.key}>
                    <polyline
                      points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {/* 선 끝 이름표 (시리즈 4개 이하라 직접 붙여요) */}
                    {n > 0 && (
                      <text x={x(n - 1) + 8} y={y(s.values[n - 1])} dy="0.32em" className="fill-a-fg-secondary text-xs font-medium">
                        {s.label}
                      </text>
                    )}
                    {active !== null && (
                      <circle cx={x(active)} cy={y(s.values[active])} r={4.5} fill={s.color} stroke="var(--color-a-base)" strokeWidth={2} />
                    )}
                  </g>
                ))}
              </>
            )}
          </svg>
        )}

        {/* 말풍선: 값이 먼저(굵게), 이름이 뒤에 */}
        {active !== null && width > 0 && (
          <div
            role="status"
            className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-lg border border-a-line bg-a-base px-3 py-2 text-sm leading-5 shadow-[0_4px_16px_rgba(0,0,0,0.08)]"
            style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
          >
            <p className="mb-1 text-[13px] text-a-fg-tertiary tabular-nums">{longLabel(days[active], xUnit, date)}</p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center gap-2">
                <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden />
                <strong className="tabular-nums">
                  {s.values[active].toLocaleString("ko-KR")}
                  {unit}
                </strong>
                <span className="text-a-fg-secondary">{s.label}</span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* 표로 보기: 차트 없이도 모든 값을 읽을 수 있어요 */}
      <details id={descId} className="mt-3 text-sm">
        <summary className="cursor-pointer text-a-fg-secondary hover:text-a-fg">표로 보기</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-a-line">
          <table className="w-full text-left tabular-nums">
            <thead className="sticky top-0 bg-a-subtle text-a-fg-secondary">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  {xUnit === "hour" ? "시간" : "날짜"}
                </th>
                {series.map((s) => (
                  <th key={s.key} scope="col" className="px-3 py-2 text-right font-medium">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d, i) => (
                <tr key={d} className="border-t border-a-line">
                  <td className="px-3 py-1.5">{xUnit === "hour" ? `${Number(d)}시` : d}</td>
                  {series.map((s) => (
                    <td key={s.key} className="px-3 py-1.5 text-right">
                      {s.values[i].toLocaleString("ko-KR")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
