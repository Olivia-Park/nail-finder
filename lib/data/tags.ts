// 태그 데이터를 가져오는 함수들을 모아두는 파일이에요. (서버 전용)
// 화면(page.tsx)에서 Supabase를 직접 부르지 않고 이런 함수를 거치게 하면,
// 나중에 DB 구조가 바뀌어도 이 파일만 고치면 돼요.
import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Tag } from "@/lib/tag-types";

// 기존 코드가 여기서 타입과 라벨을 불러오고 있어서 그대로 다시 내보내요.
export { TAG_CATEGORY_LABELS, type Tag, type TagCategory } from "@/lib/tag-types";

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
