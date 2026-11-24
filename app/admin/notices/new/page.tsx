// 공지 작성 (/admin/notices/new · Figma ADMIN 05)
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { NoticeForm } from "../notice-form";

export const metadata: Metadata = { title: "공지 작성" };

export default function NewNoticePage() {
  return (
    <>
      <PageHeader title="공지 작성" />
      <NoticeForm />
    </>
  );
}
