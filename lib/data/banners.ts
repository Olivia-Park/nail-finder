// 사용자용 롤링 배너 데이터. (서버 전용)
// 방문자 권한으로 조회해서, RLS 덕분에 "노출 중"인 배너만 와요.
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

const BUCKET = "design-images";

export type Banner = {
  id: number;
  title: string; // 대체 텍스트로 써요
  imageUrl: string; // 1080×360 (3:1) · PC · 모바일 공통
  width: number;
  height: number;
  linkUrl: string | null;
};

export async function getActiveBanners(): Promise<Banner[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("banners");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("banners")
    .select("id, title, image_path, image_width, image_height, link_url")
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true })
    .limit(3); // DB에서도 3장까지만 노출되게 막혀 있지만 한 번 더 제한해요.

  if (error) throw new Error(`배너를 불러오지 못했어요: ${error.message}`);

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    imageUrl: supabase.storage.from(BUCKET).getPublicUrl(row.image_path).data.publicUrl,
    width: row.image_width,
    height: row.image_height,
    linkUrl: row.link_url,
  }));
}
