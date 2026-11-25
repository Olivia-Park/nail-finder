"use client";
// 공유 버튼 (아이콘) · 디자인 상세 하단
// 휴대폰에서는 기본 공유 창(카카오톡, 메시지 등을 고르는 창)을 띄우고,
// 공유 창을 지원하지 않는 PC 브라우저에서는 주소를 복사하고 "주소를 복사했어요" 토스트를 보여줘요.
import { Share } from "lucide-react";
import { siteToast } from "@/components/site-toast";

export function ShareButton({ title, className = "" }: { title: string; className?: string }) {
  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // 사용자가 공유 창을 닫은 경우예요. 아무것도 안 해도 돼요.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      siteToast("주소를 복사했어요");
    } catch {
      siteToast("주소를 복사하지 못했어요");
    }
  }

  return (
    <button type="button" onClick={handleShare} aria-label="공유하기" title="공유하기" className={className}>
      <Share size={22} strokeWidth={1.75} aria-hidden />
    </button>
  );
}
