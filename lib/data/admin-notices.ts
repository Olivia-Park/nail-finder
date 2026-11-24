// 관리자용 공지사항 데이터. (서버 전용, 캐시하지 않음)
// 관리자 권한(쿠키)으로 조회해서 비공개 · 예약 공지까지 모두 보여요.
import type { NoticeImage, NoticeImageRef } from "@/lib/notice-format";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "design-images";

export type AdminNoticeRow = {
  id: number;
  title: string;
  isPinned: boolean;
  isPublished: boolean;
  isScheduled: boolean; // 게시일이 아직 오지 않은 공지 (예약)
  publishedAt: string;
  updatedAt: string;
};

export type AdminNotice = AdminNoticeRow & {
  contentHtml: string;
  images: (NoticeImageRef & NoticeImage)[]; // 경로(저장용) + 주소(미리보기용)
};

type Row = {
  id: number;
  title: string;
  content_html: string;
  images: NoticeImageRef[];
  is_pinned: boolean;
  is_published: boolean;
  published_at: string;
  updated_at: string;
};

// now: 조회한 순간의 시간. 관리자 화면은 매번 새로 조회해서(캐시 없음) 항상 현재 기준이에요.
function toRow(row: Row, now: number): AdminNoticeRow {
  return {
    id: row.id,
    title: row.title,
    isPinned: row.is_pinned,
    isPublished: row.is_published,
    isScheduled: Date.parse(row.published_at) > now,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
  };
}

// 정렬: 고정 공지 → 최신 게시일(예약은 예정 시각) 순
export async function getAdminNotices(): Promise<AdminNoticeRow[]> {
  const supabase = await createClient();
  await requireAdmin(); // 관리자 화면은 데이터보다 틀을 먼저 보여 주므로, 데이터는 여기서 관리자인지 한 번 더 확인해요.
  const { data, error } = await supabase
    .from("notices")
    .select("id, title, is_pinned, is_published, published_at, updated_at")
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false });
  if (error) throw new Error(`공지사항을 불러오지 못했어요: ${error.message}`);
  const now = Date.now();
  return (data as Row[]).map((row) => toRow(row, now));
}

export async function getAdminNotice(id: number): Promise<AdminNotice | null> {
  const supabase = await createClient();
  await requireAdmin(); // 관리자 화면은 데이터보다 틀을 먼저 보여 주므로, 데이터는 여기서 관리자인지 한 번 더 확인해요.
  const { data, error } = await supabase
    .from("notices")
    .select("id, title, content_html, images, is_pinned, is_published, published_at, updated_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`공지사항을 불러오지 못했어요: ${error.message}`);
  if (!data) return null;
  const row = data as Row;
  return {
    ...toRow(row, Date.now()),
    contentHtml: row.content_html,
    images: (row.images ?? []).map((img) => ({ ...img, url: supabase.storage.from(BUCKET).getPublicUrl(img.path).data.publicUrl })),
  };
}
