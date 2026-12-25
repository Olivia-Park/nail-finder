// /admin 아래 모든 페이지가 공유하는 레이아웃이에요. (Figma ADMIN 01 공통 레이아웃)
// 헤더(64) + 왼쪽 사이드바(220) + 오른쪽 콘텐츠 · 흰색 테마
//
// 빠르게 넘어가도록 (2026-11-24 개선)
//   예전: 레이아웃이 "관리자인지 확인"을 끝낼 때까지 헤더 · 메뉴 · 본문 전체가 기다렸어요.
//         → 메뉴를 누를 때마다 서버 응답이 올 때까지 화면이 멈춘 것처럼 보였어요.
//   지금: 헤더 · 메뉴 · 각 화면의 제목과 회색 뼈대는 바로 보여 주고,
//         관리자 확인(AdminGuard)과 관리자 이름(AdminName)은 옆에서 따로 받아요.
//   안전한가요? 바로 보이는 건 글자 없는 틀뿐이에요. 실제 데이터는 각 데이터 함수
//   (lib/data/admin-*.ts)가 관리자인지 다시 확인한 뒤에만 읽고, DB도 관리자만 허용해요.
//   관리자가 아니면 AdminGuard가 로그인 화면으로 보내요. (로그인 안 했으면 proxy가 먼저 보냄)
//
// 로그인 페이지(/admin/login)는 헤더 · 사이드바 없이 보여줘요. (AdminShell이 주소를 보고 판단)
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ADMIN_LOGIN_PATH, PATHNAME_HEADER } from "@/lib/admin-paths";
import { getCurrentUser, requireAdmin } from "@/lib/auth";

// 관리자 확인은 요청마다 해야 해서 "완전히 즉시 표시"는 아니에요. (개발 모드 검사 끔)
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    // admin-light: 이 안은 흰색 테마 (globals.css)
    <div className="admin-light min-h-dvh bg-a-subtle">
      <AdminShell
        name={
          <Suspense fallback={<span className="inline-block h-4 w-24 animate-pulse rounded bg-a-muted align-middle" aria-hidden />}>
            <AdminName />
          </Suspense>
        }
      >
        {children}
      </AdminShell>
      <Suspense fallback={null}>
        <AdminGuard />
      </Suspense>
    </div>
  );
}

// 관리자 확인: 화면에는 아무것도 그리지 않고, 필요하면 다른 곳으로 보내기만 해요.
async function AdminGuard() {
  const pathname = (await headers()).get(PATHNAME_HEADER);
  if (pathname === ADMIN_LOGIN_PATH) {
    // 이미 관리자로 로그인했고 2단계 인증까지 마쳤다면 로그인 화면 대신 관리자 홈으로
    const user = await getCurrentUser();
    if (user?.role === "admin" && user.aal === "aal2") redirect("/admin");
    return null;
  }
  await requireAdmin(); // 관리자가 아니면 로그인 페이지로
  return null;
}

// 헤더의 "OOO 관리자님": 닉네임 → 없으면 이메일 앞부분
async function AdminName() {
  const pathname = (await headers()).get(PATHNAME_HEADER);
  if (pathname === ADMIN_LOGIN_PATH) return null;
  const user = await requireAdmin();
  const name = user.nickname?.trim() || user.email?.split("@")[0] || "관리자";
  return (
    <span className="flex items-center gap-3">
      <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-a-muted text-[13px] font-bold text-a-fg-secondary">
        {name.slice(0, 1)}
      </span>
      <span className="hidden text-sm leading-[22px] font-medium sm:inline">{name} 관리자님</span>
    </span>
  );
}
