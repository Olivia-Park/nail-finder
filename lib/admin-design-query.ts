// 관리자 디자인 목록의 검색 조건 ↔ 주소(URL) 변환. 서버 · 브라우저 어디서나 써요.
// 검색 조건을 주소에 담아 두면 새로고침 · 뒤로가기 · 링크 공유에도 그대로 유지돼요.
// 예) /admin/designs?status=approved&field=title&q=버건디&from=2026-11-01&to=2026-11-19&page=2
import { isDesignStatus, type DesignStatus } from "@/lib/design-status";

export const SEARCH_FIELDS = { title: "제목", tag: "태그", description: "설명" } as const;
export type SearchField = keyof typeof SEARCH_FIELDS;

export const PAGE_SIZE = 20;

export type DesignListQuery = {
  status: DesignStatus | null; // null = 전체
  field: SearchField;
  q: string;
  from: string | null; // YYYY-MM-DD (한국 날짜)
  to: string | null;
  page: number; // 1부터
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export function parseDesignListQuery(params: Params): DesignListQuery {
  const status = one(params.status);
  const field = one(params.field);
  const from = one(params.from);
  const to = one(params.to);
  const page = Number(one(params.page));
  return {
    status: isDesignStatus(status) ? status : null,
    field: field && field in SEARCH_FIELDS ? (field as SearchField) : "title",
    q: (one(params.q) ?? "").trim().slice(0, 100),
    from: from && DATE.test(from) ? from : null,
    to: to && DATE.test(to) ? to : null,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

// 조건 → 주소. 기본값(전체 · 제목 · 1페이지)은 주소에서 빼서 짧게 만들어요.
export function designListHref(query: Partial<DesignListQuery>): string {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.q) {
    if (query.field && query.field !== "title") params.set("field", query.field);
    params.set("q", query.q);
  }
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const qs = params.toString();
  return qs ? `/admin/designs?${qs}` : "/admin/designs";
}
