// 홈 화면: 검색과 태그로 디자인을 걸러 보는 곳이에요.
//
// 검색어와 선택한 태그는 주소에 저장돼요. 예) /?q=웨딩&tags=red,round
// 이렇게 하면 새로고침해도 유지되고, 링크를 카톡으로 보내면 같은 결과를 볼 수 있어요.
//
// 주소의 값(searchParams)은 요청마다 달라서 <Suspense> 안에서 읽어요.
// 헤더 같은 고정 부분은 미리 만들어 둔 HTML로 즉시 보이고, 목록은 이어서 채워져요.
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { getApprovedDesigns, type DesignCard } from "@/lib/data/designs";
import { getTags, TAG_CATEGORY_LABELS, type Tag, type TagCategory } from "@/lib/data/tags";
import { filterByQuery, filterByTags, homeHref, parseQueryParam, parseTagParam, toggleTagHref } from "@/lib/design-filter";
import { SITE } from "@/lib/site";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pt-5 pb-16">
        <p className="mb-5 text-sm text-zinc-500">{SITE.tagline}</p>
        <Suspense fallback={<ExplorerSkeleton />}>
          <Explorer searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Explorer({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  const selected = parseTagParam(params.tags);
  const q = parseQueryParam(params.q);

  // 두 조회는 서로 기다릴 필요가 없어서 동시에 실행해요.
  const [tags, designs] = await Promise.all([getTags(), getApprovedDesigns()]);
  const results = filterByTags(filterByQuery(designs, q, tags), selected, tags);

  return (
    <>
      {q && (
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 py-1 pr-1 pl-3 text-sm dark:bg-zinc-900">
            검색: <strong>{q}</strong>
            <Link
              href={homeHref({ q: "", tags: selected })}
              aria-label="검색어 지우기"
              className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              ✕
            </Link>
          </span>
        </div>
      )}
      <TagFilter tags={tags} selected={selected} q={q} />
      <div className="mt-6 mb-3 flex items-center justify-between text-sm">
        <p className="text-zinc-500">
          디자인 <strong className="text-zinc-900 dark:text-zinc-100">{results.length}</strong>개
        </p>
        {(selected.length > 0 || q) && (
          <Link href="/" scroll={false} className="text-zinc-500 underline-offset-2 hover:underline">
            전체 초기화
          </Link>
        )}
      </div>
      {results.length > 0 ? (
        <DesignGrid designs={results} />
      ) : (
        <div className="rounded-xl border border-dashed border-zinc-300 px-4 py-16 text-center text-sm text-zinc-500 dark:border-zinc-700">
          조건에 맞는 디자인이 아직 없어요.
          <br />
          {q ? "다른 검색어로 찾아보거나 태그를 빼 보세요." : "태그를 몇 개 빼 보세요."}
        </div>
      )}
    </>
  );
}

function TagFilter({ tags, selected, q }: { tags: Tag[]; selected: string[]; q: string }) {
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
                    href={toggleTagHref(selected, tag.slug, q)}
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

// 핀터레스트처럼 사진 원래 비율 그대로 보여주는 "벽돌 쌓기(masonry)" 배치예요.
// 카드를 순서대로 "지금 가장 짧은 열"에 넣어서 열 높이가 고르게 맞춰져요.
// 휴대폰은 2열, 넓은 화면은 3열이라 두 가지 배치를 만들어 두고 화면 크기에 맞는 것만 보여줘요.
function DesignGrid({ designs }: { designs: DesignCard[] }) {
  return (
    <>
      <Masonry designs={designs} columns={2} className="flex sm:hidden" sizes="50vw" />
      <Masonry designs={designs} columns={3} className="hidden sm:flex" sizes="240px" />
    </>
  );
}

function Masonry({ designs, columns, className, sizes }: { designs: DesignCard[]; columns: number; className: string; sizes: string }) {
  return (
    <div className={`items-start gap-3 ${className}`}>
      {toColumns(designs, columns).map((column, c) => (
        <ul key={c} className="flex min-w-0 flex-1 flex-col gap-4">
          {column.map(({ design }) => (
            <li key={design.id}>
              <DesignCardView design={design} sizes={sizes} />
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

// 화면에 숨겨진 쪽 배치(display:none)의 이미지는 브라우저가 내려받지 않아요. (지연 로딩)
// 그래서 같은 카드를 두 번 그려도 실제 이미지 요청은 한 번이에요.
function DesignCardView({ design, sizes }: { design: DesignCard; sizes: string }) {
  return (
    <Link href={`/designs/${design.id}`} className="group block">
      <div className="overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-900">
        {/* next/image: 화면 크기에 맞는 크기로 줄인 이미지를 자동으로 만들어 보내줘요. */}
        <Image
          src={design.image.url}
          alt={design.title}
          width={design.image.width}
          height={design.image.height}
          sizes={sizes}
          className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <p className="mt-1.5 truncate px-0.5 text-sm">{design.title}</p>
    </Link>
  );
}

// 카드들을 n개의 열로 나눠요. 각 카드는 "가장 짧은 열"로 들어가요.
// 높이는 사진의 세로/가로 비율 + 제목 한 줄 높이(대략)로 계산해요.
function toColumns(designs: DesignCard[], n: number) {
  const columns: { design: DesignCard }[][] = Array.from({ length: n }, () => []);
  const heights = new Array<number>(n).fill(0);
  designs.forEach((design) => {
    const shortest = heights.indexOf(Math.min(...heights));
    columns[shortest].push({ design });
    heights[shortest] += design.image.height / design.image.width + 0.15;
  });
  return columns;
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
          <div key={i} className={`rounded-2xl bg-zinc-100 dark:bg-zinc-900 ${i % 3 === 1 ? "aspect-square" : "aspect-[3/4]"}`} />
        ))}
      </div>
    </div>
  );
}
