// 찜 데이터 (서버 전용)
// 로그인한 사람마다 다른 데이터라 캐시하지 않아요. 반드시 <Suspense> 안에서 불러요.
import "server-only";
import { getApprovedDesigns, type DesignCard } from "@/lib/data/designs";
import { createClient } from "@/lib/supabase/server";

// 내가 찜한 디자인 ID (최근 찜한 순). RLS 덕분에 내 것만 와요.
export async function getMySavedIds(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("saves").select("design_id").order("created_at", { ascending: false });
  if (error) {
    console.error("[saves]", error.message);
    return [];
  }
  return data.map((row) => row.design_id as string);
}

// 찜한 디자인 목록 (/saved)
// 카드 정보는 홈에서 쓰는 "캐시된 공개 디자인 목록"을 그대로 쓰고, 순서만 찜한 순으로 맞춰요.
// 숨김 처리된 디자인은 공개 목록에 없어서 자동으로 빠져요.
export async function getMySavedDesigns(): Promise<DesignCard[]> {
  const [ids, designs] = await Promise.all([getMySavedIds(), getApprovedDesigns()]);
  const byId = new Map(designs.map((d) => [d.id, d]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}
