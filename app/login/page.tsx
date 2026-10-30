// 관리자 로그인 페이지 (/login)
// 주소의 ?next=, ?error= 값은 요청마다 달라서 Suspense 안에서 읽어요.
// (cacheComponents가 켜져 있으면 요청마다 다른 값은 Suspense 안에서만 읽을 수 있어요.)
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-xl font-bold">관리자 로그인</h1>
      <p className="mt-1 mb-6 text-sm text-zinc-500">nail-finder 운영자 전용이에요.</p>
      <Suspense>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginContent({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/admin";
  const notAdmin = params.error === "not_admin";

  return (
    <>
      {notAdmin && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          로그인은 됐지만 관리자 권한이 없는 계정이에요.
        </p>
      )}
      <LoginForm next={next} />
    </>
  );
}
