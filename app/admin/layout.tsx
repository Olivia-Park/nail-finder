// /admin 아래 모든 페이지가 공유하는 레이아웃이에요. (Figma ADMIN 01 공통 레이아웃)
// 헤더(64) + 왼쪽 사이드바(220) + 오른쪽 콘텐츠 · 흰색 테마
//
// 여기서 "관리자인지"를 검사하기 때문에, /admin 아래에 페이지를 새로 만들어도 검사를 따로 넣을 필요가 없어요.
// 단, 로그인 페이지(/admin/login)는 검사 없이 헤더 · 사이드바도 없이 보여줘요.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ADMIN_LOGIN_PATH, PATHNAME_HEADER } from "@/lib/admin-paths";
import { getCurrentUser, requireAdmin } from "@/lib/auth";

// 관리자 화면은 로그인 확인이 끝나야 보여줄 수 있어서 "즉시 표시"를 기대하지 않아요.
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    // admin-light: 이 안은 흰색 테마 (globals.css)
    <div className="admin-light min-h-dvh bg-a-subtle">
      {/* 쿠키(로그인 정보) · 헤더를 읽는 부분은 Suspense로 감싸야 해요. */}
      <Suspense fallback={<AdminLoading />}>
        <AdminFrame>{children}</AdminFrame>
      </Suspense>
    </div>
  );
}

async function AdminFrame({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get(PATHNAME_HEADER);

  if (pathname === ADMIN_LOGIN_PATH) {
    // 이미 관리자로 로그인했다면 로그인 화면 대신 관리자 홈으로
    const user = await getCurrentUser();
    if (user?.role === "admin") redirect("/admin");
    return <>{children}</>;
  }

  const user = await requireAdmin(); // 관리자가 아니면 여기서 로그인 페이지로 보내요.
  // 헤더에 보여줄 이름: 닉네임 → 없으면 이메일 앞부분
  const name = user.nickname?.trim() || user.email?.split("@")[0] || "관리자";
  return <AdminShell name={name}>{children}</AdminShell>;
}

function AdminLoading() {
  return <p className="p-12 text-sm text-a-fg-tertiary">불러오는 중…</p>;
}
