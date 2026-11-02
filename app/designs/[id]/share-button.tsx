"use client";
// 공유 버튼.
// 휴대폰에서는 기본 공유 창(카카오톡, 메시지 등을 고르는 창)을 띄우고,
// 공유 창을 지원하지 않는 PC 브라우저에서는 주소를 복사해요.
import { useState } from "react";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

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
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="flex-1 rounded-xl border border-zinc-300 px-4 py-3 text-sm font-medium dark:border-zinc-700"
    >
      {copied ? "주소를 복사했어요" : "공유하기"}
    </button>
  );
}
