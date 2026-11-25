"use client";
// 사진 왼쪽 위 뒤로가기 버튼 (가오픈 피드백 · 2026-11-25)
// - 사이트 안에서 들어왔으면 이전 화면으로 (홈의 스크롤 · 필터 상태가 그대로 남아요)
// - 공유 링크로 바로 들어와서 이전 화면이 없으면 홈으로
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function BackButton({ className = "" }: { className?: string }) {
  const router = useRouter();

  function back() {
    const fromThisSite = document.referrer && new URL(document.referrer).origin === window.location.origin;
    if (fromThisSite && window.history.length > 1) router.back();
    else router.push("/");
  }

  return (
    <button
      type="button"
      onClick={back}
      aria-label="뒤로 가기"
      // 사진 위에 올라가서, 라이트 · 다크 모드 모두 반투명 검정 바탕 + 흰 화살표
      className={`flex size-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-[2px] transition-colors hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-white ${className}`}
    >
      <ArrowLeft size={22} strokeWidth={2} aria-hidden />
    </button>
  );
}
