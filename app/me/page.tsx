// 내 정보 (/me) · Figma SCREEN 16
// 프로필(카카오 사진 · 닉네임 · 이메일) + 메뉴 + 로그아웃 + 맨 아래 작은 "회원 탈퇴"
// 로그인 전이면 /login?next=/me 로 보내요.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { ArrowUpRight, ChevronRight, ICON } from "@/components/icons";
import { SubHeader } from "@/components/site-header";
import { requireUser } from "@/lib/auth";
import { maskEmail } from "@/lib/mask";
import { SITE } from "@/lib/site";
import { LogoutButton, WithdrawButton } from "./account-buttons";

export const metadata: Metadata = {
  title: "내 정보",
  robots: { index: false, follow: false },
};

export default function MePage() {
  return (
    <>
      <SubHeader title="내 정보" narrow />
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col">
        <Suspense fallback={<div className="h-[104px] animate-pulse" />}>
          <MeContent />
        </Suspense>
      </main>
    </>
  );
}

const row = "flex h-14 items-center px-5 text-base leading-6 font-medium hover:bg-white/[0.03]";

async function MeContent() {
  const user = await requireUser("/me");

  return (
    <>
      <section className="flex items-center gap-4 px-5 pt-3 pb-7" aria-label="프로필">
        <Avatar url={user.avatarUrl} size={64} />
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="truncate text-xl leading-7 font-bold">{user.nickname ?? "회원"} 님</p>
          {user.email && <p className="truncate text-sm leading-5 text-fg-tertiary">{maskEmail(user.email)}</p>}
          {user.role !== "admin" && (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-kakao py-[3px] pr-2 pl-1.5 text-xs leading-4 font-medium text-kakao-label">
              <svg width="12" height="12" viewBox="0 0 18 18" aria-hidden>
                <path
                  fill="#000000"
                  d="M9 1.5C4.58 1.5 1 4.29 1 7.71c0 2.2 1.47 4.13 3.68 5.23l-.94 3.46c-.08.3.26.54.52.37l4.13-2.73c.2.02.4.03.61.03 4.42 0 8-2.79 8-6.21S13.42 1.5 9 1.5Z"
                />
              </svg>
              카카오 연결
            </span>
          )}
        </div>
      </section>

      <div className="h-2 bg-surface md:rounded" aria-hidden />
      <nav aria-label="내 정보 메뉴">
        <Link href="/saved" className={row}>
          찜한 디자인 <ChevronRight size={18} {...ICON} className="ml-auto text-fg-tertiary" />
        </Link>
        <Link href="/terms" className={row}>
          이용약관 <ChevronRight size={18} {...ICON} className="ml-auto text-fg-tertiary" />
        </Link>
        <Link href="/privacy" className={row}>
          개인정보처리방침 <ChevronRight size={18} {...ICON} className="ml-auto text-fg-tertiary" />
        </Link>
        <a href={SITE.kakaoChatUrl} target="_blank" rel="noopener noreferrer" className={row}>
          제휴 · 문의하기 <ArrowUpRight size={16} {...ICON} className="ml-auto text-fg-tertiary" />
        </a>
      </nav>
      <div className="h-2 bg-surface md:rounded" aria-hidden />
      <LogoutButton className={`${row} w-full text-left`} />

      <div className="flex-1" />
      {/* 실수로 누르지 않도록 맨 아래에 작게 둬요. 관리자 계정은 탈퇴할 수 없어서 숨겨요. */}
      {user.role !== "admin" && (
        <div className="px-5 pt-10 pb-[calc(40px+env(safe-area-inset-bottom))]">
          <WithdrawButton />
        </div>
      )}
    </>
  );
}
