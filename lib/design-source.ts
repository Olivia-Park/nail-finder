// 디자인 출처(누가 제공한 사진인지) 관련 값과 도우미. 서버 · 브라우저 어디서나 써요.

// 관리자 화면에서 고를 수 있는 출처 (Figma ADMIN 03 ③)
export const SOURCE_CHOICES = ["contributor", "nailist", "ai_generated"] as const;
export type SourceChoice = (typeof SOURCE_CHOICES)[number];

// DB에 있을 수 있는 모든 값 ("admin" = 예전 방식 무료 이미지. 새로 고를 수 없음)
export type SourceType = SourceChoice | "admin";

export const SOURCE_LABELS: Record<SourceType, string> = {
  contributor: "기여자",
  nailist: "네일리스트",
  ai_generated: "AI 생성",
  admin: "무료 이미지(예전 방식)",
};

// 기여자 · 네일리스트 출처 정보 (원본 이름 그대로 저장)
export type PersonCredit = { name: string; shopName: string | null; nailistName: string | null };
// 예전 무료 이미지 출처 정보
export type StockCredit = { site: string; url: string; author: string | null; license: string };
export type DesignCredit = PersonCredit | StockCredit;

export function isPersonCredit(credit: DesignCredit | null | undefined): credit is PersonCredit {
  return Boolean(credit && "name" in credit && typeof credit.name === "string");
}
export function isStockCredit(credit: DesignCredit | null | undefined): credit is StockCredit {
  return Boolean(credit && "site" in credit && typeof credit.site === "string");
}

// 이름 가운데 글자 가리기: 박지원 → 박*원 · 김네일리 → 김**리 · 지원 → 지* · 한 글자는 그대로
// Array.from: 이모지 · 한글 조합 문자도 "글자 하나"로 세려고 써요. (s.length는 일부 문자를 2개로 셈)
export function maskName(name: string): string {
  const chars = Array.from(name.trim());
  if (chars.length <= 1) return chars.join("");
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}
