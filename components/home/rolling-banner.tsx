"use client";
// 홈 롤링 배너 (Figma SCREEN 01 ① · 07)
// - 모바일 358×120(3:1) · 모서리 16 / PC 1200×300(4:1) · 모서리 20
// - 4초마다 자동으로 넘어가고, 손가락(또는 마우스)으로 밀어서 넘길 수 있어요. 끝에서 처음으로 자연스럽게 이어져요(무한 루프).
// - 아래 인디케이터: 회색 트랙 위 흰 막대가 현재 위치. 배너가 1장이면 인디케이터와 자동 넘김을 숨겨요.
//
// 무한 루프 원리: [마지막 복사본, 1, 2, 3, 첫 번째 복사본] 처럼 양 끝에 복사본을 붙여 두고,
// 복사본에 도착하면 애니메이션 없이 "진짜" 배너 위치로 순간이동해요. 눈으로는 계속 이어지는 것처럼 보여요.
import { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Banner } from "@/lib/data/banners";

const INTERVAL = 4000;
const SWIPE_THRESHOLD = 40; // 이만큼(px) 이상 밀어야 넘어가요.

export function RollingBanner({ banners }: { banners: Banner[] }) {
  const count = banners.length;
  const loop = count > 1;
  // 화면에 그리는 순서 (복사본 포함)
  const slides = loop ? [banners[count - 1], ...banners, banners[0]] : banners;

  const [position, setPosition] = useState(loop ? 1 : 0); // slides 배열 기준 위치
  const [animate, setAnimate] = useState(true);
  const [dragOffset, setDragOffset] = useState(0);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ startX: number; startY: number; moved: boolean; locked: "x" | "y" | null } | null>(null);
  const suppressClick = useRef(false);

  // 지금 보고 있는 "진짜" 배너 번호 (0부터)
  const current = loop ? (position - 1 + count) % count : 0;

  // 자동 넘김: 끌고 있는 중 · 마우스를 올려 둔 동안 · 다른 탭을 보고 있을 때 · "움직임 줄이기" 설정이면 멈춰요.
  useEffect(() => {
    if (!loop || paused || dragOffset !== 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") go(1);
    }, INTERVAL);
    return () => window.clearInterval(timer);
    // position이 바뀔 때마다 타이머를 새로 시작해요. (손으로 넘긴 직후 바로 또 넘어가지 않게)
  }, [loop, paused, dragOffset, position]); // eslint-disable-line react-hooks/exhaustive-deps

  // 순간이동 다음 화면에서 애니메이션을 다시 켜요.
  useEffect(() => {
    if (animate) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  function go(step: 1 | -1) {
    setAnimate(true);
    setPosition((p) => Math.min(Math.max(p + step, 0), slides.length - 1));
  }

  // 복사본에 도착하면 진짜 위치로 순간이동
  function handleTransitionEnd() {
    if (!loop) return;
    if (position === 0) {
      setAnimate(false);
      setPosition(count);
    } else if (position === count + 1) {
      setAnimate(false);
      setPosition(1);
    }
  }

  function onPointerDown(e: React.PointerEvent) {
    suppressClick.current = false; // 새로 누를 때마다 초기화 (지난번 끌기의 흔적이 남지 않게)
    if (!loop || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { startX: e.clientX, startY: e.clientY, moved: false, locked: null };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    // 처음 움직인 방향으로 고정: 세로로 움직이면 페이지 스크롤로 넘겨주고, 가로면 배너를 끌어요.
    if (!d.locked && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      d.locked = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (d.locked === "x") e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.locked !== "x") return;
    d.moved = true;
    setDragOffset(dx); // 끄는 동안은 애니메이션 없이 손가락을 바로 따라와요. (아래 className 참고)
  }

  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    suppressClick.current = true; // 끌고 놓았을 때 링크가 눌리지 않게
    const offset = dragOffset;
    setDragOffset(0);
    setAnimate(true);
    if (offset <= -SWIPE_THRESHOLD) go(1);
    else if (offset >= SWIPE_THRESHOLD) go(-1);
  }

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="이벤트 배너"
      className="pt-2 lg:pt-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="relative aspect-[3/1] touch-pan-y overflow-hidden rounded-2xl bg-surface select-none lg:aspect-[4/1] lg:rounded-[20px]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
          }
        }}
      >
        <div
          className={`flex h-full ${animate && dragOffset === 0 ? "transition-transform duration-300 ease-out" : ""}`}
          style={{ transform: `translateX(calc(${-position * 100}% + ${dragOffset}px))` }}
          onTransitionEnd={handleTransitionEnd}
        >
          {slides.map((banner, i) => {
            const isClone = loop && (i === 0 || i === slides.length - 1);
            const realIndex = loop ? (i - 1 + count) % count : i;
            return (
              <div
                key={`${banner.id}-${i}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${realIndex + 1} / ${count}`}
                aria-hidden={isClone || realIndex !== current}
                inert={isClone || realIndex !== current}
                className="h-full w-full shrink-0"
              >
                <BannerSlide banner={banner} eager={i === (loop ? 1 : 0)} />
              </div>
            );
          })}
        </div>
      </div>

      {/* 인디케이터: 모바일 72×2 · PC 120×2. 막대 너비 = 트랙 ÷ 배너 수 */}
      {loop && (
        <div className="mx-auto mt-3 h-0.5 w-[72px] overflow-hidden rounded-full bg-muted lg:mt-4 lg:w-[120px]" aria-hidden>
          <div
            className="h-full rounded-full bg-fg transition-transform duration-300 ease-out"
            style={{ width: `${100 / count}%`, transform: `translateX(${current * 100}%)` }}
          />
        </div>
      )}
    </section>
  );
}

function BannerSlide({ banner, eager }: { banner: Banner; eager: boolean }) {
  // <picture>: 화면 폭이 1024px 이상이면 PC 이미지, 아니면 모바일 이미지를 받아요. (둘 다 받지 않아요)
  // getImageProps: next/image의 이미지 최적화(크기별 WebP)를 <picture>에서도 쓸 수 있게 해 줘요.
  const common = { alt: banner.title, sizes: "(min-width: 1280px) 1200px, 100vw" };
  // 첫 배너는 화면에 바로 보이니까 먼저 받고, 나머지는 필요할 때 받아요.
  const priority = eager ? { loading: "eager" as const, fetchPriority: "high" as const } : { loading: "lazy" as const };
  const {
    props: { srcSet: pcSrcSet },
  } = getImageProps({ ...common, src: banner.pcImageUrl, width: 2400, height: 600, quality: 80 });
  const { props: mobileProps } = getImageProps({
    ...common,
    ...priority,
    src: banner.mobileImageUrl,
    width: 1080,
    height: 360,
    quality: 80,
  });

  const picture = (
    <picture>
      <source media="(min-width: 1024px)" srcSet={pcSrcSet} sizes={common.sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt는 mobileProps 안에 들어 있어요 */}
      <img {...mobileProps} draggable={false} className="size-full object-cover" />
    </picture>
  );

  if (!banner.linkUrl) return picture;
  // 사이트 안 주소는 Link, 바깥 주소는 새 탭
  return banner.linkUrl.startsWith("/") ? (
    <Link href={banner.linkUrl} className="block size-full" draggable={false}>
      {picture}
    </Link>
  ) : (
    <a href={banner.linkUrl} target="_blank" rel="noopener noreferrer" className="block size-full" draggable={false}>
      {picture}
    </a>
  );
}
