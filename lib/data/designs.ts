// 사용자용 디자인 데이터. (서버 전용)
// 로그인하지 않은 방문자 권한으로 조회해서, RLS 덕분에 공개(approved) 디자인만 와요.
//
// 디자인 1건 = 사진 최대 3장 (같은 네일을 다른 각도로 찍은 사진 · 2026-11-24)
// - sort_order가 가장 작은 사진(0)이 대표 사진이에요.
// - 목록 · 카드에는 대표 사진 1장만, 상세 화면에서는 최대 3장을 넘겨 볼 수 있어요.
import { cacheLife, cacheTag } from "next/cache";
import type { DesignCredit, SourceType } from "@/lib/design-source";
import { createPublicClient } from "@/lib/supabase/public";

const BUCKET = "design-images";

export type DesignImage = { url: string; width: number; height: number };

export const MAX_DESIGN_IMAGES = 3;

export type DesignCard = {
  id: string;
  title: string;
  description: string | null;
  image: DesignImage; // 대표 사진
  imageCount: number; // 사진 수 (2장 이상이면 카드에 작게 표시)
  tagIds: number[];
  viewCount: number; // 조회수 (눈 아이콘)
  saveCount: number; // 찜 수 (하트 아이콘) · 인기순 정렬 기준
  createdAt: string; // 최신순 정렬용
};

export type DesignDetail = {
  id: string;
  title: string;
  description: string | null;
  sourceType: SourceType;
  credit: DesignCredit | null; // 기여자 · 네일리스트 이름은 DB에 이미 가린 값(박*원)으로 저장돼 있어요.
  image: DesignImage; // 대표 사진 (= images[0])
  images: DesignImage[]; // 순서대로 최대 3장
  tagIds: number[];
  viewCount: number;
  saveCount: number;
};

type ImageRow = { storage_path: string; width: number | null; height: number | null; sort_order: number };

// 사진들을 순서(sort_order)대로 정렬해서 최대 3장까지 주소로 바꿔요. 첫 장이 대표 사진이에요.
function sortedImages(supabase: ReturnType<typeof createPublicClient>, rows: ImageRow[]): DesignImage[] {
  return [...rows]
    .sort((a, b) => a.sort_order - b.sort_order)
    .slice(0, MAX_DESIGN_IMAGES)
    .map((row) => ({
      // getPublicUrl은 서버에 요청하지 않고 주소 문자열만 만들어 줘요.
      url: supabase.storage.from(BUCKET).getPublicUrl(row.storage_path).data.publicUrl,
      width: row.width ?? 900,
      height: row.height ?? 1200,
    }));
}

// 승인된 디자인 전체를 최신순으로 가져와요.
// 지금은 디자인 수가 적어서 전부 가져온 뒤 서버에서 걸러요. (lib/design-filter.ts)
// 수천 개로 늘어나면 DB에서 거르고 페이지를 나눠 가져오는 방식으로 바꿀 거예요.
export async function getApprovedDesigns(): Promise<DesignCard[]> {
  "use cache";
  cacheLife("minutes"); // 몇 분마다 새로 확인
  cacheTag("designs"); // 관리자가 디자인을 등록·수정하면 updateTag("designs")로 즉시 새로 고쳐요.

  const supabase = createPublicClient();
  // 관계형 조회: designs와 연결된 design_images, design_tags를 한 번에 가져와요. (SQL의 JOIN과 비슷)
  const { data, error } = await supabase
    .from("designs")
    .select("id, title, description, view_count, save_count, created_at, design_images(storage_path, width, height, sort_order), design_tags(tag_id)")
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`디자인을 불러오지 못했어요: ${error.message}`);

  type Row = {
    id: string;
    title: string;
    description: string | null;
    view_count: number;
    save_count: number;
    created_at: string;
    design_images: ImageRow[];
    design_tags: { tag_id: number }[];
  };

  return (data as Row[]).flatMap((row) => {
    const images = sortedImages(supabase, row.design_images);
    if (images.length === 0) return []; // 이미지가 없는 디자인은 목록에서 빼요.
    return [
      {
        id: row.id,
        title: row.title,
        description: row.description,
        image: images[0],
        imageCount: images.length,
        tagIds: row.design_tags.map((t) => t.tag_id),
        viewCount: row.view_count,
        saveCount: row.save_count,
        createdAt: row.created_at,
      },
    ];
  });
}

// 디자인 1건 (상세·보여주기 화면). 공개 상태가 아니면 null이에요.
export async function getDesign(id: string): Promise<DesignDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("designs", `design:${id}`);

  // uuid 형식이 아니면 DB가 에러를 내니까 미리 걸러요.
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("designs")
    .select("id, title, description, source_type, credit, view_count, save_count, design_images(storage_path, width, height, sort_order), design_tags(tag_id)")
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();

  if (error) throw new Error(`디자인을 불러오지 못했어요: ${error.message}`);
  if (!data) return null;

  type Row = {
    id: string;
    title: string;
    description: string | null;
    source_type: DesignDetail["sourceType"];
    credit: DesignDetail["credit"];
    view_count: number;
    save_count: number;
    design_images: ImageRow[];
    design_tags: { tag_id: number }[];
  };
  const row = data as Row;
  const images = sortedImages(supabase, row.design_images);
  if (images.length === 0) return null;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    sourceType: row.source_type,
    credit: row.credit,
    image: images[0],
    images,
    tagIds: row.design_tags.map((t) => t.tag_id),
    viewCount: row.view_count,
    saveCount: row.save_count,
  };
}
