"use client";
// 헤더 종 아이콘 + 알림 패널 (Figma ADMIN 07)
// - 안 읽은 알림 수를 빨간 배지로 (10개 이상은 "9+"). 1분마다 다시 확인해요. (다른 탭을 보고 있을 땐 쉬어요)
// - 누르면 종 아래로 너비 400 패널: "알림" + [모두 읽음] · 탭 전체 / 안 읽음
// - 항목을 누르면 읽음 처리 후 해당 화면으로 이동해요.
// - 바깥 클릭 · ESC · 종 다시 누르기로 닫혀요.
// - 안 읽은 알림이 있으면 브라우저 탭 제목 앞에 (3)처럼 숫자가 붙어요.
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CircleAlert, Megaphone, UserPlus } from "lucide-react";
import { getNotifications, getUnreadCount, markNotificationsRead, type AdminNotification } from "@/app/admin/notifications/actions";
import { AICON, Bell } from "./icons";

const POLL_MS = 60_000;

// 종류별 아이콘 · 색: 검수 대기 = 노랑, 공지 = 파랑, 가입 = 초록 (아이콘 모양으로도 구분)
const KIND = {
  review: { icon: CircleAlert, className: "bg-a-warning-bg text-a-warning", label: "검수 대기" },
  notice: { icon: Megaphone, className: "bg-a-info-bg text-a-info", label: "공지" },
  signups: { icon: UserPlus, className: "bg-a-success-bg text-a-success", label: "회원" },
} as const;

// "5분 전 · 3시간 전 · 어제 · 2일 전 · (7일 넘으면) 2026-11-17"
function timeAgo(iso: string, now = Date.now()) {
  const sec = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (sec < 60) return "방금 전";
  if (sec < 3600) return `${Math.floor(sec / 60)}분 전`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}시간 전`;
  const days = Math.floor(sec / 86400);
  if (days === 1) return "어제";
  if (days < 7) return `${days}일 전`;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));
}

export function NotificationBell() {
  const router = useRouter();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [items, setItems] = useState<AdminNotification[] | null>(null);
  const [error, setError] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const refreshCount = useCallback(async () => {
    const count = await getUnreadCount();
    if (count !== null) setUnread(count);
  }, []);

  // 처음 한 번 + 1분마다 (탭이 보일 때만) + 다시 이 탭으로 돌아왔을 때
  useEffect(() => {
    const first = window.setTimeout(refreshCount, 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refreshCount();
    }, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && refreshCount();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshCount]);

  // 탭 제목 앞에 안 읽은 수
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\+?\) /, "");
    document.title = unread > 0 ? `(${unread > 9 ? "9+" : unread}) ${base}` : base;
  }, [unread]);

  // 패널을 열 때 · 탭을 바꿀 때 목록을 새로 받아요.
  async function load(which: "all" | "unread") {
    const result = await getNotifications(which === "unread");
    setError(!result);
    if (!result) return;
    setItems(result.items);
    setUnread(result.unread);
  }

  function toggle() {
    if (!open) {
      setItems(null);
      load(tab);
    }
    setOpen(!open);
  }

  function changeTab(next: "all" | "unread") {
    setTab(next);
    setItems(null);
    load(next);
  }

  // 열려 있는 동안: 바깥 클릭 · ESC → 닫기
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function openItem(n: AdminNotification) {
    setOpen(false);
    if (!n.readAt) {
      setUnread((c) => Math.max(0, c - 1));
      markNotificationsRead(n.id);
    }
    router.push(n.linkUrl);
  }

  async function readAll() {
    setItems((list) => list?.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })) ?? null);
    setUnread(0);
    await markNotificationsRead();
    if (tab === "unread") setItems([]);
  }

  const badge = unread > 9 ? "9+" : String(unread);

  return (
    <div className="relative ml-1">
      <button
        ref={buttonRef}
        type="button"
        aria-label={unread > 0 ? `알림 ${unread}개 안 읽음` : "알림"}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={toggle}
        className={`relative flex size-10 items-center justify-center rounded-full text-a-fg transition-colors hover:bg-a-muted focus-visible:outline-2 focus-visible:outline-a-inverse ${open ? "bg-a-muted" : ""}`}
      >
        <Bell {...AICON} size={22} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-a-danger px-1 text-[11px] leading-none font-bold text-white ring-2 ring-a-base">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="알림"
          className="fixed inset-x-3 top-[68px] z-50 flex max-h-[min(520px,calc(100dvh-88px))] flex-col overflow-hidden rounded-xl border border-a-line bg-a-base shadow-[0_12px_32px_rgba(0,0,0,0.12)] md:absolute md:inset-x-auto md:top-12 md:right-0 md:w-[400px]"
        >
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <h2 className="text-lg leading-7 font-bold">알림</h2>
            <button type="button" onClick={readAll} disabled={unread === 0} className="text-sm leading-5 font-medium text-a-fg-secondary hover:text-a-fg disabled:text-a-fg-tertiary">
              모두 읽음
            </button>
          </div>
          <div role="tablist" className="flex gap-5 border-b border-a-line px-5">
            {(["all", "unread"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => changeTab(t)}
                className={`-mb-px h-10 border-b-2 text-[15px] ${tab === t ? "border-a-inverse font-bold text-a-fg" : "border-transparent text-a-fg-secondary hover:text-a-fg"}`}
              >
                {t === "all" ? "전체" : `안 읽음 ${unread}`}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {error ? (
              <p className="px-5 py-12 text-center text-sm text-a-fg-tertiary">알림을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p>
            ) : items === null ? (
              <div className="flex flex-col gap-2 p-4" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-lg bg-a-muted" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-a-fg-tertiary">{tab === "unread" ? "안 읽은 알림이 없어요." : "알림이 없어요."}</p>
            ) : (
              <ul>
                {items.map((n) => {
                  const kind = KIND[n.type];
                  const Icon = kind.icon;
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => openItem(n)}
                        className={`flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors hover:bg-a-muted ${n.readAt ? "" : "bg-a-subtle"}`}
                      >
                        <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ${kind.className}`} aria-label={kind.label}>
                          <Icon size={18} strokeWidth={1.75} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-[15px] leading-[22px] ${n.readAt ? "" : "font-bold"}`}>{n.title}</span>
                          {n.body && <span className="block truncate text-sm leading-5 text-a-fg-secondary">{n.body}</span>}
                          <span className="mt-0.5 block text-[13px] leading-5 text-a-fg-tertiary">{timeAgo(n.createdAt)}</span>
                        </span>
                        {!n.readAt && <span className="mt-2 size-2 shrink-0 rounded-full bg-a-danger" aria-label="안 읽음" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <p className="border-t border-a-line px-5 py-2.5 text-center text-[13px] leading-5 text-a-fg-tertiary">최근 30일 알림만 보관돼요</p>
        </div>
      )}
    </div>
  );
}
