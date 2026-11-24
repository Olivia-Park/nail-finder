// 통계 기간 ↔ 주소(URL) (Figma ADMIN 10)
// 빠른 선택: ?days=1 (오늘) · 7 · 30 / 직접 고르기: ?from=2026-11-01&to=2026-11-24
// 서버 · 브라우저 어디서나 써요.
export const STAT_PRESETS = [1, 7, 30] as const;
export type StatPreset = (typeof STAT_PRESETS)[number];
export const DEFAULT_PRESET: StatPreset = 7;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KST_YMD = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });

// 한국 날짜 기준 오늘 (YYYY-MM-DD)
export function todayKst(now = new Date()): string {
  return KST_YMD.format(now);
}

// "2026-11-24"에서 n일 더하기/빼기 (시간대 영향 없이 날짜만 계산)
export function addDays(ymd: string, n: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// 빠른 선택 n일 = 오늘 포함 최근 n일
export function presetRange(days: StatPreset, today = todayKst()) {
  return { from: addDays(today, -(days - 1)), to: today };
}

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export function parseStatsQuery(params: Params, today = todayKst()): { from: string; to: string; preset: StatPreset | null } {
  const from = one(params.from);
  const to = one(params.to);
  if (from && to && DATE.test(from) && DATE.test(to)) {
    const [a, b] = from <= to ? [from, to] : [to, from];
    const preset = STAT_PRESETS.find((p) => presetRange(p, today).from === a && b === today) ?? null;
    return { from: a, to: b > today ? today : b, preset };
  }
  const days = Number(one(params.days));
  const preset = (STAT_PRESETS as readonly number[]).includes(days) ? (days as StatPreset) : DEFAULT_PRESET;
  return { ...presetRange(preset, today), preset };
}

export function statsHref(range: { preset?: StatPreset | null; from?: string; to?: string }): string {
  if (range.preset) return range.preset === DEFAULT_PRESET ? "/admin/stats" : `/admin/stats?days=${range.preset}`;
  return `/admin/stats?from=${range.from}&to=${range.to}`;
}
