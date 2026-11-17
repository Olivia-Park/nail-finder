// 태그 타입과 라벨처럼 "서버·브라우저 어디서나 쓰는" 값만 모아둔 파일이에요.
// lib/data/tags.ts는 DB 조회와 서버 캐시를 쓰기 때문에 브라우저 코드에서 불러오면 안 돼요.
// 그래서 브라우저(Client Component)에서는 이 파일만 불러와요.

export type TagCategory =
  | "color"
  | "shape"
  | "length"
  | "technique"
  | "mood"
  | "season";

export type Tag = {
  id: number;
  category: TagCategory;
  name: string;
  slug: string;
  sort_order: number;
};

// DB의 카테고리 이름 (관리자 화면에서 사용)
export const TAG_CATEGORY_LABELS: Record<TagCategory, string> = {
  color: "색상",
  shape: "모양",
  length: "길이",
  technique: "기법",
  mood: "분위기",
  season: "계절",
};

// 사용자 필터 화면의 그룹 (Figma SCREEN 04)
// DB 카테고리 6개를 화면에서는 4개 그룹으로 묶어서 보여줘요.
// 필터 규칙(같은 카테고리는 OR, 다른 카테고리는 AND)은 DB 카테고리 기준으로 동작해요.
export const FILTER_GROUPS: { label: string; categories: TagCategory[] }[] = [
  { label: "컬러", categories: ["color"] },
  { label: "스타일", categories: ["technique"] },
  { label: "쉐입 · 길이", categories: ["shape", "length"] },
  { label: "무드 · 시즌", categories: ["mood", "season"] },
];
