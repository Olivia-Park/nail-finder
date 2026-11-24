"use client";
// 카카오 로그인 버튼 (Figma Components: KakaoLoginButton)
// 카카오 로그인 디자인 가이드를 따라요:
//   컨테이너 #FEE500 · 말풍선 심볼 #000000 · 레이블 "카카오 로그인" 검정 85% · 모서리 12
//   심볼을 빼거나 색을 바꾸면 안 돼요. (https://developers.kakao.com/docs/latest/ko/kakaologin/design-guide)
//
// 누르면 카카오 동의 화면으로 이동했다가 /auth/callback을 거쳐 next(원래 보던 화면)로 돌아와요.
import { useState } from "react";
import { siteToast } from "@/components/site-toast";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/client";

type Props = {
  next: string;
  size?: "l" | "m"; // l: 높이 52 (로그인 시트 · 화면) / m: 48 (메뉴)
  className?: string;
};

export function KakaoLoginButton({ next, size = "l", className = "" }: Props) {
  const [pending, setPending] = useState(false);

  async function login() {
    setPending(true);
    const supabase = createClient();
    const redirectTo = new URL("/auth/callback", window.location.origin);
    redirectTo.searchParams.set("next", safeNext(next));
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "kakao",
      options: { redirectTo: redirectTo.toString() },
    });
    // 성공하면 브라우저가 카카오로 이동하니 여기서 할 일은 없어요.
    if (error) {
      setPending(false);
      siteToast("카카오 로그인을 시작하지 못했어요. 잠시 후 다시 시도해 주세요");
    }
  }

  return (
    <button
      type="button"
      onClick={login}
      disabled={pending}
      aria-busy={pending}
      className={`flex w-full items-center justify-center gap-2 rounded-xl bg-kakao px-4 text-base leading-6 font-bold text-black/85 transition-[filter] hover:brightness-95 disabled:cursor-wait ${
        size === "l" ? "h-[52px]" : "h-12"
      } ${className}`}
    >
      <KakaoSymbol />
      {pending ? "카카오로 이동 중…" : "카카오 로그인"}
    </button>
  );
}

// 카카오 말풍선 심볼 (카카오 디벨로퍼스 리소스와 같은 모양)
function KakaoSymbol() {
  return (
    <svg width="20" height="20" viewBox="0 0 18 18" aria-hidden className="shrink-0">
      <path
        fill="#000000"
        d="M9 1.5C4.58 1.5 1 4.29 1 7.71c0 2.2 1.47 4.13 3.68 5.23l-.94 3.46c-.08.3.26.54.52.37l4.13-2.73c.2.02.4.03.61.03 4.42 0 8-2.79 8-6.21S13.42 1.5 9 1.5Z"
      />
    </svg>
  );
}
