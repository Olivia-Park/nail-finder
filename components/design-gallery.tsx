"use client";
// 디자인 상세의 사진 (최대 3장 · 2026-11-24)
// - 사진이 1장이면: 지금까지처럼 원래 비율 그대로 한 장만 보여줘요. (인디케이터 · 화살표 · 썸네일 없음)
// - 2~3장이면: 좌우로 넘겨 보는 캐러셀
//     모바일: 손가락으로 밀어서 넘기기 + 아래 점 인디케이터
//     PC(768~): 사진 위 좌우 화살표 + 아래 썸네일(누르면 그 사진으로)
//   사진 칸은 3:4로 고정해서, 장마다 높이가 달라 화면이 출렁이지 않게 해요.
// - 첫 장(대표 사진)만 바로 받고, 2 · 3번째 사진은 넘길 때 받아요(지연 로딩).
//
// 넘기기는 브라우저 기본 가로 스크롤 + "스냅"(CSS scroll-snap)을 써요.
// 손가락을 떼면 가장 가까운 사진에 딱 맞춰 멈추고, 관성 스크롤도 자연스러워요.
import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DesignImage } from "@/lib/data/designs";

type Props = { images: DesignImage[]; title: string };

export function DesignGallery({ images, title }: Props) {
  if (images.length <= 1) {
    const image = images[0];
    return (
      <div className="protect-img overflow-hidden rounded-2xl bg-surface">
        <Image
          src={image.url}
          alt={title}
          width={image.width}
          height={image.height}
          sizes="(max-width: 640px) 100vw, 576px"
          preload
          className="h-auto w-full"
        />
      </div>
    );
  }
  return <Carousel images={images} title={title} />;
}

function Carousel({ images, title }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const count = images.length;

  // 스크롤 위치로 지금 보이는 사진 번호를 계산해요.
  function onScroll() {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(Math.min(count - 1, Math.max(0, i)));
  }

  function goTo(i: number) {
    const el = trackRef.current;
    if (!el) return;
    const next = Math.min(count - 1, Math.max(0, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    setIndex(next);
  }

  return (
    <div className="protect-img">
      <section aria-roledescription="carousel" aria-label={`${title} 사진 ${count}장`} className="group relative">
        <div
          ref={trackRef}
          onScroll={onScroll}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            goTo(e.key === "ArrowRight" ? index + 1 : index - 1);
          }}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl bg-surface outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-fg [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, i) => (
            <div
              key={image.url}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
              className="relative aspect-[3/4] w-full shrink-0 snap-center snap-always"
            >
              <Image
                src={image.url}
                alt={i === 0 ? title : `${title} (${i + 1}번째 사진)`}
                fill
                sizes="(max-width: 640px) 100vw, 576px"
                // 대표 사진만 바로, 나머지는 넘길 때 받아요.
                preload={i === 0}
                loading={i === 0 ? undefined : "lazy"}
                draggable={false}
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {/* 오른쪽 위: 몇 번째 사진인지 */}
        <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs leading-4 font-medium text-white tabular-nums">
          {index + 1} / {count}
        </span>

        {/* PC: 좌우 화살표 (마우스를 올리면 진하게) */}
        <ArrowButton side="left" disabled={index === 0} onClick={() => goTo(index - 1)} />
        <ArrowButton side="right" disabled={index === count - 1} onClick={() => goTo(index + 1)} />
      </section>

      {/* 모바일: 점 인디케이터 */}
      <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden>
        {images.map((image, i) => (
          <span key={image.url} className={`h-1.5 rounded-full transition-all duration-200 ${i === index ? "w-4 bg-fg" : "w-1.5 bg-fg-tertiary/60"}`} />
        ))}
      </div>

      {/* PC: 썸네일 (누르면 그 사진으로) */}
      <div className="mt-3 hidden gap-2 md:flex" role="tablist" aria-label="사진 선택">
        {images.map((image, i) => (
          <button
            key={image.url}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`${i + 1}번째 사진 보기`}
            onClick={() => goTo(i)}
            className={`relative aspect-[3/4] w-20 overflow-hidden rounded-lg bg-surface transition-opacity ${
              i === index ? "ring-2 ring-fg" : "opacity-60 hover:opacity-100"
            }`}
          >
            <Image src={image.url} alt="" fill sizes="80px" loading="lazy" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

function ArrowButton({ side, disabled, onClick }: { side: "left" | "right"; disabled: boolean; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === "left" ? "이전 사진" : "다음 사진"}
      className={`absolute top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-70 transition-opacity group-hover:opacity-100 hover:bg-black/60 disabled:invisible md:flex ${
        side === "left" ? "left-3" : "right-3"
      }`}
    >
      <Icon size={22} strokeWidth={2} aria-hidden />
    </button>
  );
}
