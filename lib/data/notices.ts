// 사용자용 공지사항 데이터. (서버 전용)
// 방문자 권한으로 조회해서, RLS 덕분에 "공개 + 게시일이 지난" 공지만 와요. (예약 공지는 시각이 되면 자동으로 보임)
import { cacheLife, cacheTag } from "next/cache";
import type { NoticeImage, NoticeImageRef } from "@/lib/notice-format";
import { sanitizeNoticeHtml } from "@/lib/notice-html";
import { createPublicClient } from "@/lib/supabase/public";

const BUCKET = "design-images";

export type Notice = {
  id: number;
  title: string;
  contentHtml: string; // 정리(sanitize)된 HTML
  images: NoticeImage[];
  isPinned: boolean;
  publishedAt: string; // ISO 시간 (화면에서 한국 날짜로 바꿔 보여줘요)
};

// 상단 고정 공지 먼저, 그다음 최신순.
// 공지는 많아야 수십 개라 본문까지 한 번에 가져와요. (수백 개로 늘면 20개씩 나눠 가져오기로 바꿀 거예요)
export async function getPublishedNotices(): Promise<Notice[]> {
  "use cache";
  cacheLife("minutes"); // 예약 게시 공지도 몇 분 안에 나타나요.
  cacheTag("notices"); // 관리자가 공지를 저장하면 updateTag("notices")로 즉시 새로 고쳐요.

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("notices")
    .select("id, title, content_html, images, is_pinned, published_at")
    .eq("is_published", true)
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false });

  if (error) throw new Error(`공지사항을 불러오지 못했어요: ${error.message}`);

  const url = (path: string) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    // 저장할 때 이미 정리했지만, 화면에 넣기 직전에 한 번 더 정리해요. (혹시 DB가 직접 수정된 경우 대비)
    contentHtml: sanitizeNoticeHtml(row.content_html ?? ""),
    images: ((row.images ?? []) as NoticeImageRef[]).map((img) => ({ url: url(img.path), width: img.width, height: img.height })),
    isPinned: row.is_pinned,
    publishedAt: row.published_at,
  }));
}
