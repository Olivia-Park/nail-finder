// 관리자용 디자인 데이터. (서버 전용, 캐시하지 않음)
// 로그인한 관리자의 권한(쿠키)으로 조회해서, RLS가 공개 · 대기 · 숨김 · 반려 전부를 보여줘요.
import { PAGE_SIZE, type DesignListQuery } from "@/lib/admin-design-query";
import type { DesignCredit, SourceType } from "@/lib/design-source";
import { DESIGN_STATUSES, type DesignStatus } from "@/lib/design-status";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "design-images";

export type AdminDesignRow = {
  id: string;
  title: string;
  status: DesignStatus;
  createdAt: string;
  updatedAt: string;
  thumbnailUrl: string | null;
  viewCount: number; // 조회수
  saveCount: number; // 찜 수
};

export type AdminDesignList = {
  rows: AdminDesignRow[];
  total: number; // 지금 탭 + 검색 조건에 맞는 전체 개수 (페이지와 상관없이)
  counts: Record<DesignStatus | "all", number>; // 탭별 개수 (검색 조건 반영)
};

export type AdminDesignDetail = {
  id: string;
  title: string;
  description: string | null;
  status: DesignStatus;
  sourceType: SourceType;
  credit: DesignCredit | null;
  generationMeta: { tool: string | null; prompt: string | null } | null;
  createdAt: string;
  images: { path: string; url: string; width: number | null; height: number | null }[];
  tagIds: number[];
};

// LIKE 검색에서 %와 _는 "아무 글자"라는 특수 문자라서, 글자 그대로 찾도록 바꿔요.
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

// 한국 날짜(YYYY-MM-DD) → 그날 0시 / 23:59:59.999 (한국 시간)
const dayStart = (d: string) => `${d}T00:00:00+09:00`;
const dayEnd = (d: string) => `${d}T23:59:59.999+09:00`;

type Supabase = Awaited<ReturnType<typeof createClient>>;

// 검색 조건(검색어 · 기간)을 쿼리에 붙여요. 목록과 탭 개수 조회에 똑같이 쓰려고 함수로 뺐어요.
// any: Supabase 쿼리 빌더의 정확한 타입을 함수 밖에서 쓰기가 어려워서 여기서만 느슨하게 둬요.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyFilters(query: any, { field, q, from, to }: Pick<DesignListQuery, "field" | "q" | "from" | "to">) {
  if (q) {
    const pattern = `%${escapeLike(q)}%`; // ilike: 대소문자 구분 없는 "포함" 검색
    if (field === "title") query = query.ilike("title", pattern);
    else if (field === "description") query = query.ilike("description", pattern);
    else query = query.ilike("design_tags.tags.name", pattern); // 태그 이름 (select에 !inner 연결이 있어야 해요)
  }
  if (from) query = query.gte("created_at", dayStart(from));
  if (to) query = query.lte("created_at", dayEnd(to));
  return query;
}

// 태그 검색일 때는 "그 태그가 붙은 디자인만" 남도록 !inner(안쪽 조인)로 연결해요.
const tagJoin = (field: DesignListQuery["field"], q: string) => (field === "tag" && q ? ", design_tags!inner(tags!inner(name))" : "");

