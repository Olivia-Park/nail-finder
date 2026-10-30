// Next.js 16에서는 예전 middleware.ts가 proxy.ts로 이름이 바뀌었어요.
// 페이지가 그려지기 전에 실행되는 "관문"이에요. 실제 로직은 lib/supabase/proxy.ts에 있어요.
import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // 정적 파일(JS/CSS), 이미지 최적화, 파비콘, 이미지 파일에는 실행하지 않아요.
    // 이런 요청까지 로그인 검사를 하면 느려지기만 해요.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
