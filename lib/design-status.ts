// 디자인 상태값과 화면 표시용 이름. 서버·브라우저 어디서나 써요.
export const DESIGN_STATUSES = ["approved", "pending", "hidden", "rejected"] as const;
export type DesignStatus = (typeof DESIGN_STATUSES)[number];

export const STATUS_LABELS: Record<DesignStatus, string> = {
  approved: "공개",
  pending: "검수 대기",
  hidden: "숨김",
  rejected: "반려",
};

// 관리자 상태 배지 색 (Figma: 공개=초록 · 검수 대기=노랑 · 숨김=회색 · 반려=빨강)
export const STATUS_TONE = {
  approved: "success",
  pending: "warning",
  hidden: "neutral",
  rejected: "danger",
} as const satisfies Record<DesignStatus, string>;

export function isDesignStatus(value: unknown): value is DesignStatus {
  return typeof value === "string" && (DESIGN_STATUSES as readonly string[]).includes(value);
}
