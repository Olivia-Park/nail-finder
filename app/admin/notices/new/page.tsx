// 공지 작성 (/admin/notices/new)
import Link from "next/link";
import { NoticeForm } from "../notice-form";

export default function NewNoticePage() {
  return (
    <section>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-xl font-bold">공지 작성</h1>
        <Link href="/admin/notices" className="text-sm text-zinc-500 hover:underline">
          목록으로
        </Link>
      </div>
      <NoticeForm />
    </section>
  );
}
