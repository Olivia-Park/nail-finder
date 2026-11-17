// 공지 수정 (/admin/notices/공지번호)
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminNotice } from "@/lib/data/admin-notices";
import { NoticeForm } from "../notice-form";

export default async function EditNoticePage({ params }: PageProps<"/admin/notices/[id]">) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  const notice = await getAdminNotice(id);
  if (!notice) notFound();

  return (
    <section>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-xl font-bold">공지 수정</h1>
        <Link href="/admin/notices" className="text-sm text-zinc-500 hover:underline">
          목록으로
        </Link>
      </div>
      <NoticeForm id={notice.id} initial={notice} />
    </section>
  );
}
