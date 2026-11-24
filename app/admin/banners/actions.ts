"use server";
// 롤링 배너 서버 액션 (등록 · 수정 · 삭제 · 노출 전환 · 순서 변경)
// 이미지 파일은 브라우저가 Storage(banners/ 폴더)에 직접 올리고, 여기서는 경로와 글자만 받아요.
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { MAX_ACTIVE_BANNERS as MAX_ACTIVE } from "@/lib/banner-rules";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "design-images";
const PATH = /^banners\/\d{4}\/\d{2}\/[\w-]+\.(webp|jpg)$/;

export type BannerFields = { title: string; linkUrl: string; isActive: boolean };
export type BannerImage = { path: string; width: number; height: number };

// notice: 저장은 됐지만 알려줄 것이 있을 때 (예: 노출 3장이 꽉 차서 꺼진 상태로 저장)
type Result = { ok: true; notice?: string } | { ok: false; error: string };
type Supabase = Awaited<ReturnType<typeof createClient>>;

const isId = (id: number) => Number.isSafeInteger(id) && id > 0;
const LIMIT_MESSAGE = `노출할 수 있는 배너는 최대 ${MAX_ACTIVE}개예요. 다른 배너의 노출을 먼저 꺼 주세요`;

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

function validImage(image: BannerImage | undefined) {
  return Boolean(image && PATH.test(image.path) && Number.isInteger(image.width) && Number.isInteger(image.height) && image.width > 0 && image.height > 0);
}

// DB 트리거가 보낸 "최대 3장" 오류인지
const isLimitError = (message: string) => message.includes("최대 3장");

async function activeCount(supabase: Supabase, exceptId?: number) {
  let q = supabase.from("banners").select("id", { count: "exact", head: true }).eq("is_active", true);
  if (exceptId) q = q.neq("id", exceptId);
  const { count } = await q;
  return count ?? 0;
}

// 사용자 홈 배너 캐시 갱신
function revalidate() {
  updateTag("banners");
}

export async function createBanner(input: BannerFields & { image: BannerImage }): Promise<Result> {
  await requireAdmin();
  const checked = validate(input);
  if (!checked.ok) return checked;
  if (!validImage(input.image)) return { ok: false, error: "이미지 정보가 올바르지 않아요." };

  const supabase = await createClient();
  // 이미 3장이 노출 중이면, 새 배너는 꺼진 상태로 저장하고 안내해요. (Figma ADMIN 06)
  let notice: string | undefined;
  if (checked.row.is_active && (await activeCount(supabase)) >= MAX_ACTIVE) {
    checked.row.is_active = false;
    notice = `노출 중인 배너가 이미 ${MAX_ACTIVE}개라서 꺼진 상태로 저장했어요`;
  }

  // 새 배너는 맨 뒤 순서로 넣어요.
  const { data: last } = await supabase.from("banners").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const sortOrder = ((last?.[0]?.sort_order as number | undefined) ?? -1) + 1;

  const { error } = await supabase.from("banners").insert({
    ...checked.row,
    image_path: input.image.path,
    image_width: input.image.width,
    image_height: input.image.height,
    sort_order: sortOrder,
  });
  if (error) return { ok: false, error: isLimitError(error.message) ? LIMIT_MESSAGE : `저장에 실패했어요: ${error.message}` };

  revalidate();
  return { ok: true, notice };
}

export async function updateBanner(id: number, input: BannerFields & { image?: BannerImage }): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 배너예요." };
  const checked = validate(input);
  if (!checked.ok) return checked;
  if (input.image !== undefined && !validImage(input.image)) return { ok: false, error: "이미지 정보가 올바르지 않아요." };

  const supabase = await createClient();
  // 이미지를 바꾸면 예전 파일을 지워야 해서, 바꾸기 전 경로를 먼저 읽어 둬요.
  const { data: before } = await supabase.from("banners").select("image_path").eq("id", id).maybeSingle();

  const row: Record<string, unknown> = { ...checked.row };
  if (input.image) {
    row.image_path = input.image.path;
    row.image_width = input.image.width;
    row.image_height = input.image.height;
  }

  const { data, error } = await supabase.from("banners").update(row).eq("id", id).select("id");
  if (error) return { ok: false, error: isLimitError(error.message) ? LIMIT_MESSAGE : `저장에 실패했어요: ${error.message}` };
  if (!data || data.length === 0) return { ok: false, error: "배너가 없거나 권한이 없어요." };

  if (input.image && before && before.image_path !== input.image.path) await removeFiles(supabase, [before.image_path as string]);

  revalidate();
  refresh();
  return { ok: true };
}

export async function deleteBanner(id: number): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 배너예요." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("banners").delete().eq("id", id).select("image_path");
  if (error) return { ok: false, error: `삭제에 실패했어요: ${error.message}` };
  if (!data || data.length === 0) return { ok: false, error: "배너가 없거나 권한이 없어요." };

  await removeFiles(supabase, [data[0].image_path as string]);

  revalidate();
  refresh();
  return { ok: true };
}

// 노출 스위치: 바꾸는 즉시 저장. 4번째를 켜려고 하면 DB가 막고, 안내 문구를 돌려줘요.
export async function setBannerActive(id: number, isActive: boolean): Promise<Result> {
  await requireAdmin();
  if (!isId(id)) return { ok: false, error: "잘못된 배너예요." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("banners").update({ is_active: Boolean(isActive) }).eq("id", id).select("id");
  if (error) return { ok: false, error: isLimitError(error.message) ? LIMIT_MESSAGE : error.message };
  if (!data || data.length === 0) return { ok: false, error: "배너가 없거나 권한이 없어요." };

  revalidate();
  refresh();
  return { ok: true };
}

// 순서 바꾸기: 화면의 순서(배너 번호 목록) 그대로 0, 1, 2… 를 매겨요.
export async function reorderBanners(ids: number[]): Promise<Result> {
  await requireAdmin();
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 100 || !ids.every(isId) || new Set(ids).size !== ids.length) {
    return { ok: false, error: "잘못된 요청이에요." };
  }

  const supabase = await createClient();
  // 배너는 많아야 수십 장이라 한 줄씩 저장해도 충분해요.
  for (const [index, id] of ids.entries()) {
    const { error } = await supabase.from("banners").update({ sort_order: index }).eq("id", id);
    if (error) return { ok: false, error: `순서를 바꾸지 못했어요: ${error.message}` };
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
