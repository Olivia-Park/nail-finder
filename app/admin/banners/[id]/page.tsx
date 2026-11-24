// 배너 수정 (/admin/banners/배너번호) — 등록 화면과 같은 폼을 "수정 모드"로 써요.
// 이미지는 바꿀 때만 새로 고르면 되고, 고르지 않으면 그대로 유지돼요.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { getAdminBanner } from "@/lib/data/admin-banners";
import { BannerForm } from "../banner-form";

export const metadata: Metadata = { title: "배너 수정" };

export default async function EditBannerPage({ params }: PageProps<"/admin/banners/[id]">) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  const banner = await getAdminBanner(id);
  if (!banner) notFound();

  return (
    <>
      <PageHeader title="배너 수정" />
      <BannerForm key={banner.id} banner={banner} />
    </>
  );
}
