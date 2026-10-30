// 사용자용 디자인 데이터. (서버 전용)
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

const BUCKET = "design-images";

export type DesignCard = {
  id: string;
  title: string;
  imageUrl: string; // 대표 이미지 주소
  width: number;
  height: number;
  imageCount: number;
  tagIds: number[];
};

// DB에서 받아오는 원본 모양 (select 문자열과 짝을 이뤄요)
type DesignRow = {
  id: string;
  title: string;
  design_images: { storage_path: string; width: number | null; height: number | null; sort_order: number }[];
  design_tags: { tag_id: number }[];
};

// 승인된 디자인 전체를 최신순으로 가져와요.
// 지금은 디자인 수가 적어서 전부 가져온 뒤 서버에서 걸러요. (lib/design-filter.ts)
// 수천 개로 늘어나면 DB에서 거르고 페이지를 나눠 가져오는 방식으로 바꿀 거예요.
export async function getApprovedDesigns(): Promise<DesignCard[]> {
  "use cache";
  cacheLife("minutes"); // 몇 분마다 새로 확인
  cacheTag("designs"); // 관리자가 디자인을 등록하면 updateTag("designs")로 즉시 새로 고쳐요.

  const supabase = createPublicClient();
  // 관계형 조회: designs와 연결된 design_images, design_tags를 한 번에 가져와요. (SQL의 JOIN과 비슷)
  // 로그인하지 않은 방문자 권한이라, RLS 덕분에 status가 approved인 것만 와요.
  const { data, error } = await supabase
    .from("designs")
    .select("id, title, design_images(storage_path, width, height, sort_order), design_tags(tag_id)")
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`디자인을 불러오지 못했어요: ${error.message}`);

  return (data as DesignRow[])
    .filter((row) => row.design_images.length > 0)
    .map((row) => {
      const images = [...row.design_images].sort((a, b) => a.sort_order - b.sort_order);
      const cover = images[0];
      return {
        id: row.id,
        title: row.title,
        // getPublicUrl은 서버에 요청하지 않고 주소 문자열만 만들어 줘요.
        imageUrl: supabase.storage.from(BUCKET).getPublicUrl(cover.storage_path).data.publicUrl,
        width: cover.width ?? 900,
        height: cover.height ?? 1200,
        imageCount: images.length,
        tagIds: row.design_tags.map((t) => t.tag_id),
      };
    });
}
