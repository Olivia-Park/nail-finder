"use client";
// 사용자 화면 토스트 (Figma SCREEN 14 ②)
// 화면 아래 가운데 · 회색(bg-muted) · 모서리 12 · 2초 후 사라짐
// 관리자 토스트(components/admin/toast.tsx)와 섞이지 않도록 이름(id)을 따로 붙였어요.
//
// 사용법: siteToast("찜했어요", { label: "찜한 디자인 보기", href: "/saved" })
import Link from "next/link";
import { Toaster, toast } from "sonner";

const ID = "site";

export function SiteToaster() {
  return (
    <Toaster
      id={ID}
      position="bottom-center"
      offset={{ bottom: "calc(24px + env(safe-area-inset-bottom))" }}
      mobileOffset={{ bottom: "calc(24px + env(safe-area-inset-bottom))", left: "16px", right: "16px" }}
      duration={2000}
      gap={8}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-xl bg-muted py-3.5 pr-4 pl-[18px] text-sm leading-5 font-medium text-fg shadow-[0_8px_24px_rgba(0,0,0,0.4)] md:w-[358px]",
        },
      }}
    />
  );
}

export function siteToast(message: string, action?: { label: string; href: string }) {
  toast.custom(
    (id) => (
      <div className="flex w-full items-center gap-3">
        <span className="flex-1">{message}</span>
        {action && (
          <Link href={action.href} onClick={() => toast.dismiss(id)} className="shrink-0 font-bold text-point">
            {action.label}
          </Link>
        )}
      </div>
    ),
    { toasterId: ID },
  );
}
