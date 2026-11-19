// proxy.ts(프로젝트 최상단)에서 부르는 함수예요.
// 모든 페이지 요청 "직전"에 실행돼서 두 가지 일을 해요.
//
// 1) 로그인 세션 갱신
//    Supabase 로그인 토큰은 1시간 정도면 만료돼요. 만료가 가까우면 여기서 새 토큰으로 바꿔
//    쿠키에 다시 써 줘요. Server Component는 쿠키를 쓸 수 없어서 이 일을 여기서 해야 해요.
//
// 2) /admin 1차 문지기
//    로그인하지 않은 사람이 /admin에 오면 관리자 로그인 페이지(/admin/login)로 돌려보내요.
//    "관리자인지"는 DB를 봐야 알 수 있어서, 그 검사는 app/admin/layout.tsx에서 한 번 더 해요.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_LOGIN_PATH, PATHNAME_HEADER } from "@/lib/admin-paths";

export async function updateSession(request: NextRequest) {
  // 관리자 레이아웃이 "지금 로그인 페이지인지" 알 수 있도록 현재 주소를 요청 헤더에 담아 넘겨요.
  // (레이아웃은 주소를 직접 알 수 없어요.) 브라우저가 같은 이름의 헤더를 보내도 여기서 항상 덮어써요.
  request.headers.set(PATHNAME_HEADER, request.nextUrl.pathname);
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // 새 토큰을 "요청"에도 넣어서, 이번 요청을 처리하는 페이지가 새 토큰을 보게 하고
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          // "응답"에도 넣어서, 브라우저가 새 토큰을 저장하게 해요.
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          // 로그인 쿠키가 담긴 응답은 CDN에 캐시되면 안 돼요. (다른 사람에게 내 세션이 갈 수 있음)
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // 이 호출이 토큰을 검증하고, 필요하면 갱신해요. 지우면 안 돼요.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims);

  const { pathname, search } = request.nextUrl;
  // 로그인 페이지 자체는 빼야 해요. (안 그러면 로그인 페이지 → 로그인 페이지로 무한 이동)
  if (!isLoggedIn && pathname.startsWith("/admin") && pathname !== ADMIN_LOGIN_PATH) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = ADMIN_LOGIN_PATH;
    loginUrl.search = `?next=${encodeURIComponent(pathname + search)}`;
    const redirect = NextResponse.redirect(loginUrl);
    // 갱신된 쿠키가 있다면 리다이렉트 응답에도 옮겨 담아요.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  return response;
}
