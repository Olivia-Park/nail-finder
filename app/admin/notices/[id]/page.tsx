// 공지 수정 (/admin/notices/공지번호) — 작성 화면과 같은 폼을 "수정 모드"로 써요.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { getAdminNotice } from "@/lib/data/admin-notices";
import { NoticeForm } from "../notice-form";

export const metadata: Metadata = { title: "공지 수정" };

export default async function EditNoticePage({ params }: PageProps<"/admin/notices/[id]">) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  const notice = await getAdminNotice(id);
  if (!notice) notFound();

  return (
    <>
      <PageHeader title="공지 수정" />
      <NoticeForm key={notice.id} notice={notice} />
    </>
  );
}
