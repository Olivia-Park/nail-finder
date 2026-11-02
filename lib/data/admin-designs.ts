// 관리자용 디자인 데이터. (서버 전용, 캐시하지 않음)
// 로그인한 관리자의 권한(쿠키)으로 조회해서, RLS가 공개·대기·숨김·반려 전부를 보여줘요.
import { createClient } from "@/lib/supabase/server";
import type { DesignStatus } from "@/lib/design-status";

const BUCKET = "design-images";

export type AdminDesignRow = {
  id: string;
  title: string;
  status: DesignStatus;
  sourceType: "admin" | "ai_generated" | "nailist";
  createdAt: string;
  thumbnailUrl: string | null;
  imageCount: number;
  tagCount: number;
};

export type AdminDesignDetail = {
  id: string;
  title: string;
  description: string | null;
  feasibilityNote: string | null;
  status: DesignStatus;
  sourceType: "admin" | "ai_generated" | "nailist";
  credit: { site: string; url: string; author: string | null; license: string } | null;
  generationMeta: { tool: string | null; prompt: string | null } | null;
  createdAt: string;
  images: { path: string; url: string; width: number | null; height: number | null }[];
  tagIds: number[];
};

// LIKE 검색에서 %와 _는 "아무 글자"라는 특수 문자라서, 글자 그대로 찾도록 바꿔요.
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export async function getAdminDesigns({
  status,
  q,
}: {
  status: DesignStatus | null;
  q: string;
}): Promise<{ rows: AdminDesignRow[]; counts: Record<DesignStatus | "all", number> }> {
  const supabase = await createClient();

  let query = supabase
    .from("designs")
    .select("id, title, status, source_type, created_at, design_images(storage_path, sort_order), design_tags(tag_id)")
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("title", `%${escapeLike(q)}%`); // ilike: 대소문자 구분 없는 포함 검색

  // 상태별 개수(탭에 표시)는 가벼운 조회로 따로 가져와요.
  const [{ data, error }, { data: statusRows, error: countError }] = await Promise.all([
    query,
    supabase.from("designs").select("status"),
  ]);
  if (error) throw new Error(`디자인 목록을 불러오지 못했어요: ${error.message}`);
  if (countError) throw new Error(`디자인 개수를 불러오지 못했어요: ${countError.message}`);

  const counts = { all: 0, approved: 0, pending: 0, hidden: 0, rejected: 0 };
  for (const row of statusRows as { status: DesignStatus }[]) {
    counts.all += 1;
    counts[row.status] += 1;
  }

  type Row = {
    id: string;
    title: string;
    status: DesignStatus;
    source_type: AdminDesignRow["sourceType"];
    created_at: string;
    design_images: { storage_path: string; sort_order: number }[];
    design_tags: { tag_id: number }[];
  };

  const rows = (data as Row[]).map((row) => {
    const cover = [...row.design_images].sort((a, b) => a.sort_order - b.sort_order)[0];
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      sourceType: row.source_type,
      createdAt: row.created_at,
      thumbnailUrl: cover ? supabase.storage.from(BUCKET).getPublicUrl(cover.storage_path).data.publicUrl : null,
      imageCount: row.design_images.length,
      tagCount: row.design_tags.length,
    };
  });

  return { rows, counts };
}

export async function getAdminDesign(id: string): Promise<AdminDesignDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("designs")
    .select(
      "id, title, description, feasibility_note, status, source_type, credit, generation_meta, created_at, design_images(storage_path, width, height, sort_order), design_tags(tag_id)",
    )
    .eq("id", id)
    .maybeSingle(); // 없으면 에러 대신 null

  if (error) throw new Error(`디자인을 불러오지 못했어요: ${error.message}`);
  if (!data) return null;

  type Row = {
    id: string;
    title: string;
    description: string | null;
    feasibility_note: string | null;
    status: DesignStatus;
    source_type: AdminDesignDetail["sourceType"];
    credit: AdminDesignDetail["credit"];
    generation_meta: AdminDesignDetail["generationMeta"];
    created_at: string;
    design_images: { storage_path: string; width: number | null; height: number | null; sort_order: number }[];
    design_tags: { tag_id: number }[];
  };
  const row = data as Row;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    feasibilityNote: row.feasibility_note,
    status: row.status,
    sourceType: row.source_type,
    credit: row.credit,
    generationMeta: row.generation_meta,
    createdAt: row.created_at,
    images: [...row.design_images]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((img) => ({
        path: img.storage_path,
        url: supabase.storage.from(BUCKET).getPublicUrl(img.storage_path).data.publicUrl,
        width: img.width,
        height: img.height,
      })),
    tagIds: row.design_tags.map((t) => t.tag_id),
  };
}
