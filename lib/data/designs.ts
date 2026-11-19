// 사용자용 디자인 데이터. (서버 전용)
// 로그인하지 않은 방문자 권한으로 조회해서, RLS 덕분에 공개(approved) 디자인만 와요.
//
// 디자인 1건 = 이미지 1장 (핀터레스트 방식)
// DB의 design_images 테이블은 여러 장을 담을 수 있는 구조로 남겨 두고, 지금은 대표 이미지 1장만 써요.
// 나중에 네일리스트 포트폴리오처럼 여러 장이 필요해지면 DB를 바꾸지 않고 화면만 늘리면 돼요.
import { cacheLife, cacheTag } from "next/cache";
import type { DesignCredit, SourceType } from "@/lib/design-source";
import { createPublicClient } from "@/lib/supabase/public";

const BUCKET = "design-images";

export type DesignImage = { url: string; width: number; height: number };

export type DesignCard = {
  id: string;
  title: string;
  description: string | null;
  image: DesignImage;
  tagIds: number[];
  viewCount: number; // 인기순 정렬용
  createdAt: string; // 최신순 정렬용
};

export type DesignDetail = {
  id: string;
  title: string;
  description: string | null;
  sourceType: SourceType;
  credit: DesignCredit | null; // 기여자 · 네일리스트 이름은 DB에 이미 가린 값(박*원)으로 저장돼 있어요.
  image: DesignImage;
  tagIds: number[];
};

type ImageRow = { storage_path: string; width: number | null; height: number | null; sort_order: number };

// 여러 장 중 대표(첫 번째) 이미지를 골라 주소로 바꿔요.
function coverImage(supabase: ReturnType<typeof createPublicClient>, rows: ImageRow[]): DesignImage | null {
  const cover = [...rows].sort((a, b) => a.sort_order - b.sort_order)[0];
  if (!cover) return null;
  return {
    // getPublicUrl은 서버에 요청하지 않고 주소 문자열만 만들어 줘요.
    url: supabase.storage.from(BUCKET).getPublicUrl(cover.storage_path).data.publicUrl,
    width: cover.width ?? 900,
    height: cover.height ?? 1200,
  };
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
    .select("id, title, description, view_count, created_at, design_images(storage_path, width, height, sort_order), design_tags(tag_id)")
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`디자인을 불러오지 못했어요: ${error.message}`);

  type Row = {
    id: string;
    title: string;
    description: string | null;
    view_count: number;
    created_at: string;
    design_images: ImageRow[];
    design_tags: { tag_id: number }[];
  };

  return (data as Row[]).flatMap((row) => {
    const image = coverImage(supabase, row.design_images);
    if (!image) return []; // 이미지가 없는 디자인은 목록에서 빼요.
    return [
      {
        id: row.id,
        title: row.title,
        description: row.description,
        image,
        tagIds: row.design_tags.map((t) => t.tag_id),
        viewCount: row.view_count,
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
    .select("id, title, description, source_type, credit, design_images(storage_path, width, height, sort_order), design_tags(tag_id)")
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
    design_images: ImageRow[];
    design_tags: { tag_id: number }[];
  };
  const row = data as Row;
  const image = coverImage(supabase, row.design_images);
  if (!image) return null;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    sourceType: row.source_type,
    credit: row.credit,
    image,
    tagIds: row.design_tags.map((t) => t.tag_id),
  };
}
