// 디자인 목록 (/admin/designs · Figma ADMIN 02)
// 상태 탭 → 검색(검색어 · 기간) → 표(썸네일 · 제목 · 등록일 · 수정일 · 공개 스위치 · 관리) → 페이지 번호
// 검색 조건은 모두 주소에 담겨요. (lib/admin-design-query.ts)
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { Pagination } from "@/components/admin/pagination";
import { ButtonLink, PageHeader } from "@/components/admin/ui";
import { PAGE_SIZE, designListHref, parseDesignListQuery, type DesignListQuery } from "@/lib/admin-design-query";
import { getAdminDesignList } from "@/lib/data/admin-designs";
import { DESIGN_STATUSES, STATUS_LABELS, type DesignStatus } from "@/lib/design-status";
import { DesignTable } from "./design-table";
import { SearchPanel } from "./search-panel";

export const metadata: Metadata = { title: "디자인" };

export default function AdminDesignsPage({ searchParams }: PageProps<"/admin/designs">) {
  return (
    <>
      <PageHeader
        title="디자인"
        action={
          <ButtonLink href="/admin/designs/new" variant="primary">
            <Plus size={18} strokeWidth={2} aria-hidden />
            등록
          </ButtonLink>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <DesignList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function DesignList({ searchParams }: { searchParams: PageProps<"/admin/designs">["searchParams"] }) {
  const query = parseDesignListQuery(await searchParams);
  const { rows, total, counts } = await getAdminDesignList(query);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(query.q || query.from || query.to);

  return (
    <>
      <StatusTabs query={query} counts={counts} />
      {/* key: 주소가 바뀌면(뒤로가기 등) 검색창 입력값도 주소에 맞게 다시 채워요. */}
      <SearchPanel key={designListHref({ ...query, status: null, page: 1 })} query={query} />
      <p className="mt-8 mb-3 text-[15px] leading-[22px] text-a-fg-secondary">
        총 <strong className="font-bold text-a-fg">{total.toLocaleString("ko-KR")}</strong>개
      </p>
      <DesignTable rows={rows} emptyText={filtered ? "조건에 맞는 디자인이 없어요." : "아직 등록된 디자인이 없어요."} />
      <Pagination page={Math.min(query.page, totalPages)} totalPages={totalPages} hrefFor={(page) => designListHref({ ...query, page })} />
    </>
  );
}

// 상태 탭: 전체 · 공개 · 검수 대기 · 숨김 · 반려 + 개수. 선택된 탭은 검정 굵은 글씨 + 아래 2px 검정 줄
function StatusTabs({ query, counts }: { query: DesignListQuery; counts: Record<DesignStatus | "all", number> }) {
  const tabs: { status: DesignStatus | null; label: string; count: number }[] = [
    { status: null, label: "전체", count: counts.all },
    ...DESIGN_STATUSES.map((s) => ({ status: s, label: STATUS_LABELS[s], count: counts[s] })),
  ];
  return (
    <nav aria-label="상태" className="mb-6 flex gap-5 overflow-x-auto border-b border-a-line whitespace-nowrap md:gap-7">
      {tabs.map((tab) => {
        const active = query.status === tab.status;
        return (
          <Link
            key={tab.label}
            href={designListHref({ ...query, status: tab.status, page: 1 })}
            aria-current={active ? "page" : undefined}
            className={`-mb-px flex h-12 items-center gap-1.5 border-b-2 text-base leading-6 ${
              active ? "border-a-inverse font-bold text-a-fg" : "border-transparent text-a-fg-secondary hover:text-a-fg"
            }`}
          >
            {tab.label}
            <span className={`tabular-nums ${active ? "text-a-fg" : "text-a-fg-tertiary"}`}>{tab.count.toLocaleString("ko-KR")}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="h-12 animate-pulse rounded bg-a-muted" />
      <div className="h-36 animate-pulse rounded-xl bg-a-muted" />
      <div className="h-80 animate-pulse rounded-xl bg-a-muted" />
    </div>
  );
}
