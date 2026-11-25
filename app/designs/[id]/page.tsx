// 디자인 상세 (/designs/디자인ID)
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DesignGallery } from "@/components/design-gallery";
import { DesignStats } from "@/components/design-stats";
import { SaveButton } from "@/components/save-button";
import { SiteHeader } from "@/components/site-header";
import { getDesign } from "@/lib/data/designs";
import { getTags } from "@/lib/data/tags";
import { homeHref } from "@/lib/design-filter";
import { isPersonCredit, isStockCredit } from "@/lib/design-source";
import { BackButton } from "./back-button";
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
      {/* 사진: 1장이면 원래 비율 그대로, 2~3장이면 넘겨 보는 캐러셀 (components/design-gallery.tsx)
          왼쪽 위에 뒤로가기 버튼을 사진 위에 겹쳐 둬요. */}
      <div className="relative">
        <DesignGallery images={design.images} title={design.title} />
        <BackButton className="absolute top-3 left-3" />
      </div>

      <div className="mt-5">
        {design.sourceType === "ai_generated" && (
          <span className="mb-2 inline-block rounded-full bg-point/15 px-2.5 py-0.5 text-xs font-medium text-point">AI 시안</span>
        )}
        <h1 className="text-xl leading-7 font-bold">{design.title}</h1>
        {/* 조회수(눈) · 찜 수(하트) */}
        <div className="mt-2">
          <DesignStats designId={design.id} viewCount={design.viewCount} saveCount={design.saveCount} variant="detail" />
        </div>
        {design.description && <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-fg-secondary">{design.description}</p>}
      </div>

      {designTags.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {designTags.map((tag) => (
            <li key={tag.id}>
              <Link href={homeHref({ tags: [tag.slug] })} className="block rounded-full bg-muted px-3 py-1 text-sm text-fg-secondary hover:text-fg">
                #{tag.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* 출처: 기여자 · 네일리스트 이름은 DB에 가린 값(박*원)으로만 저장돼 있어요. */}
      {isPersonCredit(design.credit) && (
        <p className="mt-6 text-xs text-fg-tertiary">
          {design.sourceType === "nailist" ? "시술 · 사진" : "사진 제공"}: {design.credit.name}
          {design.sourceType === "nailist" ? " 네일리스트" : " 님"}
          {design.credit.shopName && ` · ${design.credit.shopName}`}
          {design.credit.nailistName && ` · 시술 ${design.credit.nailistName} 네일리스트`}
        </p>
      )}
      {isStockCredit(design.credit) && (
        <p className="mt-6 text-xs text-fg-tertiary">
          사진:{" "}
          <a href={design.credit.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {design.credit.author ? `${design.credit.author} / ${design.credit.site}` : design.credit.site}
          </a>
        </p>
      )}

      {/* 하단 버튼 한 줄 (가오픈 피드백 · 2026-11-25)
          [♡ 찜] [공유] [네일샵에서 보여주기 ━━━━]
          - 핵심 행동인 "보여주기"를 가장 넓게, 오른손 엄지가 닿기 쉬운 오른쪽에 둬요.
          - 찜 · 공유는 누구나 아는 아이콘이라 글자 없이 정사각 버튼으로 줄여서 한 줄에 담았어요.
            → 두 줄일 때보다 화면 아래를 덜 가려서 사진이 더 많이 보여요. */}
      <div className="sticky bottom-0 -mx-4 mt-8 flex items-center gap-2 border-t border-line bg-canvas/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <SaveButton designId={design.id} variant="detail" />
        <ShareButton title={design.title} className={iconButton} />
        <Link
          href={`/designs/${design.id}/show`}
          className="flex h-[52px] flex-1 items-center justify-center rounded-xl bg-inverse px-4 text-base leading-6 font-bold text-fg-inverse"
        >
          네일샵에서 보여주기
        </Link>
      </div>
    </article>
  );
}

// 하단 정사각 아이콘 버튼 (찜 · 공유 공통 모양)
const iconButton =
  "flex size-[52px] shrink-0 items-center justify-center rounded-xl border border-line text-fg transition-colors hover:bg-hover";

function DetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] w-full rounded-2xl bg-surface" />
      <div className="mt-5 h-6 w-2/3 rounded bg-surface" />
      <div className="mt-3 h-4 w-full rounded bg-surface" />
    </div>
  );
}
