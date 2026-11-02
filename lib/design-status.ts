// 디자인 상태값과 화면 표시용 이름. 서버·브라우저 어디서나 써요.
export const DESIGN_STATUSES = ["approved", "pending", "hidden", "rejected"] as const;
export type DesignStatus = (typeof DESIGN_STATUSES)[number];

export const STATUS_LABELS: Record<DesignStatus, string> = {
  approved: "공개",
  pending: "검수 대기",
  hidden: "숨김",
  rejected: "반려",
};

export const STATUS_BADGE_CLASS: Record<DesignStatus, string> = {
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  hidden: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  rejected: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
};

export function isDesignStatus(value: unknown): value is DesignStatus {
  return typeof value === "string" && (DESIGN_STATUSES as readonly string[]).includes(value);
}
