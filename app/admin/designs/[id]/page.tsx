// 디자인 수정 (/admin/designs/디자인ID)
// 폴더 이름의 [id]는 "주소의 이 자리에 오는 값을 id라는 이름으로 받는다"는 뜻이에요. (동적 경로)
// 등록 화면과 같은 폼을 "수정 모드"로 써요.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { getAdminDesign } from "@/lib/data/admin-designs";
import { getTags } from "@/lib/data/tags";
import { DesignForm } from "../_components/design-form";

export const metadata: Metadata = { title: "디자인 수정" };

export default async function EditDesignPage({ params }: PageProps<"/admin/designs/[id]">) {
  const { id } = await params;

  // 주소에 엉뚱한 값이 오면 DB 조회 전에 404로 보내요. (uuid 형식이 아니면 DB가 에러를 내요)
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [design, tags] = await Promise.all([getAdminDesign(id), getTags()]);
  if (!design) notFound();

  return (
    <>
      <PageHeader title="디자인 수정" />
      {/* key: 다른 디자인으로 이동하면 폼을 새로 만들어요. */}
      <DesignForm key={design.id} tags={tags} design={design} />
    </>
  );
}
