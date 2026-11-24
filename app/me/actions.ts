"use server";
// 내 정보 화면의 로그아웃 · 회원 탈퇴 (서버에서 실행)
import { getCurrentUser } from "@/lib/auth";
import { kakaoUserId, unlinkKakao } from "@/lib/kakao-unlink";
import { createClient } from "@/lib/supabase/server";

export type AccountResult = { ok: true } | { ok: false; message: string };

export async function signOutUser(): Promise<AccountResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) return { ok: false, message: "로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요" };
  return { ok: true };
}

// 회원 탈퇴
// 1) DB 함수 delete_my_account()가 "로그인한 본인 계정"만 지워요. (0013 마이그레이션)
//    계정이 지워지면 profiles · 찜 기록도 함께 지워져요.
// 2) 계정 삭제가 성공한 뒤에 카카오 연결을 끊어요. (lib/kakao-unlink.ts)
//    연결 끊기가 실패해도 탈퇴는 끝난 상태로 두고 기록만 남겨요.
//    (이용자가 카카오톡 설정에서 직접 끊을 수도 있다고 개인정보처리방침에 안내돼 있어요)
export async function deleteAccount(): Promise<AccountResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "로그인이 필요해요" };
  if (user.role === "admin") return { ok: false, message: "관리자 계정은 탈퇴할 수 없어요" };

  const supabase = await createClient();

  // 카카오 회원번호는 계정을 지우기 전에 읽어 둬야 해요.
  const { data } = await supabase.auth.getUser();
  const kakaoId = data.user ? kakaoUserId(data.user) : null;

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("[delete_my_account]", error.message);
    return { ok: false, message: "탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요" };
  }
  if (kakaoId) await unlinkKakao(kakaoId);
  // 계정은 이미 없어졌으니, 이 브라우저에 남은 로그인 쿠키만 지워요.
  await supabase.auth.signOut({ scope: "local" });
  return { ok: true };
}
