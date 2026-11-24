// 로그인 상태 · 찜 목록을 서버에서 읽어 브라우저 저장소(lib/session-store.ts)에 넘겨요.
// 루트 레이아웃에 <Suspense>로 감싸서 한 번만 둬요. 화면에는 아무것도 그리지 않아요.
//
// 페이지 본문(캐시된 카드 목록 등)은 이걸 기다리지 않고 먼저 보이고,
// 로그인 정보가 도착하면 하트 색 · 메뉴 프로필만 이어서 채워져요.
import { getCurrentUser } from "@/lib/auth";
import { getMySavedIds } from "@/lib/data/saves";
import { SessionHydrator } from "./session-hydrator";

export async function SessionBootstrap() {
  const user = await getCurrentUser();
  const savedIds = user ? await getMySavedIds() : [];
  return (
    <SessionHydrator
      user={
        user && {
          id: user.id,
          nickname: user.nickname,
          avatarUrl: user.avatarUrl,
          email: user.email,
          isAdmin: user.role === "admin",
        }
      }
      savedIds={savedIds}
    />
  );
}
