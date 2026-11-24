// 날짜를 한국 시간 기준 "2026-11-19" 형식으로 (서버 · 브라우저 시간대가 달라도 하루 밀리지 않게)
// en-CA 형식이 마침 YYYY-MM-DD 모양이라 그대로 써요.
const YMD = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });

export function formatYmd(iso: string): string {
  return YMD.format(new Date(iso));
}

// 마지막 로그인처럼 "최근인지"가 중요한 시각: 오늘이면 "오늘 18:02", 아니면 "2026-11-23"
const HM = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function formatRecent(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  return YMD.format(date) === YMD.format(now) ? `오늘 ${HM.format(date)}` : YMD.format(date);
}

// "2026-11-24 18:02" (한국 시간)
export function formatYmdHm(iso: string): string {
  const date = new Date(iso);
  return `${YMD.format(date)} ${HM.format(date)}`;
}
