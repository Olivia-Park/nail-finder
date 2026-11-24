// 공지 관련 공통 도우미 (서버 · 브라우저 어디서나)

export const NOTICE_TEXT_MAX = 20000; // 본문 최대 글자 수
export const NOTICE_IMAGE_MAX = 3; // 첨부 이미지 최대 장수
export const NOTICE_IMAGE_MAX_MB = 2; // 장당 최대 용량
export const NOTICE_IMAGE_PATH = /^notices\/\d{4}\/\d{2}\/[\w-]+\.(webp|jpg)$/;

export type NoticeImageRef = { path: string; width: number; height: number }; // DB에 저장하는 모양
export type NoticeImage = { url: string; width: number; height: number }; // 화면에 보여줄 때

// 날짜를 한국 시간 기준 YYYY-MM-DD로 (서버 · 브라우저 시간대가 달라도 하루 밀리지 않게)
// en-CA 형식이 마침 2026-11-17 모양이라 그대로 써요.
const DATE_FORMAT = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });

export function formatNoticeDate(iso: string): string {
  return DATE_FORMAT.format(new Date(iso));
}

// "2026-11-20 07:00" (관리자 목록의 예약 시각)
const DATE_TIME = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatNoticeDateTime(iso: string): string {
  const p = Object.fromEntries(DATE_TIME.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

// "2026.11.20(금) 오전 07:00" (예약 태그 · 등록 확인 문구)
const SCHEDULE = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

export function formatScheduleLabel(iso: string): string {
  const p = Object.fromEntries(SCHEDULE.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}.${p.month}.${p.day}(${p.weekday}) ${p.dayPeriod} ${p.hour}:${p.minute}`;
}
