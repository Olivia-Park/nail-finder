// 디자인 상세 (/designs/디자인ID)
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SaveButton } from "@/components/save-button";
import { SiteHeader } from "@/components/site-header";
import { getDesign } from "@/lib/data/designs";
import { getTags } from "@/lib/data/tags";
import { homeHref } from "@/lib/design-filter";
import { isPersonCredit, isStockCredit } from "@/lib/design-source";
import { ShareButton } from "./share-button";
import { ViewCounter } from "./view-counter";

// 페이지 제목과 "공유 미리보기"(카카오톡·인스타 등에 링크를 붙였을 때 뜨는 카드) 정보
export async function generateMetadata({ params }: PageProps<"/designs/[id]">): Promise<Metadata> {
  const { id } = await params;
  const design = await getDesign(id);
  if (!design) return { title: "디자인을 찾을 수 없어요" };

  const description = design.description ?? `${design.title} · 네일샵에서 보여주기 좋은 디자인`;
  const cover = design.image;
  return {
    title: design.title,
    description,
    openGraph: {
      title: design.title,
      description,
      type: "article",
      images: [{ url: cover.url, width: cover.width, height: cover.height, alt: design.title }],
    },
  };
}

export default function DesignPage({ params }: PageProps<"/designs/[id]">) {
  // params(주소의 id)는 요청마다 달라서 Suspense 안에서 읽어요.
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-xl px-4 pt-4 pb-16">
        <Suspense fallback={<DetailSkeleton />}>
          <DesignDetail params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function DesignDetail({ params }: { params: PageProps<"/designs/[id]">["params"] }) {
  const { id } = await params;
  const [design, tags] = await Promise.all([getDesign(id), getTags()]);
  if (!design) notFound(); // 없는 디자인이거나 숨김 처리된 디자인이면 404

  const designTags = tags.filter((t) => design.tagIds.includes(t.id));

  return (
    <article>
      <ViewCounter designId={design.id} />
      {/* 사진은 원래 비율 그대로 보여줘요. (핀터레스트처럼) */}
      <div className="overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-900">
        <Image
          src={design.image.url}
          alt={design.title}
          width={design.image.width}
          height={design.image.height}
          sizes="(max-width: 640px) 100vw, 576px"
          preload
          className="h-auto w-full"
        />
      </div>

      <div className="mt-5">
        {design.sourceType === "ai_generated" && (
          <span className="mb-2 inline-block rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-800 dark:bg-violet-950 dark:text-violet-200">
            AI 시안
          </span>
        )}
        <h1 className="text-xl font-bold">{design.title}</h1>
        {design.description && <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-zinc-600 dark:text-zinc-400">{design.description}</p>}
      </div>

      {designTags.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {designTags.map((tag) => (
            <li key={tag.id}>
              <Link
                href={homeHref({ tags: [tag.slug] })}
                className="block rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                #{tag.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* 하단 버튼: 보여주기 모드가 이 서비스의 핵심이라 가장 크게 */}
      <div className="sticky bottom-0 -mx-4 mt-8 border-t border-zinc-100 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur dark:border-zinc-900 dark:bg-black/90">
        <Link
          href={`/designs/${design.id}/show`}
          className="block rounded-xl bg-zinc-900 px-4 py-3.5 text-center font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          네일샵에서 보여주기
        </Link>
        <div className="mt-2 flex gap-2">
          <SaveButton designId={design.id} variant="detail" />
          <ShareButton title={design.title} />
          <Link href="/" className="flex-1 rounded-xl border border-zinc-300 px-4 py-3 text-center text-sm font-medium dark:border-zinc-700">
            다른 디자인 보기
          </Link>
        </div>
      </div>

      {/* 출처: 기여자 · 네일리스트 이름은 DB에 가린 값(박*원)으로만 저장돼 있어요. */}
      {isPersonCredit(design.credit) && (
        <p className="mt-6 text-xs text-zinc-400">
          {design.sourceType === "nailist" ? "시술 · 사진" : "사진 제공"}: {design.credit.name}
          {design.sourceType === "nailist" ? " 네일리스트" : " 님"}
          {design.credit.shopName && ` · ${design.credit.shopName}`}
          {design.credit.nailistName && ` · 시술 ${design.credit.nailistName} 네일리스트`}
        </p>
      )}
      {isStockCredit(design.credit) && (
        <p className="mt-6 text-xs text-zinc-400">
          사진:{" "}
          <a href={design.credit.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {design.credit.author ? `${design.credit.author} / ${design.credit.site}` : design.credit.site}
          </a>
        </p>
      )}
    </article>
  );
}

function DetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] w-full rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
      <div className="mt-5 h-6 w-2/3 rounded bg-zinc-100 dark:bg-zinc-900" />
      <div className="mt-3 h-4 w-full rounded bg-zinc-100 dark:bg-zinc-900" />
    </div>
  );
}
