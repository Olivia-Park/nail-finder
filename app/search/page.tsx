// 검색 화면 (Figma SCREEN 05) · /search?q=검색어
// - 검색어가 없으면: 최근 검색어 + 인기 태그
// - 검색어가 있으면: 홈과 같은 사진 그리드로 결과 표시 (없으면 안내 문구 + 인기 태그)
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MasonryGrid, MasonrySkeleton } from "@/components/masonry-grid";
import { RecentSearches } from "@/components/search/recent-searches";
import { SearchBar } from "@/components/search/search-bar";
import { getApprovedDesigns } from "@/lib/data/designs";
import { getTags } from "@/lib/data/tags";
import { filterByQuery, homeHref, parseQueryParam, popularTags } from "@/lib/design-filter";
import { CONTAINER } from "@/lib/site";
import type { Tag } from "@/lib/tag-types";

export const metadata: Metadata = { title: "검색" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense fallback={<SearchBar initialQuery="" />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const q = parseQueryParam((await searchParams).q);
  const [tags, designs] = await Promise.all([getTags(), getApprovedDesigns()]);
  const popular = popularTags(designs, tags, 10);

  // key={q}: 검색어가 바뀌면 검색창을 새로 그려서 입력값을 맞춰요.
  const bar = <SearchBar key={q} initialQuery={q} />;

  if (!q) {
    return (
      <>
        {bar}
        <main className={`${CONTAINER} flex-1 md:max-w-[720px]`}>
          <div className="px-1">
            <RecentSearches />
            <PopularTags tags={popular} />
          </div>
        </main>
      </>
    );
  }

  const results = filterByQuery(designs, q, tags);

  return (
    <>
      {bar}
      <main className={`${CONTAINER} flex-1 pb-10`}>
        {results.length > 0 ? (
          <>
            <p className="py-4 text-sm leading-5 text-fg-secondary">
              <strong className="font-bold text-fg">‘{q}’</strong> 검색 결과 {results.length}개
            </p>
            <Suspense fallback={<MasonrySkeleton />}>
              <MasonryGrid designs={results} />
            </Suspense>
          </>
        ) : (
          <div className="mx-auto md:max-w-[720px]">
            <p className="py-16 text-center text-base leading-6 text-fg-secondary">
              ‘{q}’ 검색 결과가 없어요
              <br />
              <span className="text-sm text-fg-tertiary">다른 단어로 검색하거나 인기 태그를 둘러보세요</span>
            </p>
            <PopularTags tags={popular} />
          </div>
        )}
      </main>
    </>
  );
}

// 인기 태그 (Figma SCREEN 05 ③): 공개된 디자인에 가장 많이 붙은 태그 10개.
// 누르면 그 태그로 필터가 걸린 홈으로 이동해요.
function PopularTags({ tags }: { tags: Tag[] }) {
  if (tags.length === 0) return null;
  return (
    <section className="flex flex-col gap-4 py-6">
      <h2 className="text-[17px] leading-6 font-bold tracking-[-0.005em]">인기 태그</h2>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <Link
            key={tag.id}
            href={homeHref({ tags: [tag.slug] })}
            className="flex h-9 items-center rounded-full bg-muted px-4 text-sm leading-5 font-medium text-fg hover:bg-[#3a3a3c]"
          >
            #{tag.name}
          </Link>
        ))}
      </div>
    </section>
  );
}
