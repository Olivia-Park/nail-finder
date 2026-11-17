// 롤링 배너 관리 (/admin/banners)
// 위에 있을수록 먼저 보여요. 노출은 최대 3장까지예요.
import Link from "next/link";
import { getAdminBanners } from "@/lib/data/admin-banners";
import { BannerRowActions } from "./row-actions";

export default async function AdminBannersPage() {
  const banners = await getAdminBanners();
  const activeCount = banners.filter((b) => b.isActive).length;

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-xl font-bold">배너</h1>
        <Link
          href="/admin/banners/new"
          className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          + 등록
        </Link>
      </div>
      <p className="mb-4 text-xs text-zinc-500">
        노출 중 {activeCount} / 3장 · 위에 있는 배너부터 4초마다 넘어가요.
      </p>

      {banners.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-12 text-center text-sm text-zinc-500 dark:border-zinc-700">
          배너가 없어요. 등록하면 홈 화면 위쪽에 보여요.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
          {banners.map((b, index) => (
            <li key={b.id} className={`flex items-center gap-3 py-3 ${b.isActive ? "" : "opacity-60"}`}>
              <Link href={`/admin/banners/${b.id}`} className="w-32 shrink-0 sm:w-48">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.pcImageUrl} alt="" className="aspect-[4/1] w-full rounded-md bg-zinc-100 object-cover dark:bg-zinc-900" />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {!b.isActive && (
                    <span className="shrink-0 rounded bg-zinc-200 px-1.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      숨김
                    </span>
                  )}
                  <Link href={`/admin/banners/${b.id}`} className="truncate text-sm font-medium hover:underline">
                    {b.title}
                  </Link>
                </div>
                <p className="mt-1 truncate text-xs text-zinc-500">{b.linkUrl ?? "링크 없음"}</p>
              </div>
              <BannerRowActions
                id={b.id}
                title={b.title}
                isActive={b.isActive}
                isFirst={index === 0}
                isLast={index === banners.length - 1}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
