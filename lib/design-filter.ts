// 태그 필터 · 검색 · 정렬 규칙과 주소(URL) 만들기.
// DB나 서버 기능을 쓰지 않는 "순수 함수"라서 서버·브라우저 어디서나 쓸 수 있고 테스트하기 쉬워요.
import type { Tag, TagCategory } from "@/lib/tag-types";

type Filterable = { title: string; description: string | null; tagIds: number[] };

// ---------------------------------------------------------------------
// 태그 필터
// 규칙: 같은 카테고리 안에서는 "또는(OR)", 다른 카테고리끼리는 "그리고(AND)"
//   예) 핑크 + 레드 + 라운드 선택 → (핑크 또는 레드) 그리고 (라운드)
//   같은 카테고리를 AND로 하면 "핑크이면서 레드인 디자인"만 남아 결과가 거의 없어지고,
//   전부 OR로 하면 태그를 고를수록 결과가 늘어나서 "좁혀 찾기"가 안 돼요.
// ---------------------------------------------------------------------
export function filterByTags<T extends { tagIds: number[] }>(designs: T[], selectedSlugs: string[], tags: Tag[]): T[] {
  if (selectedSlugs.length === 0) return designs;

  // 선택된 slug를 카테고리별 tag id 묶음으로 바꿔요. { color: Set(1,3), shape: Set(10) }
  const groups = new Map<TagCategory, Set<number>>();
  for (const tag of tags) {
    if (!selectedSlugs.includes(tag.slug)) continue;
    if (!groups.has(tag.category)) groups.set(tag.category, new Set());
    groups.get(tag.category)!.add(tag.id);
  }
  // 존재하지 않는 slug만 들어온 경우(주소를 손으로 고친 경우 등)는 필터를 적용하지 않아요.
  if (groups.size === 0) return designs;

  return designs.filter((design) => [...groups.values()].every((ids) => design.tagIds.some((id) => ids.has(id))));
}

// ---------------------------------------------------------------------
// 검색
// 제목, 설명, 붙어 있는 태그 이름에서 찾아요.
// 띄어쓰기로 나눈 단어가 "모두" 들어 있어야 해요. 예) "핑크 아몬드" → 핑크도 있고 아몬드도 있는 디자인
// "웨딩네일" / "웨딩 네일"처럼 띄어쓰기가 달라도 찾을 수 있게 공백을 뺀 글자로도 비교해요.
// ---------------------------------------------------------------------

// 사람들이 실제로 쓰는 말과 우리 태그 이름이 다를 때를 위한 간단한 동의어 사전
const SYNONYMS: Record<string, string[]> = {
  빨강: ["레드"],
  빨간: ["레드"],
  분홍: ["핑크"],
  검정: ["블랙"],
  검은: ["블랙"],
  하양: ["화이트"],
  흰색: ["화이트"],
  파랑: ["블루"],
  파란: ["블루"],
  초록: ["그린"],
  보라: ["퍼플"],
  금색: ["골드"],
  은색: ["실버"],
  결혼: ["웨딩"],
  하객: ["웨딩"],
  펄: ["글리터"],
  반짝: ["글리터"],
  자석: ["자석젤"],
  짧은: ["숏"],
  긴: ["롱"],
};

// "네일"은 모든 디자인에 해당하는 말이라 검색어에서 빼요. ("프렌치 네일" → "프렌치")
const STOP_WORDS = new Set(["네일", "nail"]);

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, "");

export function filterByQuery<T extends Filterable>(designs: T[], query: string, tags: Tag[]): T[] {
  const words = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/^#/, "").replace(/네일$/, "") || w) // "#웨딩네일" → "웨딩"
    .filter((w) => w && !STOP_WORDS.has(w));
  if (words.length === 0) return designs;

  const tagName = new Map(tags.map((t) => [t.id, t.name]));

  return designs.filter((design) => {
    const text = normalize([design.title, design.description ?? "", ...design.tagIds.map((id) => tagName.get(id) ?? "")].join(" "));
    return words.every((word) => {
      const candidates = [word, ...(SYNONYMS[word] ?? [])];
      return candidates.some((c) => text.includes(normalize(c)));
    });
  });
}

// ---------------------------------------------------------------------
// 정렬
// latest: 최신순(기본) / popular: 인기순 = 찜 수가 많은 순 (같으면 조회수 → 최신순) · 2026-11-25 조회수에서 변경
// ---------------------------------------------------------------------
export type SortKey = "latest" | "popular";

export const SORT_LABELS: Record<SortKey, string> = { latest: "최신순", popular: "인기순" };

export function sortDesigns<T extends { createdAt: string; viewCount: number; saveCount: number }>(designs: T[], sort: SortKey): T[] {
  const byLatest = (a: T, b: T) => b.createdAt.localeCompare(a.createdAt);
  if (sort === "popular") return [...designs].sort((a, b) => b.saveCount - a.saveCount || b.viewCount - a.viewCount || byLatest(a, b));
  return [...designs].sort(byLatest);
}

// ---------------------------------------------------------------------
// 인기 태그: 공개된 디자인에 가장 많이 붙어 있는 태그 (검색 화면)
// ---------------------------------------------------------------------
export function popularTags(designs: { tagIds: number[] }[], tags: Tag[], limit = 10): Tag[] {
  const count = new Map<number, number>();
  for (const d of designs) for (const id of d.tagIds) count.set(id, (count.get(id) ?? 0) + 1);
  return tags
    .filter((t) => count.has(t.id))
    .sort((a, b) => count.get(b.id)! - count.get(a.id)! || a.sort_order - b.sort_order)
    .slice(0, limit);
}

// ---------------------------------------------------------------------
// 주소(URL) 만들기·읽기
// 홈 주소 예) /?tags=french,nude&sort=popular   (기본값인 최신순은 주소에서 생략)
// ---------------------------------------------------------------------

// 주소의 ?tags=red,round 값을 ['red', 'round']로 바꿔요.
export function parseTagParam(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value.join(",") : (value ?? "");
  return [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))];
}

export function parseQueryParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : (value ?? "")).trim().slice(0, 50);
}

export function parseSortParam(value: string | string[] | undefined): SortKey {
  return value === "popular" ? "popular" : "latest";
}

export function homeHref({ tags = [], sort = "latest" }: { tags?: string[]; sort?: SortKey }): string {
  const params = new URLSearchParams();
  if (tags.length > 0) params.set("tags", tags.join(","));
  if (sort !== "latest") params.set("sort", sort);
  // URLSearchParams는 쉼표를 %2C로 바꾸는데, 주소를 읽기 좋게 쉼표로 되돌려요.
  const query = params.toString().replace(/%2C/g, ",");
  return query ? `/?${query}` : "/";
}

export function searchHref(q: string): string {
  return q ? `/search?q=${encodeURIComponent(q)}` : "/search";
}
