// 날짜를 한국 시간 기준 "2026-11-19" 형식으로 (서버 · 브라우저 시간대가 달라도 하루 밀리지 않게)
// en-CA 형식이 마침 YYYY-MM-DD 모양이라 그대로 써요.
const YMD = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });

export function formatYmd(iso: string): string {
  return YMD.format(new Date(iso));
}
