// 디자인 등록 (/admin/designs/new · Figma ADMIN 03)
// 서버에서 태그 목록을 가져와 폼에 넘겨줘요. 폼 자체는 브라우저에서 동작해요.
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { getTags } from "@/lib/data/tags";
import { DesignForm } from "../_components/design-form";

export const metadata: Metadata = { title: "디자인 등록" };

export default async function NewDesignPage() {
  const tags = await getTags();
  return (
    <>
      <PageHeader title="디자인 등록" />
      <DesignForm tags={tags} />
    </>
  );
}
