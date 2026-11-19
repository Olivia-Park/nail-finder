// 예전 관리자 로그인 주소(/login) → 새 주소(/admin/login)로 보내요.
// /login은 나중에 사용자용 카카오 로그인 화면으로 쓸 예정이에요.
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default function LegacyLoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense>
      <Redirect searchParams={searchParams} />
    </Suspense>
  );
}

async function Redirect({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }): Promise<never> {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (typeof params.next === "string") query.set("next", params.next);
  if (typeof params.error === "string") query.set("error", params.error);
  const qs = query.toString();
  return redirect(`/admin/login${qs ? `?${qs}` : ""}`);
}
