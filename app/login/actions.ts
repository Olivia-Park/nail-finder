"use server";
// 'use server' = 이 파일의 함수는 브라우저가 아니라 "서버에서만" 실행돼요.
// 폼을 제출하면 브라우저가 서버에 요청을 보내고, 서버가 이 함수를 실행해요. (Server Action)
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error: string | null };

// 로그인 후 돌아갈 주소. 우리 사이트 안의 경로만 허용해요.
// (next=https://나쁜사이트.com 같은 값으로 다른 사이트에 보내는 공격을 막기 위해)
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/admin";
}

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

  // 성공하면 로그인 쿠키가 응답에 담기고, 원래 가려던 페이지로 이동해요.
  redirect(safeNext(formData.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
