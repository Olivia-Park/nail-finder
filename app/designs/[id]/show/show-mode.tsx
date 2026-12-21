"use client";
// 보여주기 모드: 네일샵에서 디자이너에게 휴대폰을 내미는 순간을 위한 화면
// - 검은 배경에 사진만 화면 가득
// - 화면 꺼짐 방지 (Wake Lock): 디자이너가 보는 동안 화면이 어두워지지 않게
// - 두 손가락으로 확대 (브라우저 기본 기능)
// - 화면을 탭하면 닫기 버튼 등이 나타났다가 3초 뒤 사라져요
// - 사진이 2~3장이면 좌우로 밀어서 넘겨요. (아래 점으로 몇 번째인지 표시)
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DesignImage } from "@/lib/data/designs";

type Props = {
  title: string;
  images: DesignImage[]; // 첫 장이 대표 사진
  backHref: string;
};

export function ShowMode({ title, images, backHref }: Props) {
  const [index, setIndex] = useState(0);
  const router = useRouter();
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [controls, setControls] = useState(true);
  const [awake, setAwake] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);

  // 버튼들을 잠깐 보여줬다가 3초 뒤 숨겨요. (사진을 가리지 않게)
  const showControls = useCallback(() => {
    setControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControls(false), 3000);
  }, []);

  // 처음 열렸을 때는 버튼이 이미 보이는 상태라, 3초 뒤 숨기는 타이머만 걸어요.
  useEffect(() => {
    hideTimer.current = setTimeout(() => setControls(false), 3000);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  // 화면 꺼짐 방지. 앱을 잠깐 나갔다 오면 브라우저가 해제하기 때문에 돌아올 때 다시 요청해요.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;

    async function acquire() {
      if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        setAwake(true);
        lock.addEventListener("release", () => setAwake(false));
      } catch {
        setAwake(false); // 배터리 절약 모드 등에서는 거절될 수 있어요.
      }
    }

    acquire();
    const onVisible = () => document.visibilityState === "visible" && acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
    };
  }, []);

  // 전체 화면(주소창까지 숨기기)은 지원하는 브라우저에서만 버튼을 보여줘요. (아이폰 사파리는 미지원)
  useEffect(() => {
    // 브라우저 기능 지원 여부는 화면이 열린 뒤에야 알 수 있어서 여기서 한 번 확인해요.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanFullscreen(Boolean(document.fullscreenEnabled));
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // 지원하지 않거나 거절된 경우는 그냥 넘어가요.
    }
    showControls();
  }

  function close() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    // 상세 화면에서 들어왔으면 "뒤로 가기", 링크로 바로 들어왔으면 상세 화면으로 이동
    if (window.history.length > 1) router.back();
    else router.push(backHref);
  }

  const controlFade = `transition-opacity duration-300 ${controls ? "opacity-100" : "pointer-events-none opacity-0"}`;

  return (
    <div className="protect-img fixed inset-0 z-50 bg-black text-white" onClick={showControls}>
      <div
        className="flex h-dvh w-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {images.map((image, i) => (
          <div key={image.url} className="relative h-dvh w-full shrink-0 snap-center snap-always">
            <Image
              src={image.url}
              alt={i === 0 ? title : `${title} (${i + 1}번째 사진)`}
              fill
              sizes="100vw"
              quality={90}
              preload={i === 0}
              loading={i === 0 ? undefined : "lazy"}
              className="object-contain"
            />
          </div>
        ))}
      </div>

      {/* 사진이 여러 장이면: 점 인디케이터 (항상 보여요) */}
      {images.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[max(3.25rem,calc(env(safe-area-inset-bottom)+2.75rem))] flex justify-center gap-1.5" aria-hidden>
          {images.map((image, i) => (
            <span key={image.url} className={`h-1.5 rounded-full transition-all ${i === index ? "w-4 bg-white" : "w-1.5 bg-white/45"}`} />
          ))}
        </div>
      )}

      {/* 위쪽: 닫기, 전체 화면 */}
      <div
        className={`absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-6 ${controlFade}`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            close();
          }}
          aria-label="보여주기 모드 닫기"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        {canFullscreen && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFullscreen();
            }}
            className="rounded-full bg-white/15 px-3 py-2 text-sm"
          >
            전체 화면
          </button>
        )}
      </div>

      {/* 아래쪽: 안내 문구 */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-white/80 ${controlFade}`}
      >
        {awake ? "화면이 꺼지지 않게 유지 중이에요 · " : ""}
        {images.length > 1 ? "옆으로 밀어 다른 각도 보기 · " : ""}두 손가락으로 확대할 수 있어요
      </div>
    </div>
  );
}
