"use server";
// 롤링 배너 서버 액션 (등록 · 수정 · 삭제 · 노출 전환 · 순서 변경)
// 이미지 파일은 브라우저가 Storage(banners/ 폴더)에 직접 올리고, 여기서는 경로와 글자만 받아요.
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "design-images";
const PATH = /^banners\/\d{4}\/\d{2}\/[\w-]+\.(webp|jpg)$/;

export type BannerFields = {
  title: string;
  linkUrl: string;
  isActive: boolean;
};

type Result = { ok: true } | { ok: false; error: string };
type Supabase = Awaited<ReturnType<typeof createClient>>;

const isId = (id: number) => Number.isSafeInteger(id) && id > 0;

function validate(input: BannerFields) {
  const title = String(input.title ?? "").trim();
  const linkUrl = String(input.linkUrl ?? "").trim();
  if (!title) return { ok: false as const, error: "배너 문구를 입력해 주세요." };
  if (title.length > 100) return { ok: false as const, error: "배너 문구는 100자까지 쓸 수 있어요." };
  // 사이트 안(/로 시작) 또는 https 주소만. javascript: 같은 위험한 주소를 막아요. (DB에서도 한 번 더 막아요)
  if (linkUrl && (!/^(\/|https:\/\/)\S+$/.test(linkUrl) || linkUrl.length > 500)) {
    return { ok: false as const, error: "링크는 / 또는 https:// 로 시작하는 주소만 쓸 수 있어요." };
  }
  return { ok: true as const, row: { title, link_url: linkUrl || null, is_active: Boolean(input.isActive) } };
}

// 저장 후 공통 처리: 사용자 홈 배너 캐시 갱신
function revalidate() {
  updateTag("banners");
}

export async function createBanner(input: BannerFields & { pcImagePath: string; mobileImagePath: string }): Promise<Result> {
  await requireAdmin();
  const checked = validate(input);
  if (!checked.ok) return checked;
  if (!PATH.test(input.pcImagePath) || !PATH.test(input.mobileImagePath)) {
    return { ok: false, error: "이미지 경로가 올바르지 않아요." };
  }

  const supabase = await createClient();
  // 새 배너는 맨 뒤 순서로 넣어요.
  const { data: last } = await supabase.from("banners").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const sortOrder = ((last?.[0]?.sort_order as number | undefined) ?? -1) + 1;

  const { error } = await supabase.from("banners").insert({
    ...checked.row,
    pc_image_path: input.pcImagePath,
    mobile_image_path: input.mobileImagePath,
    sort_order: sortOrder,
  });
  // 노출 중 배너가 이미 3장이면 DB가 "최대 3장" 오류를 돌려줘요. 그 문구를 그대로 보여줘요.
  if (error) return { ok: false, error: `저장하지 못했어요: ${error.message}` };

  revalidate();
  return { ok: true };
}

export async function updateBanner(
  id: number,
  input: BannerFields & { pcImagePath?: string; mobileImagePath?: string },
): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 배너예요." };
  const checked = validate(input);
  if (!checked.ok) return checked;
  for (const path of [input.pcImagePath, input.mobileImagePath]) {
    if (path !== undefined && !PATH.test(path)) return { ok: false, error: "이미지 경로가 올바르지 않아요." };
  }

  const supabase = await createClient();
  // 이미지를 바꾸면 예전 파일을 지워야 해서, 바꾸기 전 경로를 먼저 읽어 둬요.
  const { data: before } = await supabase.from("banners").select("pc_image_path, mobile_image_path").eq("id", id).maybeSingle();

  const row: Record<string, unknown> = { ...checked.row };
  if (input.pcImagePath) row.pc_image_path = input.pcImagePath;
  if (input.mobileImagePath) row.mobile_image_path = input.mobileImagePath;

  const { data, error } = await supabase.from("banners").update(row).eq("id", id).select("id");
  if (error) return { ok: false, error: `저장하지 못했어요: ${error.message}` };
  if (!data || data.length === 0) return { ok: false, error: "배너가 없거나 권한이 없어요." };

  if (before) {
    const old: string[] = [];
    if (input.pcImagePath && input.pcImagePath !== before.pc_image_path) old.push(before.pc_image_path as string);
    if (input.mobileImagePath && input.mobileImagePath !== before.mobile_image_path) old.push(before.mobile_image_path as string);
    await removeFiles(supabase, old);
  }

  revalidate();
  refresh();
  return { ok: true };
}

export async function deleteBanner(id: number): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 배너예요." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("banners").delete().eq("id", id).select("pc_image_path, mobile_image_path");
  if (error) return { ok: false, error: `삭제하지 못했어요: ${error.message}` };
  if (!data || data.length === 0) return { ok: false, error: "배너가 없거나 권한이 없어요." };

  await removeFiles(supabase, [data[0].pc_image_path as string, data[0].mobile_image_path as string]);

  revalidate();
  refresh();
  return { ok: true };
}

export async function setBannerActive(id: number, isActive: boolean): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 배너예요." };

  const supabase = await createClient();
  const { error } = await supabase.from("banners").update({ is_active: Boolean(isActive) }).eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidate();
  refresh();
  return { ok: true };
}

// 순서 바꾸기: 바로 위(-1) 또는 아래(+1) 배너와 자리를 바꾼 뒤, 0, 1, 2… 로 다시 번호를 매겨요.
export async function moveBanner(id: number, direction: -1 | 1): Promise<Result> {
  await requireAdmin();
  if (!isId(id) || (direction !== -1 && direction !== 1)) return { ok: false, error: "잘못된 요청이에요." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("banners").select("id").order("sort_order").order("id");
  if (error) return { ok: false, error: error.message };

  const ids = data.map((row) => row.id as number);
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= ids.length) return { ok: true }; // 맨 위/맨 아래면 그대로
  [ids[from], ids[to]] = [ids[to], ids[from]];

  // 배너는 많아야 몇 장이라 한 줄씩 저장해도 충분해요.
  for (const [index, bannerId] of ids.entries()) {
    const { error: updateError } = await supabase.from("banners").update({ sort_order: index }).eq("id", bannerId);
    if (updateError) return { ok: false, error: updateError.message };
  }

  revalidate();
  refresh();
  return { ok: true };
}

// Storage 파일 삭제. 실패해도 DB 작업은 끝났으니 기록만 남겨요.
async function removeFiles(supabase: Supabase, paths: string[]) {
  const valid = paths.filter((p) => PATH.test(p));
  if (valid.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(valid);
  if (error) console.error("[banners] 이미지 파일 삭제 실패:", valid, error.message);
}
