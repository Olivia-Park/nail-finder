// 브라우저(Client Component, 파일 맨 위에 'use client'가 있는 파일)에서 쓰는 클라이언트예요.
// 예: 카카오 로그인 버튼, 찜 버튼처럼 사용자가 누르는 동작.
//
// 로그인 정보는 쿠키에 저장돼서, 서버 클라이언트(server.ts)와 같은 로그인 상태를 공유해요.
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
