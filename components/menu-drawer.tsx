"use client";
// 전체 메뉴 (Figma SCREEN 06): 오른쪽에서 왼쪽으로 열리는 드로어
// - 너비 300px (화면의 최대 80%) · 배경 bg/elevated
// - 지금 보고 있는 메뉴는 흰 글자 + 포인트 컬러 점, 나머지는 회색
// - 딤(뒤 배경) · ✕ · ESC · 메뉴 이동 시 닫혀요
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { ArrowUpRight, ChevronRight, ICON, InstagramIcon, X } from "@/components/icons";
import { useModal } from "@/components/use-modal";
import { SITE } from "@/lib/site";

type MenuItem = { label: string; href: string; external?: boolean; soon?: boolean };

const MENU: MenuItem[] = [
  { label: "홈", href: "/" },
  { label: "공지사항", href: "/notice", soon: true }, // 다음 단계에서 열려요
  { label: "후원하기", href: "/support" },
  { label: "제휴 · 문의하기", href: SITE.kakaoChatUrl, external: true },
];

export function MenuDrawer({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  useModal(panelRef, onClose);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="전체 메뉴">
      <button type="button" aria-label="메뉴 닫기" tabIndex={-1} onClick={onClose} className="absolute inset-0 animate-fade-in bg-dim" />
      <div
        ref={panelRef}
        className="absolute inset-y-0 right-0 flex h-dvh w-[min(300px,80vw)] animate-slide-in-right flex-col bg-elevated"
      >
        <div className="flex h-14 shrink-0 items-center justify-end pr-1 lg:h-[72px]">
          <button type="button" aria-label="메뉴 닫기" onClick={onClose} className="flex size-11 items-center justify-center rounded-full hover:bg-white/10">
            <X size={24} {...ICON} />
          </button>
        </div>

        <nav aria-label="전체 메뉴" className="py-2">
          <ul>
            {MENU.map((item) => {
              const current = !item.external && pathname === item.href;
              const row = "flex h-14 w-full items-center gap-2 pr-5 pl-6 text-[17px] leading-6 font-bold tracking-[-0.005em]";

              if (item.soon) {
                return (
                  <li key={item.href}>
                    <span className={`${row} cursor-not-allowed text-fg-tertiary`} aria-disabled="true">
                      {item.label}
                      <span className="text-xs font-normal">준비 중</span>
                    </span>
                  </li>
                );
              }

              if (item.external) {
                return (
                  <li key={item.href}>
                    <a href={item.href} target="_blank" rel="noopener noreferrer" onClick={onClose} className={`${row} text-fg-secondary hover:text-fg`}>
                      {item.label}
                      <span className="flex-1" />
                      <ArrowUpRight size={16} {...ICON} />
                    </a>
                  </li>
                );
              }

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={current ? "page" : undefined}
                    className={`${row} ${current ? "text-fg" : "text-fg-secondary hover:text-fg"}`}
                  >
                    {item.label}
                    {current && <span className="size-1.5 rounded-full bg-point" aria-hidden />}
                    <span className="flex-1" />
                    <ChevronRight size={18} {...ICON} className="text-fg-tertiary" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex-1" />

        <div className="border-t border-line pt-5 pr-5 pb-[max(40px,env(safe-area-inset-bottom))] pl-6">
          <a
            href={SITE.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm leading-5 text-fg-secondary hover:text-fg"
          >
            <InstagramIcon size={20} />@{SITE.instagramHandle}
            <ArrowUpRight size={14} {...ICON} />
          </a>
        </div>
      </div>
    </div>
  );
}
