// 공지사항 관리 (/admin/notices)
// 상단 고정 → 최신순. 비공개 · 예약 공지도 모두 보여요.
import Link from "next/link";
import { getAdminNotices } from "@/lib/data/admin-notices";
import { formatNoticeDate } from "@/lib/notice-format";
import { NoticeRowActions } from "./row-actions";

export default async function AdminNoticesPage() {
  const notices = await getAdminNotices();

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">공지사항</h1>
        <Link
          href="/admin/notices/new"
          className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          + 작성
        </Link>
      </div>

      {notices.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-12 text-center text-sm text-zinc-500 dark:border-zinc-700">
          아직 공지사항이 없어요.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
          {notices.map((n) => {
            const scheduled = n.isPublished && n.isScheduled;
            return (
              <li key={n.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {n.isPinned && <Badge className="bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-300">고정</Badge>}
                    {!n.isPublished && <Badge className="bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">비공개</Badge>}
                    {scheduled && <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">예약</Badge>}
                    <Link href={`/admin/notices/${n.id}`} className="truncate text-sm font-medium hover:underline">
                      {n.title}
                    </Link>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">게시일 {formatNoticeDate(n.publishedAt)}</p>
                </div>
                <NoticeRowActions id={n.id} title={n.title} isPublished={n.isPublished} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium ${className}`}>{children}</span>;
}
