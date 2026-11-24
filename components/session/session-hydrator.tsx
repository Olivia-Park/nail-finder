"use client";
// 서버가 보내 준 로그인 정보를 브라우저 저장소에 넣어요. (화면에는 아무것도 안 그림)
//
// + "찜 이어하기": 로그인 전에 하트를 눌렀다면 주소에 ?save=디자인ID가 붙어서 돌아와요.
//   로그인이 확인되면 그 디자인을 자동으로 찜하고, 주소에서 save를 지워요.
import { useEffect } from "react";
import { setSaved } from "@/app/saved/actions";
import { siteToast } from "@/components/site-toast";
import { session, type SessionUser } from "@/lib/session-store";

export function SessionHydrator({ user, savedIds }: { user: SessionUser | null; savedIds: string[] }) {
  // 배열은 그릴 때마다 새로 만들어져서, 내용이 같으면 다시 넣지 않도록 문자열로 비교해요.
  const key = JSON.stringify([user, savedIds]);

  useEffect(() => {
    session.hydrate(user, savedIds);
    if (user) resumeSave(savedIds);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

async function resumeSave(savedIds: string[]) {
  const url = new URL(window.location.href);
  const designId = url.searchParams.get("save");
  if (!designId) return;

  // 새로고침해도 다시 실행되지 않게 주소부터 정리해요. (뒤로가기 기록은 쌓지 않음)
  url.searchParams.delete("save");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);

  if (savedIds.includes(designId)) return; // 이미 찜한 디자인
  session.setSaved(designId, true);
  const result = await setSaved(designId, true);
  if (result.ok) siteToast("찜했어요", { label: "찜한 디자인 보기", href: "/saved" });
  else session.setSaved(designId, false);
}
