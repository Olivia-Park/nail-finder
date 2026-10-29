// 로그인과 상관없는 "공개 데이터"를 읽을 때 쓰는 Supabase 클라이언트예요.
// 예: 태그 목록, 승인된 디자인 목록.
//
// 쿠키(로그인 정보)를 전혀 읽지 않기 때문에 Next.js의 'use cache'와 함께 쓸 수 있어요.
// 즉, 결과를 서버에 캐시해 두고 여러 사용자에게 빠르게 보여줄 수 있어요.
import { createClient } from "@supabase/supabase-js";

export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        persistSession: false, // 로그인 세션을 저장하지 않음
        autoRefreshToken: false, // 토큰 자동 갱신도 필요 없음
      },
    },
  );
}
