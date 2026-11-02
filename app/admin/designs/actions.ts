"use server";
// 디자인 리스트·수정 화면의 서버 액션 (상태 변경, 수정, 삭제)
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isDesignStatus, type DesignStatus } from "@/lib/design-status";
import { validateDesignFields, type DesignFieldsInput } from "./validation";

const BUCKET = "design-images";

export type ActionResult = { ok: true } | { ok: false; error: string };

// 공개 ↔ 숨김 같은 빠른 상태 변경
export async function setDesignStatus(id: string, status: DesignStatus): Promise<ActionResult> {
  await requireAdmin();
  if (!isDesignStatus(status)) return { ok: false, error: "상태 값이 올바르지 않아요." };

  const supabase = await createClient();
  const { error } = await supabase.from("designs").update({ status }).eq("id", id);
  if (error) return { ok: false, error: `상태를 바꾸지 못했어요: ${error.message}` };

  updateTag("designs"); // 사용자 홈 화면 캐시 갱신
  refresh(); // 지금 보고 있는 관리자 화면을 새 데이터로 다시 그리기
  return { ok: true };
}

export async function updateDesign(id: string, input: DesignFieldsInput): Promise<ActionResult> {
  await requireAdmin();

  const checked = validateDesignFields(input);
  if (!checked.ok) return checked;

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_design", { p_id: id, ...checked.params });
  if (error) return { ok: false, error: `저장하지 못했어요: ${error.message}` };

  updateTag("designs");
  refresh();
  return { ok: true };
}

// 완전 삭제: DB 행 + Storage 이미지 파일
export async function deleteDesign(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();

  // 1) 지우기 전에 이미지 파일 경로를 먼저 챙겨 둬요. (행을 지우면 경로 정보도 사라지니까)
  const { data: images, error: readError } = await supabase
    .from("design_images")
    .select("storage_path")
    .eq("design_id", id);
  if (readError) return { ok: false, error: `삭제 준비 중 오류: ${readError.message}` };

  // 2) DB에서 삭제. 이미지·태그 연결은 on delete cascade로 함께 지워져요.
  //    .select()를 붙이면 실제로 지워진 행이 돌아와서, 권한 문제로 "조용히 0건 삭제"된 경우를 잡아낼 수 있어요.
  const { data: deleted, error: deleteError } = await supabase.from("designs").delete().eq("id", id).select("id");
  if (deleteError) return { ok: false, error: `삭제하지 못했어요: ${deleteError.message}` };
  if (!deleted || deleted.length === 0) return { ok: false, error: "삭제할 디자인이 없거나 권한이 없어요." };

  // 3) Storage 파일 삭제. DB를 먼저 지우는 이유: 파일 삭제가 실패해도 사용자 화면엔 영향이 없고
  //    (쓰레기 파일만 남음), 반대로 하면 "이미지가 깨진 디자인"이 보일 수 있어요.
  const paths = (images ?? []).map((img) => img.storage_path);
  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage.from(BUCKET).remove(paths);
    if (storageError) console.error("[deleteDesign] 이미지 파일 삭제 실패:", paths, storageError.message);
  }

  updateTag("designs");
  refresh();
  return { ok: true };
}
