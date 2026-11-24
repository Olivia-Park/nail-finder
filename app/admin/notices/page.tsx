// 공지사항 목록 (/admin/notices · Figma ADMIN 04)
// 표: 순서(고정 · 예약 칩 / 번호) · 제목 · 등록일 · 수정일 · 공개 스위치 · 관리(⋯ 메뉴)
import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { ButtonLink, PageHeader } from "@/components/admin/ui";
import { getAdminNotices } from "@/lib/data/admin-notices";
import { NoticeTable } from "./notice-table";

export const metadata: Metadata = { title: "공지사항" };

export default function AdminNoticesPage() {
  return (
    <>
      <PageHeader
        title="공지사항"
        action={
          <ButtonLink href="/admin/notices/new" variant="primary">
            <Plus size={18} strokeWidth={2} aria-hidden />
            작성
          </ButtonLink>
        }
      />
      <Suspense fallback={<div aria-hidden className="h-80 animate-pulse rounded-xl bg-a-muted" />}>
        <NoticeList />
      </Suspense>
    </>
  );
}

async function NoticeList() {
  const notices = await getAdminNotices();
  return <NoticeTable notices={notices} />;
}
