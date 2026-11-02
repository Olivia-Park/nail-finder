// 디자인 리스트 (/admin/designs)
// 주소로 상태와 검색어를 받아요. 예) /admin/designs?status=hidden&q=하트
import Image from "next/image";
import Link from "next/link";
import { getAdminDesigns } from "@/lib/data/admin-designs";
import { DESIGN_STATUSES, STATUS_BADGE_CLASS, STATUS_LABELS, isDesignStatus, type DesignStatus } from "@/lib/design-status";
import { RowActions } from "./row-actions";

export default async function AdminDesignsPage({ searchParams }: PageProps<"/admin/designs">) {
  const params = await searchParams;
  const status = isDesignStatus(params.status) ? params.status : null;
  const q = typeof params.q === "string" ? params.q.trim() : "";

  const { rows, counts } = await getAdminDesigns({ status, q });

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">디자인 목록</h1>
        <Link
          href="/admin/designs/new"
          className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          + 등록
        </Link>
      </div>

      {/* 상태 탭 */}
      <nav className="mb-3 flex gap-1 overflow-x-auto text-sm">
        <StatusTab label="전체" count={counts.all} href={tabHref(null, q)} active={status === null} />
        {DESIGN_STATUSES.map((s) => (
          <StatusTab key={s} label={STATUS_LABELS[s]} count={counts[s]} href={tabHref(s, q)} active={status === s} />
        ))}
      </nav>

      {/* 검색: 일반 HTML 폼(GET)이라 제출하면 주소가 ?q=... 로 바뀌어요. 자바스크립트가 필요 없어요. */}
      <form className="mb-4 flex gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <input
          name="q"
          defaultValue={q}
          placeholder="제목으로 검색"
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button type="submit" className="shrink-0 rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700">
          검색
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-12 text-center text-sm text-zinc-500 dark:border-zinc-700">
          {q ? `"${q}" 검색 결과가 없어요.` : "디자인이 없어요."}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-3 py-3">
              <Link href={`/admin/designs/${row.id}`} className="shrink-0">
                {row.thumbnailUrl ? (
                  <Image
                    src={row.thumbnailUrl}
                    alt=""
                    width={56}
                    height={75}
                    className="h-[75px] w-14 rounded-md object-cover"
                  />
                ) : (
                  <div className="h-[75px] w-14 rounded-md bg-zinc-100 dark:bg-zinc-900" />
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE_CLASS[row.status]}`}>
                    {STATUS_LABELS[row.status]}
                  </span>
                  <Link href={`/admin/designs/${row.id}`} className="truncate text-sm font-medium hover:underline">
                    {row.title}
                  </Link>
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  {formatDate(row.createdAt)} · 이미지 {row.imageCount} · 태그 {row.tagCount}
                  {row.sourceType === "ai_generated" && " · AI"}
                </p>
              </div>
              <RowActions id={row.id} title={row.title} status={row.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StatusTab({ label, count, href, active }: { label: string; count: number; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`shrink-0 rounded-full px-3 py-1 ${
        active ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
      }`}
    >
      {label} <span className="opacity-60">{count}</span>
    </Link>
  );
}

function tabHref(status: DesignStatus | null, q: string) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  const query = params.toString();
  return query ? `/admin/designs?${query}` : "/admin/designs";
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "2-digit", month: "2-digit", day: "2-digit" }).format(
    new Date(iso),
  );
}
