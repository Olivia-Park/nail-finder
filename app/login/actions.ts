"use server";
// 'use server' = 이 파일의 함수는 브라우저가 아니라 "서버에서만" 실행돼요.
// 폼을 제출하면 브라우저가 서버에 요청을 보내고, 서버가 이 함수를 실행해요. (Server Action)
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error: string | null };

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "이메일과 비밀번호를 입력해 주세요." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // 어떤 게 틀렸는지(이메일? 비밀번호?) 알려주지 않는 게 보안상 좋아요.
    return { error: "이메일 또는 비밀번호가 올바르지 않아요." };
  }

  // 로그인 후 돌아갈 주소. 우리 사이트 안의 경로만 허용해요. (lib/safe-next.ts 공용 검사)
  const next = safeNext(formData.get("next"), "/admin");

  // 비밀번호는 1단계일 뿐이에요. 2단계 인증(OTP)을 아직 안 했으면
  // 로그인 화면으로 다시 보내서 OTP 입력(또는 첫 등록) 단계를 보여 줘요.
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") {
    redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  }
  redirect(next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
