// 카카오 연결 끊기 (회원 탈퇴할 때 · 서버 전용)
// 탈퇴하면 Naily 계정만 지우는 게 아니라, 카카오 쪽 "연결된 서비스" 목록에서도 Naily를 빼 줘요.
// 그래야 다시 가입할 때 동의 화면이 처음처럼 나오고, 카카오톡 설정에 Naily가 남지 않아요.
//
// 카카오 REST API: POST https://kapi.kakao.com/v1/user/unlink
//   헤더  Authorization: KakaoAK {어드민 키}
//   본문  target_id_type=user_id&target_id={카카오 회원번호}
//
// ⚠️ 어드민 키는 모든 회원의 연결을 끊을 수 있는 강한 키예요.
//    서버 환경변수 KAKAO_ADMIN_KEY에만 넣고, NEXT_PUBLIC_을 붙이거나 브라우저 코드에서 쓰면 안 돼요.
import "server-only";
import type { User } from "@supabase/supabase-js";

// Supabase 로그인 정보에서 카카오 회원번호를 찾아요. (카카오로 가입하지 않았으면 null)
export function kakaoUserId(user: User): string | null {
  const identity = user.identities?.find((i) => i.provider === "kakao");
  if (!identity) return null;
  const data = identity.identity_data ?? {};
  const id = data.provider_id ?? data.sub ?? identity.id;
  return id ? String(id) : null;
}

export type UnlinkResult = "ok" | "skipped" | "failed";

export async function unlinkKakao(kakaoId: string): Promise<UnlinkResult> {
  const adminKey = process.env.KAKAO_ADMIN_KEY;
  if (!adminKey) {
    console.warn("[kakao-unlink] KAKAO_ADMIN_KEY가 없어서 카카오 연결 끊기를 건너뛰었어요.");
    return "skipped";
  }
  if (!/^\d+$/.test(kakaoId)) return "failed";

  try {
    const res = await fetch("https://kapi.kakao.com/v1/user/unlink", {
      method: "POST",
      headers: {
        Authorization: `KakaoAK ${adminKey}`,
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
      },
      body: new URLSearchParams({ target_id_type: "user_id", target_id: kakaoId }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000), // 카카오가 느려도 탈퇴가 오래 멈추지 않게
    });
    if (res.ok) return "ok";
    // -101: 이미 연결이 끊긴 사용자 → 목적은 이미 달성됐으니 성공으로 봐요.
    const body = (await res.json().catch(() => ({}))) as { code?: number; msg?: string };
    if (body.code === -101) return "ok";
    console.error("[kakao-unlink] 실패", res.status, body.code, body.msg);
    return "failed";
  } catch (e) {
    console.error("[kakao-unlink] 요청 오류", e instanceof Error ? e.message : e);
    return "failed";
  }
}
