// 디자인 등록 페이지 (/admin/designs/new)
// 서버에서 태그 목록을 가져와 폼에 넘겨줘요. 폼 자체는 브라우저에서 동작해요.
import Link from "next/link";
import { getTags } from "@/lib/data/tags";
import { DesignForm } from "./design-form";

export default async function NewDesignPage() {
  const tags = await getTags();

  return (
    <section>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-xl font-bold">디자인 등록</h1>
        <Link href="/admin" className="text-sm text-zinc-500 hover:underline">
          관리자 홈
        </Link>
      </div>
      <DesignForm tags={tags} />
    </section>
  );
}
