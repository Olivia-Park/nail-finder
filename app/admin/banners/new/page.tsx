// 배너 등록 (/admin/banners/new · Figma ADMIN 06)
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { BannerForm } from "../banner-form";

export const metadata: Metadata = { title: "배너 등록" };

export default function NewBannerPage() {
  return (
    <>
      <PageHeader title="배너 등록" />
      <BannerForm />
    </>
  );
}
