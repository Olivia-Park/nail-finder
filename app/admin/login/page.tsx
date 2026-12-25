// 관리자 로그인 (/admin/login)
// 관리자 레이아웃 안에 있지만, 레이아웃이 이 주소에서는 권한 검사 · 헤더 · 사이드바를 건너뛰어요.
// 주소의 ?next=, ?error= 값은 요청마다 달라서 Suspense 안에서 읽어요.
//
// 같은 주소에서 로그인 단계에 따라 다른 내용을 보여 줘요. (2026-12-24 2단계 인증 추가)
//   1단계 전          → 이메일 · 비밀번호
//   1단계 후 · 첫 등록 → 인증 앱 등록 (QR 코드 → 6자리 확인)
//   1단계 후 · 등록됨  → 6자리 숫자 입력
//   2단계까지 끝      → 레이아웃이 관리자 홈으로 보내요
import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Card } from "@/components/admin/ui";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";
import { AdminLoginForm } from "./login-form";
import { MfaSetup, MfaVerify } from "./mfa-steps";

export const metadata: Metadata = {
  title: "관리자 로그인",
  robots: { index: false, follow: false }, // 검색 결과에 나오지 않게
};

export default function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-16">
      <div className="w-full max-w-[440px]">
        <div className="mb-6 flex items-center justify-center gap-2">
          <Image src="/brand/naily-wordmark-black.png" alt="Naily" width={232} height={96} className="h-8 w-auto" preload />
          <span className="rounded-md bg-a-inverse px-2 py-0.5 text-xs leading-[18px] font-bold text-a-fg-inverse">관리자</span>
        </div>
        <Card>
          <Suspense>
            <LoginContent searchParams={searchParams} />
          </Suspense>
        </Card>
      </div>
    </main>
  );
}

async function LoginContent({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNext(params.next, "/admin");
  const user = await getCurrentUser();

  // 비밀번호는 통과한 관리자 → 2단계 인증
  if (user?.role === "admin" && user.aal !== "aal2") {
    const supabase = await createClient();
    const { data } = await supabase.auth.mfa.listFactors();
    const hasFactor = (data?.totp.length ?? 0) > 0;
    return hasFactor ? <MfaVerify next={next} /> : <MfaSetup next={next} />;
  }

  // 로그인은 됐지만 관리자가 아닌 계정 (예: 카카오 회원)
  const notAdmin = params.error === "not_admin" || (user !== null && user.role !== "admin");

  return (
    <>
      <h1 className="text-2xl leading-8 font-bold">관리자 로그인</h1>
      <p className="mt-1 mb-7 text-sm leading-5 text-a-fg-tertiary">Naily 운영자 전용이에요.</p>
      {notAdmin && (
        <p className="mb-4 rounded-lg border border-a-warning-line bg-a-warning-bg px-3.5 py-2.5 text-sm leading-[22px] text-a-fg">
          로그인은 됐지만 관리자 권한이 없는 계정이에요.
        </p>
      )}
      <AdminLoginForm next={next} />
    </>
  );
}
