"use client";
// 찜 버튼 (Figma Components: SaveButton · SCREEN 14)
// - card:   카드 오른쪽 아래 작은 원(36) 안의 하트. 터치 영역은 44로 넓혀요.
// - detail: 디자인 상세 하단의 [♡ 찜] 버튼
//
// 누르면 서버 응답을 기다리지 않고 바로 하트 색을 바꾸고(낙관적 업데이트),
// 저장에 실패하면 원래대로 되돌려요. 로그인 전이면 로그인 바텀시트를 열어요.
import { Heart } from "lucide-react";
import { setSaved } from "@/app/saved/actions";
import { siteToast } from "@/components/site-toast";
import { withSaveParam } from "@/lib/safe-next";
import { currentPath, session, useSession } from "@/lib/session-store";

// 같은 디자인을 연달아 누르면 요청을 "순서대로" 보내요. (늦게 보낸 요청이 먼저 도착해 상태가 꼬이지 않게)
const queues = new Map<string, Promise<unknown>>();

export function SaveButton({ designId, variant = "card" }: { designId: string; variant?: "card" | "detail" }) {
  const ready = useSession((s) => s.status === "ready");
  const loggedIn = useSession((s) => s.user !== null);
  const saved = useSession((s) => s.saved.has(designId));

  function toggle(e: React.MouseEvent) {
    // 카드 위에 있어서, 하트를 눌러도 카드(상세 화면 이동)는 눌리지 않게 해요.
    e.preventDefault();
    e.stopPropagation();
    if (!ready) return;
    if (!loggedIn) {
      session.openLogin("save", withSaveParam(currentPath(), designId));
      return;
    }

    const on = !saved;
    session.setSaved(designId, on);
    if (on) siteToast("찜했어요", { label: "찜한 디자인 보기", href: "/saved" });

    const prev = queues.get(designId) ?? Promise.resolve();
    const job = prev.then(async () => {
      const result = await setSaved(designId, on).catch(() => ({ ok: false as const, reason: "failed" as const }));
      if (result.ok) return;
      session.setSaved(designId, !on);
      if (result.reason === "login") session.openLogin("save", withSaveParam(currentPath(), designId));
      else siteToast("잠시 후 다시 시도해 주세요");
    });
    queues.set(designId, job);
  }

  const label = saved ? "찜 해제" : "찜하기";
  // 로그인 정보가 도착하면 data-saved가 붙어요. 찜한 디자인 화면은 이 값으로 해제한 카드를 흐리게 보여줘요.
  const data = ready ? { "data-saved": saved } : {};

  if (variant === "detail") {
    // 디자인 상세 하단: 52×52 정사각 아이콘 버튼 (공유 버튼과 같은 모양)
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={saved}
        aria-label={label}
        title={label}
        {...data}
        className="flex size-[52px] shrink-0 items-center justify-center rounded-xl border border-line text-fg transition-colors hover:bg-hover"
      >
        <HeartIcon saved={saved} size={24} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={label}
      {...data}
      className="absolute right-1 bottom-1 flex size-11 items-center justify-center"
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-[2px]">
        <HeartIcon saved={saved} size={20} />
      </span>
    </button>
  );
}

function HeartIcon({ saved, size }: { saved: boolean; size: number }) {
  // key를 바꾸면 아이콘이 새로 그려지면서 살짝 커졌다 돌아오는 애니메이션이 다시 실행돼요.
  return (
    <Heart
      key={saved ? "on" : "off"}
      size={size}
      strokeWidth={1.75}
      aria-hidden
      className={saved ? "animate-heart-pop fill-point text-point" : "text-current"}
    />
  );
}
