// 찜한 디자인 (/saved) · Figma SCREEN 15-B
// - 로그인 전이면 /login?next=/saved 로 보내요.
// - 최근 찜한 순. 홈과 같은 사진 그리드에 하트가 모두 채워져 있어요.
// - 여기서 하트를 끄면 카드가 바로 사라지지 않고 흐리게 남아요. (다시 켤 수 있게 · 화면을 다시 열면 빠짐)
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Heart } from "lucide-react";
import { MasonryGrid, MasonrySkeleton } from "@/components/masonry-grid";
import { SubHeader } from "@/components/site-header";
import { requireUser } from "@/lib/auth";
import { getMySavedDesigns } from "@/lib/data/saves";
import { CONTAINER } from "@/lib/site";

export const metadata: Metadata = {
  title: "찜한 디자인",
  robots: { index: false, follow: false },
};

export default function SavedPage() {
  return (
    <>
      <SubHeader title="찜한 디자인" />
      <main className={`${CONTAINER} flex-1 pb-10 lg:pb-20`}>
        <Suspense fallback={<SavedSkeleton />}>
          <SavedList />
        </Suspense>
      </main>
    </>
  );
}

async function SavedList() {
  await requireUser("/saved");
  const designs = await getMySavedDesigns();

  if (designs.length === 0) {
    return (
      <div className="flex flex-col items-center py-28 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-surface text-fg-tertiary">
          <Heart size={28} strokeWidth={1.75} aria-hidden />
        </span>
        <p className="mt-5 text-base leading-6 font-medium">아직 찜한 디자인이 없어요</p>
        <p className="mt-1 text-sm leading-5 text-fg-tertiary">마음에 드는 디자인의 하트를 눌러 보세요</p>
        <Link href="/" className="mt-6 flex h-11 items-center rounded-xl bg-inverse px-5 text-sm leading-5 font-bold text-fg-inverse">
          디자인 둘러보기
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between pt-2 pb-4 lg:pb-6">
        <p className="text-sm leading-5 font-medium text-fg-secondary">{designs.length}개</p>
        <p className="text-[13px] leading-5 text-fg-tertiary">최근 찜한 순</p>
      </div>
      <MasonryGrid designs={designs} dimUnsaved />
    </>
  );
}

function SavedSkeleton() {
  return (
    <div className="pt-2">
      <div className="mb-4 h-5 w-10 animate-pulse rounded bg-surface" />
      <MasonrySkeleton />
    </div>
  );
}
