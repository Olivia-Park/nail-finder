"use client";
// 로그인 바텀시트 (Figma SCREEN 12)
// 찜(하트) · 메뉴의 [찜한 디자인] · 메뉴의 [카카오 로그인]을 로그인 없이 누르면 지금 화면 위로 올라와요.
// 모바일: 아래에서 올라오는 시트 / PC(768~): 화면 가운데 너비 400 팝업
// 루트 레이아웃에 한 번만 두고, lib/session-store.ts의 session.openLogin()으로 열어요.
import Link from "next/link";
import { useRef } from "react";
import { createPortal } from "react-dom";
import { useModal } from "@/components/use-modal";
import { session, useSession, type LoginReason } from "@/lib/session-store";
import { KakaoLoginButton } from "./kakao-login-button";

const TITLES: Record<LoginReason, string> = {
  save: "찜하려면 로그인이 필요해요",
  saved: "찜하려면 로그인이 필요해요",
  menu: "Naily에 로그인",
};

export function LoginSheet() {
  const login = useSession((s) => s.login);
  if (!login) return null;
  return createPortal(<Sheet reason={login.reason} next={login.next} />, document.body);
}

function Sheet({ reason, next }: { reason: LoginReason; next: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragStartY = useRef<number | null>(null);
  const close = () => session.closeLogin();
  useModal(ref, close);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="login-title">
      <button type="button" aria-label="닫기" tabIndex={-1} onClick={close} className="absolute inset-0 animate-fade-in bg-dim" />
      <div
        ref={ref}
        className="absolute inset-x-0 bottom-0 flex animate-slide-up flex-col items-center rounded-t-[20px] bg-elevated px-4 pt-3 pb-[calc(34px+env(safe-area-inset-bottom))] text-center md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-[400px] md:-translate-x-1/2 md:-translate-y-1/2 md:animate-pop-in md:rounded-[20px] md:px-6 md:pt-8 md:pb-6"
        onTouchStart={(e) => (dragStartY.current = e.touches[0].clientY)}
        onTouchEnd={(e) => {
          if (dragStartY.current !== null && e.changedTouches[0].clientY - dragStartY.current > 60) close();
          dragStartY.current = null;
        }}
      >
        <div className="h-[5px] w-9 rounded-[3px] bg-muted md:hidden" aria-hidden />
        <h2 id="login-title" className="mt-7 text-xl leading-7 font-bold tracking-[-0.01em] md:mt-0">
          {TITLES[reason]}
        </h2>
        <p className="mt-2 text-[15px] leading-[22px] text-fg-secondary">
          마음에 드는 디자인을 찜해 두고
          <br />
          네일샵에서 바로 꺼내 보세요
        </p>
        <KakaoLoginButton next={next} className="mt-7" />
        <TermsNotice onNavigate={close} className="mt-3.5" />
        <button type="button" onClick={close} className="mt-1.5 px-4 py-3 text-sm leading-5 font-medium text-fg-secondary hover:text-fg">
          나중에 할게요
        </button>
      </div>
    </div>
  );
}

// "시작하면 이용약관과 개인정보처리방침에 동의하게 돼요" (로그인 시트 · 로그인 화면 공통)
export function TermsNotice({ onNavigate, className = "" }: { onNavigate?: () => void; className?: string }) {
  const link = "text-fg-secondary underline underline-offset-2 hover:text-fg";
  return (
    <p className={`text-[13px] leading-5 text-fg-tertiary ${className}`}>
      시작하면{" "}
      <Link href="/terms" onClick={onNavigate} className={link}>
        이용약관
      </Link>
      과{" "}
      <Link href="/privacy" onClick={onNavigate} className={link}>
        개인정보처리방침
      </Link>
      에 동의하게 돼요
    </p>
  );
}