export async function getAdminDesignList(query: DesignListQuery): Promise<AdminDesignList> {
  const supabase = await createClient();
  await requireAdmin(); // 관리자 화면은 데이터보다 틀을 먼저 보여 주므로, 데이터는 여기서 관리자인지 한 번 더 확인해요.
  const join = tagJoin(query.field, query.q);
  const fromIndex = (query.page - 1) * PAGE_SIZE;

  // 1) 지금 페이지의 20개 + 전체 개수(count)
  let listQuery = supabase
    .from("designs")
    .select(`id, title, status, created_at, updated_at, view_count, save_count, design_images(storage_path, sort_order)${join}`, { count: "exact" })
    .order("created_at", { ascending: false })
    .range(fromIndex, fromIndex + PAGE_SIZE - 1);
  if (query.status) listQuery = listQuery.eq("status", query.status);
  listQuery = applyFilters(listQuery, query);

  // 2) 탭별 개수: 같은 검색 조건으로 상태마다 "개수만"(head: true → 행은 안 가져옴) 세요.
  const countOf = (status: DesignStatus | null) => {
    let q = supabase.from("designs").select(`id${join}`, { count: "exact", head: true });
    if (status) q = q.eq("status", status);
    return applyFilters(q, query) as PromiseLike<{ count: number | null; error: { message: string } | null }>;
  };

  const [list, ...countResults] = await Promise.all([listQuery, countOf(null), ...DESIGN_STATUSES.map((s) => countOf(s))]);
  if (list.error) throw new Error(`디자인 목록을 불러오지 못했어요: ${list.error.message}`);
  const countError = countResults.find((r) => r.error)?.error;
  if (countError) throw new Error(`디자인 개수를 불러오지 못했어요: ${countError.message}`);

  const counts = { all: countResults[0].count ?? 0 } as AdminDesignList["counts"];
  DESIGN_STATUSES.forEach((s, i) => (counts[s] = countResults[i + 1].count ?? 0));

  type Row = {
    id: string;
    title: string;
    status: DesignStatus;
    created_at: string;
    updated_at: string;
    view_count: number;
    save_count: number;
    design_images: { storage_path: string; sort_order: number }[];
  };

  const rows = ((list.data ?? []) as unknown as Row[]).map((row) => {
    const cover = [...row.design_images].sort((a, b) => a.sort_order - b.sort_order)[0];
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      thumbnailUrl: cover ? publicUrl(supabase, cover.storage_path) : null,
      viewCount: row.view_count,
      saveCount: row.save_count,
    };
  });

  return { rows, total: list.count ?? 0, counts };
}

function publicUrl(supabase: Supabase, path: string) {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function getAdminDesign(id: string): Promise<AdminDesignDetail | null> {
  const supabase = await createClient();
  await requireAdmin(); // 관리자 화면은 데이터보다 틀을 먼저 보여 주므로, 데이터는 여기서 관리자인지 한 번 더 확인해요.
  const { data, error } = await supabase
    .from("designs")
    .select(
      // design_credit_private: 관리자만 읽을 수 있는 원본 이름 (0009)
      "id, title, description, status, source_type, credit, generation_meta, created_at, design_images(storage_path, width, height, sort_order), design_tags(tag_id), design_credit_private(credit)",
    )
    .eq("id", id)
    .maybeSingle(); // 없으면 에러 대신 null

  if (error) throw new Error(`디자인을 불러오지 못했어요: ${error.message}`);
  if (!data) return null;

  type Row = {
    id: string;
    title: string;
    description: string | null;
    status: DesignStatus;
    source_type: SourceType;
    credit: DesignCredit | null;
    generation_meta: AdminDesignDetail["generationMeta"];
    created_at: string;
    design_images: { storage_path: string; width: number | null; height: number | null; sort_order: number }[];
    design_tags: { tag_id: number }[];
    // 1:1 연결이라 보통 객체 하나로 오지만, 혹시 배열로 와도 처리해요.
    design_credit_private: { credit: DesignCredit } | { credit: DesignCredit }[] | null;
  };
  const row = data as unknown as Row;
  const privateRow = Array.isArray(row.design_credit_private) ? row.design_credit_private[0] : row.design_credit_private;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    sourceType: row.source_type,
    credit: privateRow?.credit ?? row.credit, // 관리자 화면에는 원본 이름을 보여줘요.
    generationMeta: row.generation_meta,
    createdAt: row.created_at,
    images: [...row.design_images]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((img) => ({ path: img.storage_path, url: publicUrl(supabase, img.storage_path), width: img.width, height: img.height })),
    tagIds: row.design_tags.map((t) => t.tag_id),
  };
}
