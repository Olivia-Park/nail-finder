"use server";
// 찜하기 · 찜 해제 (서버에서 실행)
// 하트를 누르면 화면은 먼저 바뀌고(components/save-button.tsx), 이 함수가 뒤에서 DB에 저장해요.
// 실패하면 화면이 원래대로 돌아가요.
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type SaveResult = { ok: true } | { ok: false; reason: "login" | "invalid" | "failed" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setSaved(designId: string, on: boolean): Promise<SaveResult> {
  // 브라우저가 보낸 값은 믿지 않고 모양부터 확인해요.
  if (typeof designId !== "string" || !UUID.test(designId) || typeof on !== "boolean") {
    return { ok: false, reason: "invalid" };
  }
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "login" };

  const supabase = await createClient();
  // user_id는 브라우저가 아니라 로그인 정보에서 가져와요. RLS가 "본인 것만"을 한 번 더 확인해요.
  const { error } = on
    ? // 이미 찜한 상태에서 또 눌려도(연타 · 다른 기기) 에러 없이 넘어가요.
      await supabase.from("saves").upsert({ user_id: user.id, design_id: designId }, { onConflict: "user_id,design_id", ignoreDuplicates: true })
    : await supabase.from("saves").delete().eq("user_id", user.id).eq("design_id", designId);

  if (error) {
    console.error("[saves]", error.message);
    return { ok: false, reason: "failed" };
  }
  return { ok: true };
}
