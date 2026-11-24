"use server";
// 공지사항 서버 액션 (등록 · 수정 · 삭제 · 공개 전환 · 상단 고정)
// 첨부 이미지 파일은 브라우저가 Storage(notices/ 폴더)에 직접 올리고, 여기서는 경로만 받아요.
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { NOTICE_IMAGE_MAX, NOTICE_IMAGE_PATH, NOTICE_TEXT_MAX, type NoticeImageRef } from "@/lib/notice-format";
import { noticeTextLength, sanitizeNoticeHtml } from "@/lib/notice-html";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "design-images";

export type NoticeInput = {
  title: string;
  contentHtml: string;
  images: NoticeImageRef[];
  // 예약 게시 시각(ISO). null이면 "지금 바로 게시". 수정할 때 undefined면 게시일을 바꾸지 않아요.
  scheduledAt: string | null | undefined;
};

export type NoticeActionResult = { ok: true; id: number } | { ok: false; error: string };
type Result = { ok: true } | { ok: false; error: string };
type Supabase = Awaited<ReturnType<typeof createClient>>;

const isId = (id: number) => Number.isSafeInteger(id) && id > 0;

// 브라우저에서 온 값은 그대로 믿지 않고 서버에서 다시 검사해요.
function validate(input: NoticeInput, { isNew }: { isNew: boolean }) {
  const title = String(input.title ?? "").trim();
  if (!title) return { ok: false as const, error: "제목을 입력해 주세요." };
  if (title.length > 200) return { ok: false as const, error: "제목은 200자까지 쓸 수 있어요." };

  const contentHtml = sanitizeNoticeHtml(String(input.contentHtml ?? ""));
  const length = noticeTextLength(contentHtml);
  if (length === 0) return { ok: false as const, error: "본문을 입력해 주세요." };
  if (length > NOTICE_TEXT_MAX) return { ok: false as const, error: `본문은 ${NOTICE_TEXT_MAX.toLocaleString()}자까지 쓸 수 있어요.` };

  const images = Array.isArray(input.images) ? input.images : [];
  if (images.length > NOTICE_IMAGE_MAX) return { ok: false as const, error: `이미지는 최대 ${NOTICE_IMAGE_MAX}장까지 첨부할 수 있어요.` };
  if (!images.every((img) => NOTICE_IMAGE_PATH.test(img.path) && Number.isInteger(img.width) && Number.isInteger(img.height))) {
    return { ok: false as const, error: "이미지 정보가 올바르지 않아요." };
  }

  const row: Record<string, unknown> = {
    title,
    content_html: contentHtml,
    images: images.map(({ path, width, height }) => ({ path, width, height })),
  };

  if (input.scheduledAt !== undefined) {
    if (input.scheduledAt === null) {
      // 바로 게시: 새 공지는 지금 시각, 예약을 취소한 공지도 지금 시각으로
      row.published_at = new Date().toISOString();
    } else {
      const time = Date.parse(input.scheduledAt);
      if (Number.isNaN(time)) return { ok: false as const, error: "예약 시각이 올바르지 않아요." };
      if (time <= Date.now()) return { ok: false as const, error: "예약 시간은 현재 이후로만 선택할 수 있어요." };
      row.published_at = new Date(time).toISOString();
    }
  } else if (isNew) {
    row.published_at = new Date().toISOString();
  }

  return { ok: true as const, row, images };
}

// 사용자 공지 캐시 갱신
function revalidate() {
  updateTag("notices");
}

export async function createNotice(input: NoticeInput): Promise<NoticeActionResult> {
  await requireAdmin();
  const checked = validate(input, { isNew: true });
  if (!checked.ok) return checked;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notices")
    .insert({ ...checked.row, is_published: true, is_pinned: false })
    .select("id")
    .single();
  if (error) return { ok: false, error: `등록에 실패했어요: ${error.message}` };

  revalidate();
  return { ok: true, id: data.id as number };
}

export async function updateNotice(id: number, input: NoticeInput): Promise<NoticeActionResult> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 공지예요." };
  const checked = validate(input, { isNew: false });
  if (!checked.ok) return checked;

  const supabase = await createClient();
  // 첨부에서 빠진 이미지 파일을 정리하려고, 바꾸기 전 이미지 목록을 먼저 읽어 둬요.
  const { data: before } = await supabase.from("notices").select("images").eq("id", id).maybeSingle();

  const { data, error } = await supabase.from("notices").update(checked.row).eq("id", id).select("id");
  if (error) return { ok: false, error: `저장에 실패했어요: ${error.message}` };
  if (!data || data.length === 0) return { ok: false, error: "공지가 없거나 권한이 없어요." };

  if (before) {
    const kept = new Set(checked.images.map((img) => img.path));
    await removeFiles(supabase, ((before.images ?? []) as NoticeImageRef[]).map((img) => img.path).filter((p) => !kept.has(p)));
  }

  revalidate();
  refresh();
  return { ok: true, id };
}

export async function deleteNotice(id: number): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 공지예요." };

  const supabase = await createClient();
  // .select()로 지워진 행을 돌려받아 첨부 이미지 경로까지 한 번에 챙겨요.
  const { data, error } = await supabase.from("notices").delete().eq("id", id).select("images");
  if (error) return { ok: false, error: `삭제에 실패했어요: ${error.message}` };
  if (!data || data.length === 0) return { ok: false, error: "공지가 없거나 권한이 없어요." };

  await removeFiles(supabase, ((data[0].images ?? []) as NoticeImageRef[]).map((img) => img.path));

  revalidate();
  refresh();
  return { ok: true };
}

export async function setNoticePublished(id: number, isPublished: boolean): Promise<Result> {
  return patch(id, { is_published: Boolean(isPublished) });
}

export async function setNoticePinned(id: number, isPinned: boolean): Promise<Result> {
  return patch(id, { is_pinned: Boolean(isPinned) });
}

async function patch(id: number, values: Record<string, boolean>): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 공지예요." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("notices").update(values).eq("id", id).select("id");
  if (error) return { ok: false, error: `바꾸지 못했어요: ${error.message}` };
  if (!data || data.length === 0) return { ok: false, error: "공지가 없거나 권한이 없어요." };

  revalidate();
  refresh();
  return { ok: true };
}

// Storage 파일 삭제. 실패해도 공지 저장 · 삭제는 이미 끝났으니 기록만 남겨요. (쓰레기 파일만 남음)
async function removeFiles(supabase: Supabase, paths: string[]) {
  const valid = paths.filter((p) => NOTICE_IMAGE_PATH.test(p));
  if (valid.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(valid);
  if (error) console.error("[notices] 이미지 파일 삭제 실패:", valid, error.message);
}
