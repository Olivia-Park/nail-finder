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

// 화면에 보여줄 카테고리 이름과 순서
export const TAG_CATEGORY_LABELS: Record<TagCategory, string> = {
  color: "색상",
  shape: "모양",
  length: "길이",
  technique: "기법",
  mood: "분위기",
  season: "계절",
};
