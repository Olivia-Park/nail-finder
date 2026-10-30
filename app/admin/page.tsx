// 관리자 홈 (/admin)
import Link from "next/link";

export default function AdminHome() {
  return (
    <section>
      <h1 className="text-xl font-bold">관리자 홈</h1>
      <ul className="mt-6 flex flex-col gap-2 text-sm">
        <li>
          <Link
            href="/admin/designs/new"
            className="block rounded-lg border border-zinc-300 px-4 py-3 font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            디자인 등록 →
          </Link>
        </li>
        <li className="rounded-lg border border-dashed border-zinc-300 px-4 py-3 text-zinc-400 dark:border-zinc-700">
          디자인 관리·승인 (다음 단계에서 만들어요)
        </li>
      </ul>
    </section>
  );
}
