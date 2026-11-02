// /admin 아래 모든 페이지가 공유하는 레이아웃이에요.
// 여기서 "관리자인지"를 검사하기 때문에, /admin 아래에 페이지를 새로 만들어도
// 검사를 따로 넣을 필요가 없어요.
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { signOut } from "@/app/login/actions";
import { AdminNav } from "./admin-nav";

// 관리자 화면은 로그인 확인이 끝나야 보여줄 수 있어서 "즉시 표시"를 기대하지 않아요.
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <header className="mb-4 flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <Link href="/admin" className="font-bold">
          nail-finder 관리자
        </Link>
        <Suspense>
          <AdminBadge />
        </Suspense>
      </header>
      <AdminNav />
      {/* 쿠키(로그인 정보)를 읽는 부분은 Suspense로 감싸야 해요. */}
      <Suspense fallback={<p className="text-sm text-zinc-500">불러오는 중…</p>}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </div>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // 관리자가 아니면 여기서 로그인 페이지로 보내요.
  return <>{children}</>;
}

async function AdminBadge() {
  const user = await requireAdmin();
  return (
    <form action={signOut} className="flex items-center gap-3 text-sm">
      <Link href="/" className="text-zinc-500 hover:underline">
        사이트 보기
      </Link>
      <span className="hidden text-zinc-500 sm:inline">{user.email}</span>
      <button type="submit" className="rounded-md border border-zinc-300 px-2 py-1 dark:border-zinc-700">
        로그아웃
      </button>
    </form>
  );
}
