// 태그 데이터를 가져오는 함수들을 모아두는 파일이에요.
// 화면(page.tsx)에서 Supabase를 직접 부르지 않고 이런 함수를 거치게 하면,
// 나중에 DB 구조가 바뀌어도 이 파일만 고치면 돼요.
import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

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

export async function getTags(): Promise<Tag[]> {
  "use cache"; // 결과를 서버에 캐시해요. 태그는 자주 안 바뀌니까요.
  cacheLife("hours"); // 캐시 유지 시간: 대략 1시간 단위

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("tags")
    .select("id, category, name, slug, sort_order")
    .order("category")
    .order("sort_order");

  if (error) {
    // 에러를 그냥 숨기면 원인을 찾기 어려워서, 메시지를 담아 던져요.
    throw new Error(`태그를 불러오지 못했어요: ${error.message}`);
  }
  return data as Tag[];
}
