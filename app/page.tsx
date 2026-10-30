// 홈 화면: 태그로 디자인을 걸러 보는 곳이에요.
//
// 선택한 태그는 주소에 저장돼요. 예) /?tags=red,round
// 이렇게 하면 새로고침해도 필터가 유지되고, 링크를 카톡으로 보내면 같은 결과를 볼 수 있어요.
//
// 주소의 값(searchParams)은 요청마다 달라서 <Suspense> 안에서 읽어요.
// 제목 같은 고정 부분은 미리 만들어 둔 HTML로 즉시 보이고, 목록은 이어서 채워져요.
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getApprovedDesigns, type DesignCard } from "@/lib/data/designs";
import { getTags, TAG_CATEGORY_LABELS, type Tag, type TagCategory } from "@/lib/data/tags";
import { filterByTags, parseTagParam, toggleTagHref } from "@/lib/design-filter";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 pb-16">
      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight">nail-finder</h1>
        <p className="mt-1 text-sm text-zinc-500">네일샵에서 보여줄 디자인을 찾아보세요.</p>
      </header>
      <Suspense fallback={<ExplorerSkeleton />}>
        <Explorer searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Explorer({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  const selected = parseTagParam(params.tags);

  // 두 조회는 서로 기다릴 필요가 없어서 동시에 실행해요.
  const [tags, designs] = await Promise.all([getTags(), getApprovedDesigns()]);
  const results = filterByTags(designs, selected, tags);

  return (
    <>
      <TagFilter tags={tags} selected={selected} />
      <div className="mt-6 mb-3 flex items-center justify-between text-sm">
        <p className="text-zinc-500">
          디자인 <strong className="text-zinc-900 dark:text-zinc-100">{results.length}</strong>개
        </p>
        {selected.length > 0 && (
          <Link href="/" scroll={false} className="text-zinc-500 underline-offset-2 hover:underline">
            필터 초기화
          </Link>
        )}
      </div>
      {results.length > 0 ? (
        <DesignGrid designs={results} />
      ) : (
        <div className="rounded-xl border border-dashed border-zinc-300 px-4 py-16 text-center text-sm text-zinc-500 dark:border-zinc-700">
          조건에 맞는 디자인이 아직 없어요.
          <br />
          태그를 몇 개 빼 보세요.
        </div>
      )}
    </>
  );
}

function TagFilter({ tags, selected }: { tags: Tag[]; selected: string[] }) {
  const categories = Object.keys(TAG_CATEGORY_LABELS) as TagCategory[];
  return (
    <div className="flex flex-col gap-2.5">
      {categories.map((category) => (
        <div key={category} className="flex items-center gap-3">
          <span className="w-10 shrink-0 text-xs font-medium text-zinc-500">{TAG_CATEGORY_LABELS[category]}</span>
          {/* 휴대폰에서 줄이 길어지지 않게 가로로 스크롤돼요. */}
          <div className="-mr-4 flex gap-1.5 overflow-x-auto pr-4 [scrollbar-width:none]">
            {tags
              .filter((tag) => tag.category === category)
              .map((tag) => {
                const on = selected.includes(tag.slug);
                return (
                  <Link
                    key={tag.id}
                    href={toggleTagHref(selected, tag.slug)}
                    scroll={false} // 태그를 누를 때마다 맨 위로 튀지 않게
                    aria-pressed={on}
                    className={`shrink-0 rounded-full border px-3 py-1 text-sm whitespace-nowrap transition-colors ${
                      on
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                        : "border-zinc-300 hover:border-zinc-500 dark:border-zinc-700"
                    }`}
                  >
                    {tag.name}
                  </Link>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
}

function DesignGrid({ designs }: { designs: DesignCard[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {designs.map((design, index) => (
        <li key={design.id}>
          <div className="relative overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-900">
            {/* next/image: 화면 크기에 맞는 크기로 줄인 이미지를 자동으로 만들어 보내줘요. */}
            <Image
              src={design.imageUrl}
              alt={design.title}
              width={design.width}
              height={design.height}
              sizes="(max-width: 640px) 50vw, 240px"
              className="aspect-[3/4] w-full object-cover"
              preload={index < 4} // 첫 화면에 보이는 카드는 먼저 불러와요.
            />
            {design.imageCount > 1 && (
              <span className="absolute top-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
                +{design.imageCount - 1}
              </span>
            )}
          </div>
          <p className="mt-1.5 truncate text-sm">{design.title}</p>
        </li>
      ))}
    </ul>
  );
}

function ExplorerSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-7 rounded-full bg-zinc-100 dark:bg-zinc-900" />
        ))}
      </div>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] rounded-xl bg-zinc-100 dark:bg-zinc-900" />
        ))}
      </div>
    </div>
  );
}
