// 로그인·권한 확인을 한 곳에 모아둔 파일이에요. (Next.js 문서에서 말하는 Data Access Layer)
// 페이지마다 따로 검사하면 빠뜨리기 쉬워서, 여기 함수만 부르게 해요.
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | null;
  nickname: string | null;
  avatarUrl: string | null; // 카카오 프로필 사진 (없으면 null)
  role: "user" | "nailist" | "admin";
  // 로그인 단계. aal1 = 비밀번호(또는 카카오)만 통과, aal2 = 2단계 인증(OTP)까지 통과
  aal: "aal1" | "aal2";
};

// 현재 로그인한 사용자. 로그인 안 했으면 null.
// cache(): 한 번의 요청 안에서 여러 컴포넌트가 불러도 DB 조회는 한 번만 해요.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();

  // getClaims(): 쿠키의 로그인 토큰이 진짜인지 "서명"을 검증해요.
  // (getSession()은 검증 없이 쿠키 내용을 그대로 믿어서 서버에서 쓰면 안 돼요.)
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  // 역할(role)은 DB의 profiles에 있어요. RLS 덕분에 내 행만 읽을 수 있어요.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, nickname, avatar_url")
    .eq("id", claims.sub)
    .single();

  return {
    id: claims.sub,
    email: (claims.email as string | undefined) ?? null,
    nickname: (profile?.nickname as string | null | undefined) ?? null,
    avatarUrl: (profile?.avatar_url as string | null | undefined) ?? null,
    role: (profile?.role as CurrentUser["role"]) ?? "user",
    aal: claims.aal === "aal2" ? "aal2" : "aal1",
  };
});

// 로그인한 사용자만 볼 수 있는 화면(/saved, /me)에서 써요.
// 로그인 전이면 로그인 화면으로 보내고, 로그인이 끝나면 next(지금 화면)로 돌아와요.
export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

// 관리자가 아니면 이 아래 코드는 실행되지 않아요.
// 관리자라도 2단계 인증(OTP)을 아직 안 했으면 로그인 화면으로 보내요.
// (로그인 화면이 이 상태를 보고 OTP 입력 · 등록 단계를 보여 줘요)
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "admin") redirect("/admin/login?error=not_admin");
  if (user.aal !== "aal2") redirect("/admin/login");
  return user;
}
