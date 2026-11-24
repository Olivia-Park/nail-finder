"use client";
// 로그아웃 버튼 · 회원 탈퇴 버튼(+ 확인 팝업) · Figma SCREEN 16
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { siteToast } from "@/components/site-toast";
import { useModal } from "@/components/use-modal";
import { session, useSession } from "@/lib/session-store";
import { deleteAccount, signOutUser } from "./actions";

// 로그아웃: 확인 없이 바로 → 홈 + "로그아웃했어요"
export function LogoutButton({ className }: { className: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={className}
      onClick={() =>
        start(async () => {
          const result = await signOutUser();
          if (!result.ok) return siteToast(result.message);
          session.clear();
          router.replace("/");
          router.refresh(); // 로그인 정보를 다시 읽어 메뉴 · 하트를 로그아웃 상태로
          siteToast("로그아웃했어요");
        })
      }
    >
      {pending ? "로그아웃 중…" : "로그아웃"}
    </button>
  );
}

export function WithdrawButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-[13px] leading-5 text-fg-tertiary underline underline-offset-2 hover:text-fg-secondary"
      >
        회원 탈퇴
      </button>
      {open && <WithdrawDialog onClose={() => setOpen(false)} />}
    </>
  );
}

// 탈퇴 확인 팝업: 무엇이 사라지는지(찜 개수) 구체적으로 알려 줘요.
function WithdrawDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const savedCount = useSession((s) => s.saved.size);
  const [pending, start] = useTransition();
  useModal(ref, () => !pending && onClose());

  function withdraw() {
    start(async () => {
      const result = await deleteAccount();
      if (!result.ok) {
        siteToast(result.message);
        return;
      }
      session.clear();
      router.replace("/");
      router.refresh();
      siteToast("탈퇴가 완료됐어요");
    });
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6" role="alertdialog" aria-modal="true" aria-labelledby="withdraw-title" aria-describedby="withdraw-desc">
      <button type="button" aria-label="닫기" tabIndex={-1} onClick={() => !pending && onClose()} className="absolute inset-0 animate-fade-in bg-dim" />
      <div ref={ref} className="relative w-full max-w-[320px] animate-pop-in rounded-[20px] bg-elevated px-5 pt-7 pb-5">
        <h2 id="withdraw-title" className="text-[19px] leading-7 font-bold">
          정말 탈퇴할까요?
        </h2>
        <p id="withdraw-desc" className="mt-2 text-[15px] leading-[22px] text-fg-secondary">
          {savedCount > 0 ? `찜한 디자인 ${savedCount}개와 ` : ""}회원 정보가 바로 삭제되고, 되돌릴 수 없어요. 같은 카카오 계정으로 다시 가입할 수는 있어요.
        </p>
        <div className="mt-6 flex gap-2">
          {/* 실수 방지: 처음 포커스는 [취소]에 가요. */}
          <button type="button" onClick={onClose} disabled={pending} className="h-12 flex-1 rounded-xl bg-muted text-base leading-6 font-bold">
            취소
          </button>
          <button type="button" onClick={withdraw} disabled={pending} aria-busy={pending} className="h-12 flex-1 rounded-xl bg-danger text-base leading-6 font-bold text-white disabled:opacity-60">
            {pending ? "탈퇴 중…" : "탈퇴하기"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
