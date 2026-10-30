// 태그 필터 규칙. DB나 서버 기능을 쓰지 않는 "순수 함수"라서 어디서나 쓸 수 있고 테스트하기 쉬워요.
//
// 규칙: 같은 카테고리 안에서는 "또는(OR)", 다른 카테고리끼리는 "그리고(AND)"
//   예) 핑크 + 레드 + 라운드 선택
//       → (핑크 또는 레드) 그리고 (라운드)
//   같은 카테고리를 AND로 하면 "핑크이면서 레드인 디자인"만 남아 결과가 거의 없어지고,
//   전부 OR로 하면 태그를 고를수록 결과가 늘어나서 "좁혀 찾기"가 안 돼요.
import type { Tag, TagCategory } from "@/lib/tag-types";

export function filterByTags<T extends { tagIds: number[] }>(
  designs: T[],
  selectedSlugs: string[],
  tags: Tag[],
): T[] {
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

  return designs.filter((design) =>
    [...groups.values()].every((ids) => design.tagIds.some((id) => ids.has(id))),
  );
}

// 주소의 ?tags=red,round 값을 ['red', 'round']로 바꿔요.
export function parseTagParam(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value.join(",") : (value ?? "");
  return [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))];
}

// 태그 칩을 눌렀을 때 이동할 주소. 선택돼 있으면 빼고, 아니면 더해요.
export function toggleTagHref(selected: string[], slug: string): string {
  const next = selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug];
  return next.length === 0 ? "/" : `/?tags=${next.join(",")}`;
}
