// 관리자용 공지사항 데이터. (서버 전용, 캐시하지 않음)
// 관리자 권한(쿠키)으로 조회해서 비공개·예약 공지까지 모두 보여요.
import { createClient } from "@/lib/supabase/server";

export type AdminNotice = {
  id: number;
  title: string;
  body: string;
  isPinned: boolean;
  isPublished: boolean;
  publishedAt: string;
  isScheduled: boolean; // 게시일이 아직 오지 않은 공지 (예약)
  updatedAt: string;
};

type Row = {
  id: number;
  title: string;
  body: string;
  is_pinned: boolean;
  is_published: boolean;
  published_at: string;
  updated_at: string;
};

const COLUMNS = "id, title, body, is_pinned, is_published, published_at, updated_at";

// now: 조회한 순간의 시간. 관리자 화면은 매번 새로 조회해서(캐시 없음) 항상 현재 기준이에요.
function toNotice(row: Row, now = Date.now()): AdminNotice {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    isPinned: row.is_pinned,
    isPublished: row.is_published,
    publishedAt: row.published_at,
    isScheduled: Date.parse(row.published_at) > now,
    updatedAt: row.updated_at,
  };
}

export async function getAdminNotices(): Promise<AdminNotice[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notices")
    .select(COLUMNS)
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false });
  if (error) throw new Error(`공지사항을 불러오지 못했어요: ${error.message}`);
  const now = Date.now();
  return (data as Row[]).map((row) => toNotice(row, now));
}

export async function getAdminNotice(id: number): Promise<AdminNotice | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("notices").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`공지사항을 불러오지 못했어요: ${error.message}`);
  return data ? toNotice(data as Row) : null;
}
