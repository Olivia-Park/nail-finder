"use server";
// 공지사항 서버 액션 (등록 · 수정 · 삭제 · 공개 전환)
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { extractNoticeImagePaths } from "@/lib/notice-format";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "design-images";

export type NoticeInput = {
  title: string;
  body: string;
  isPinned: boolean;
  isPublished: boolean;
  publishedAt: string; // ISO 시간 (예: 2026-11-18T09:00:00+09:00). 빈 값이면 "지금"
};

export type NoticeActionResult = { ok: true; id: number } | { ok: false; error: string };
type Result = { ok: true } | { ok: false; error: string };

// 브라우저에서 온 값은 그대로 믿지 않고 서버에서 다시 검사해요.
function validate(input: NoticeInput) {
  const title = String(input.title ?? "").trim();
  const body = String(input.body ?? "").trim();
  if (!title) return { ok: false as const, error: "제목을 입력해 주세요." };
  if (title.length > 200) return { ok: false as const, error: "제목은 200자까지 쓸 수 있어요." };
  if (body.length > 20000) return { ok: false as const, error: "본문은 20,000자까지 쓸 수 있어요." };
  const time = input.publishedAt ? Date.parse(input.publishedAt) : Date.now();
  if (Number.isNaN(time)) return { ok: false as const, error: "게시일이 올바르지 않아요." };

  return {
    ok: true as const,
    row: {
      title,
      body,
      is_pinned: Boolean(input.isPinned),
      is_published: Boolean(input.isPublished),
      published_at: new Date(time).toISOString(),
    },
  };
}

const isId = (id: number) => Number.isSafeInteger(id) && id > 0;

// 저장 후 공통 처리: 사용자 공지 캐시 갱신
function revalidate() {
  updateTag("notices");
}

export async function createNotice(input: NoticeInput): Promise<NoticeActionResult> {
  await requireAdmin();
  const checked = validate(input);
  if (!checked.ok) return checked;

  const supabase = await createClient();
  const { data, error } = await supabase.from("notices").insert(checked.row).select("id").single();
  if (error) return { ok: false, error: `저장하지 못했어요: ${error.message}` };

  revalidate();
  return { ok: true, id: data.id as number };
}

export async function updateNotice(id: number, input: NoticeInput): Promise<NoticeActionResult> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 공지예요." };
  const checked = validate(input);
  if (!checked.ok) return checked;

  const supabase = await createClient();
  // 본문에서 빠진 이미지 파일을 정리하려고, 바꾸기 전 본문을 먼저 읽어 둬요.
  const { data: before } = await supabase.from("notices").select("body").eq("id", id).maybeSingle();

  const { data, error } = await supabase.from("notices").update(checked.row).eq("id", id).select("id");
  if (error) return { ok: false, error: `저장하지 못했어요: ${error.message}` };
  if (!data || data.length === 0) return { ok: false, error: "공지가 없거나 권한이 없어요." };

  if (before) {
    const kept = new Set(extractNoticeImagePaths(checked.row.body));
    const removed = extractNoticeImagePaths(before.body as string).filter((p) => !kept.has(p));
    await removeFiles(supabase, removed);
  }

  revalidate();
  refresh();
  return { ok: true, id };
}

export async function deleteNotice(id: number): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 공지예요." };

  const supabase = await createClient();
  // .select()로 지워진 행을 돌려받아 본문 속 이미지 경로까지 한 번에 챙겨요.
  const { data, error } = await supabase.from("notices").delete().eq("id", id).select("body");
  if (error) return { ok: false, error: `삭제하지 못했어요: ${error.message}` };
  if (!data || data.length === 0) return { ok: false, error: "공지가 없거나 권한이 없어요." };

  await removeFiles(supabase, extractNoticeImagePaths(data[0].body as string));

  revalidate();
  refresh();
  return { ok: true };
}

export async function setNoticePublished(id: number, isPublished: boolean): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 공지예요." };

  const supabase = await createClient();
  const { error } = await supabase.from("notices").update({ is_published: Boolean(isPublished) }).eq("id", id);
  if (error) return { ok: false, error: `바꾸지 못했어요: ${error.message}` };

  revalidate();
  refresh();
  return { ok: true };
}

// Storage 파일 삭제. 실패해도 공지 저장·삭제는 이미 끝났으니 기록만 남겨요. (쓰레기 파일만 남음)
async function removeFiles(supabase: Awaited<ReturnType<typeof createClient>>, paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) console.error("[notices] 이미지 파일 삭제 실패:", paths, error.message);
}
