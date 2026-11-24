// 배너 목록 (/admin/banners · Figma ADMIN 08)
// 안내 바(노출 규칙 · 노출 중 N / 3) → 표(손잡이 · 순서 · 배너 · 링크 · 노출 · 등록일 · 관리)
import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { ButtonLink, PageHeader } from "@/components/admin/ui";
import { getAdminBanners } from "@/lib/data/admin-banners";
import { BannerTable } from "./banner-table";

export const metadata: Metadata = { title: "배너" };

export default function AdminBannersPage() {
  return (
    <>
      <PageHeader
        title="배너"
        action={
          <ButtonLink href="/admin/banners/new" variant="primary">
            <Plus size={18} strokeWidth={2} aria-hidden />
            등록
          </ButtonLink>
        }
      />
      <Suspense fallback={<div aria-hidden className="h-80 animate-pulse rounded-xl bg-a-muted" />}>
        <BannerList />
      </Suspense>
    </>
  );
}

async function BannerList() {
  const banners = await getAdminBanners();
  return <BannerTable banners={banners} />;
}
