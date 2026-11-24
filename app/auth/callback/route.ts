// 카카오 로그인 후 돌아오는 주소 (/auth/callback?code=...&next=/원래화면)
//
// 순서: [카카오 로그인] 버튼 → 카카오 동의 화면 → Supabase → 여기
// 주소의 code(1회용 교환권)를 로그인 세션으로 바꾸면 로그인 쿠키가 저장되고, 원래 보던 화면(next)으로 보내요.
// 처음 로그인한 사람이면 이 순간 Supabase에 회원이 생기고, DB 트리거가 profiles를 만들어요. (= 회원가입)
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  // 사용자가 카카오 동의 화면에서 [취소]했거나, 교환권이 만료된 경우
  const login = new URL("/login", origin);
  login.searchParams.set("error", "auth");
  login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}
