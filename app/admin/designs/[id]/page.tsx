// 디자인 수정 (/admin/designs/디자인ID)
// 폴더 이름의 [id]는 "주소의 이 자리에 오는 값을 id라는 이름으로 받는다"는 뜻이에요. (동적 경로)
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminDesign } from "@/lib/data/admin-designs";
import { getTags } from "@/lib/data/tags";
import { EditForm } from "./edit-form";

export default async function EditDesignPage({ params }: PageProps<"/admin/designs/[id]">) {
  const { id } = await params;

  // 주소에 엉뚱한 값이 오면 DB 조회 전에 404로 보내요. (uuid 형식이 아니면 DB가 에러를 내요)
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [design, tags] = await Promise.all([getAdminDesign(id), getTags()]);
  if (!design) notFound();

  return (
    <section>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-xl font-bold">디자인 수정</h1>
        <Link href="/admin/designs" className="text-sm text-zinc-500 hover:underline">
          목록으로
        </Link>
      </div>
      <EditForm design={design} tags={tags} />
    </section>
  );
}
