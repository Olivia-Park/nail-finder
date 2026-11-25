// 로그인 화면 (/login?next=돌아갈경로) · Figma SCREEN 13
// 바텀시트(SCREEN 12)를 띄울 수 없을 때 쓰는 전용 화면이에요.
// - 직접 주소로 들어오거나, 로그인이 필요한 화면(/saved · /me)에 로그인 없이 들어왔을 때
// - 카카오 로그인이 실패 · 취소되면 ?error=auth로 다시 이 화면에 와요.
// - 이미 로그인했으면 next로 바로 보내요.
// 관리자 로그인은 따로 /admin/login(이메일)을 써요.
import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SubHeader } from "@/components/site-header";
import { KakaoLoginButton } from "@/components/session/kakao-login-button";
import { TermsNotice } from "@/components/session/login-sheet";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = {
  title: "로그인",
  robots: { index: false, follow: false },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <SubHeader title="로그인" />
      <main className="flex flex-1 flex-col md:items-center md:justify-center md:py-16">
        <div className="flex flex-1 flex-col md:w-[400px] md:flex-none md:rounded-[20px] md:bg-elevated md:px-6 md:pt-12 md:pb-6">
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center md:px-0">
            {/* 로고: 라이트 모드는 검정 글자, 다크 모드는 흰 글자 */}
            <Image src="/brand/naily-wordmark-black.png" alt="Naily" width={232} height={96} className="h-11 w-auto dark:hidden" />
            <Image src="/brand/naily-wordmark-white.png" alt="" aria-hidden width={232} height={96} className="hidden h-11 w-auto dark:block" />
            <p className="mt-5 text-[22px] leading-8 font-bold tracking-[-0.01em]">
              네일샵에서 보여줄 디자인,
              <br />
              찜해 두고 바로 꺼내 보세요
            </p>
            <p className="mt-3 text-[15px] leading-[22px] text-fg-secondary">
              로그인하면 찜한 디자인을
              <br />
              휴대폰 · PC 어디서든 볼 수 있어요
            </p>
          </div>
          <div className="px-4 pt-4 pb-[calc(40px+env(safe-area-inset-bottom))] text-center md:px-0 md:pt-10 md:pb-0">
            {/* 주소의 next · error는 요청마다 달라서 Suspense 안에서 읽어요. */}
            <Suspense fallback={<KakaoLoginButton next="/" />}>
              <LoginAction searchParams={searchParams} />
            </Suspense>
            <TermsNotice className="mt-3.5" />
          </div>
        </div>
      </main>
    </>
  );
}

async function LoginAction({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getCurrentUser()) redirect(next);

  return (
    <>
      {params.error && (
        <p role="alert" className="mb-4 rounded-xl bg-danger/10 px-4 py-3 text-sm leading-5 text-danger">
          로그인을 완료하지 못했어요. 다시 시도해 주세요
        </p>
      )}
      <KakaoLoginButton next={next} />
    </>
  );
}
