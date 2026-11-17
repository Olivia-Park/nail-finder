// 홈 화면 (Figma SCREEN 01 · 02 · 07)
// 헤더 → 롤링 배너 → 필터·정렬 툴바 → 적용된 태그 칩 → 사진 그리드
//
// 선택한 태그와 정렬은 주소에 저장돼요. 예) /?tags=french,nude&sort=popular
// 새로고침·뒤로가기·링크 공유를 해도 같은 화면이 나와요.
//
// 주소의 값(searchParams)은 요청마다 달라서 <Suspense> 안에서 읽어요.
// 헤더 같은 고정 부분은 미리 만들어 둔 HTML로 즉시 보이고, 목록은 이어서 채워져요.
import Link from "next/link";
import { Suspense } from "react";
import { ICON, RotateCcw, X } from "@/components/icons";
import { HomeToolbar } from "@/components/home/home-toolbar";
import { RollingBanner } from "@/components/home/rolling-banner";
import { MasonryGrid, MasonrySkeleton } from "@/components/masonry-grid";
import { SiteHeader } from "@/components/site-header";
import { getActiveBanners } from "@/lib/data/banners";
import { getApprovedDesigns } from "@/lib/data/designs";
import { getTags } from "@/lib/data/tags";
import { filterByTags, homeHref, parseSortParam, parseTagParam, sortDesigns, type SortKey } from "@/lib/design-filter";
import { CONTAINER } from "@/lib/site";
import type { Tag } from "@/lib/tag-types";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 pb-10 lg:pb-20">
        {/* 배너는 주소(필터)와 상관없어서 미리 만들어 둔 화면에 바로 들어가요. 등록된 배너가 없으면 아무것도 안 보여요. */}
        <Suspense>
          <HomeBanner />
        </Suspense>
        <Suspense fallback={<HomeSkeleton />}>
          <Explorer searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function HomeBanner() {
  const banners = await getActiveBanners();
  if (banners.length === 0) return null;
  return (
    <div className={CONTAINER}>
      <RollingBanner banners={banners} />
    </div>
  );
}

async function Explorer({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  const selected = parseTagParam(params.tags);
  const sort = parseSortParam(params.sort);

  // 두 조회는 서로 기다릴 필요가 없어서 동시에 실행해요.
  const [tags, designs] = await Promise.all([getTags(), getApprovedDesigns()]);
  const results = sortDesigns(filterByTags(designs, selected, tags), sort);

  // 주소에 있지만 실제로는 없는 태그(오타 등)는 칩에서 빼요.
  const appliedTags = selected.flatMap((slug) => tags.find((t) => t.slug === slug) ?? []);

  return (
    <>
      {/* 툴바: 스크롤해도 헤더 바로 아래에 붙어 있어요 (sticky) */}
      <div className="sticky top-14 z-30 bg-canvas lg:top-[72px]">
        <div className={`${CONTAINER} pt-6 pb-3 lg:pt-10 lg:pb-5`}>
          <HomeToolbar
            tags={tags}
            selected={appliedTags.map((t) => t.slug)}
            sort={sort}
            designTagIds={designs.map((d) => d.tagIds)}
          />
        </div>
      </div>

      <div className={CONTAINER}>
        {appliedTags.length > 0 && <AppliedTags tags={appliedTags} sort={sort} />}

        {results.length > 0 ? (
          <MasonryGrid designs={results} />
        ) : (
          <EmptyState hasFilter={appliedTags.length > 0} sort={sort} />
        )}
      </div>
    </>
  );
}

// 적용된 태그 칩 (Figma SCREEN 02 ②): ✕를 누르면 그 태그만 빠지고, [초기화]는 전부 해제
function AppliedTags({ tags, sort }: { tags: Tag[]; sort: SortKey }) {
  const slugs = tags.map((t) => t.slug);
  return (
    <div className="no-scrollbar -mx-4 mb-4 flex items-center gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
      {tags.map((tag) => (
        <Link
          key={tag.id}
          href={homeHref({ tags: slugs.filter((s) => s !== tag.slug), sort })}
          replace // 뒤로가기 기록을 쌓지 않아요
          scroll={false}
          aria-label={`${tag.name} 필터 해제`}
          className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-inverse pr-2 pl-3 text-[13px] leading-[18px] font-medium text-fg-inverse"
        >
          {tag.name}
          <X size={16} {...ICON} />
        </Link>
      ))}
      <Link
        href={homeHref({ tags: [], sort })}
        replace
        scroll={false}
        className="flex shrink-0 items-center gap-1 px-1 text-[13px] leading-[18px] font-medium text-fg-tertiary hover:text-fg-secondary"
      >
        <RotateCcw size={14} {...ICON} />
        초기화
      </Link>
    </div>
  );
}

function EmptyState({ hasFilter, sort }: { hasFilter: boolean; sort: SortKey }) {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <p className="text-base leading-6 text-fg-secondary">
        {hasFilter ? "조건에 맞는 디자인이 없어요" : "아직 등록된 디자인이 없어요"}
      </p>
      {hasFilter && (
        <Link
          href={homeHref({ tags: [], sort })}
          replace
          className="flex h-11 items-center gap-2 rounded-xl bg-muted px-5 text-sm leading-5 font-bold text-fg"
        >
          <RotateCcw size={18} {...ICON} />
          필터 초기화
        </Link>
      )}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className={`${CONTAINER} pt-6 lg:pt-10`}>
      <div className="mb-5 flex justify-between">
        <div className="h-9 w-20 animate-pulse rounded-full bg-surface" />
        <div className="h-9 w-16 animate-pulse rounded-full bg-surface" />
      </div>
      <MasonrySkeleton />
    </div>
  );
}
