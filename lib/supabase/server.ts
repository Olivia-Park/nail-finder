// 서버(Server Component, Server Action, Route Handler)에서
// "로그인한 사용자 기준"으로 DB에 접근할 때 쓰는 클라이언트예요.
// 예: 내가 찜한 디자인 목록, 관리자 승인 처리.
//
// 브라우저가 보낸 쿠키에서 로그인 정보를 읽기 때문에,
// 이 클라이언트를 쓰는 컴포넌트는 반드시 <Suspense> 안에 있어야 해요.
// (cacheComponents 설정이 켜져 있으면 Suspense 밖에서 cookies()를 읽을 때 에러가 나요.)
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

export async function createClient() {
  // connection(): "이 코드는 실제 요청이 들어온 뒤에만 실행해" 라는 표시예요.
  // Supabase는 로그인 토큰 만료를 확인할 때 현재 시간(Date.now())을 써요.
  // Next.js는 페이지를 미리 그려 둘 때(prerender) 현재 시간처럼 매번 달라지는 값을 쓰면
  // "Blocking Route / Date.now()" 오류를 내기 때문에, 먼저 요청 시점으로 넘겨 둬요.
  await connection();
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Component에서는 쿠키를 쓸 수 없어서 에러가 나는데, 무시해도 돼요.
            // 로그인 기능을 만들 때 proxy.ts에서 세션 갱신을 따로 처리할 거예요.
          }
        },
      },
    },
  );
}
