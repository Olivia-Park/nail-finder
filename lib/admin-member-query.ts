// 관리자 회원 목록의 검색 조건 ↔ 주소(URL) 변환 (Figma ADMIN 09)
// 예) /admin/members?tab=user&field=email&q=kakao&from=2026-11-01&to=2026-11-24&page=2
export const MEMBER_SEARCH_FIELDS = { nickname: "닉네임", email: "이메일" } as const;
export type MemberSearchField = keyof typeof MEMBER_SEARCH_FIELDS;

export const MEMBER_TABS = { user: "회원", admin: "관리자" } as const;
export type MemberTab = keyof typeof MEMBER_TABS;

export const MEMBER_PAGE_SIZE = 20;

export type MemberListQuery = {
  tab: MemberTab | null; // null = 전체
  field: MemberSearchField;
  q: string;
  from: string | null; // YYYY-MM-DD (한국 날짜, 가입일)
  to: string | null;
  page: number;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export function parseMemberListQuery(params: Params): MemberListQuery {
  const tab = one(params.tab);
  const field = one(params.field);
  const from = one(params.from);
  const to = one(params.to);
  const page = Number(one(params.page));
  return {
    tab: tab && tab in MEMBER_TABS ? (tab as MemberTab) : null,
    field: field && field in MEMBER_SEARCH_FIELDS ? (field as MemberSearchField) : "nickname",
    q: (one(params.q) ?? "").trim().slice(0, 100),
    from: from && DATE.test(from) ? from : null,
    to: to && DATE.test(to) ? to : null,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function memberListHref(query: Partial<MemberListQuery>): string {
  const params = new URLSearchParams();
  if (query.tab) params.set("tab", query.tab);
  if (query.q) {
    if (query.field && query.field !== "nickname") params.set("field", query.field);
    params.set("q", query.q);
  }
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const qs = params.toString();
  return qs ? `/admin/members?${qs}` : "/admin/members";
}
