// 배너 수정 (/admin/banners/배너번호)
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminBanner } from "@/lib/data/admin-banners";
import { BannerForm } from "../banner-form";

export default async function EditBannerPage({ params }: PageProps<"/admin/banners/[id]">) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  const banner = await getAdminBanner(id);
  if (!banner) notFound();

  return (
    <section>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-xl font-bold">배너 수정</h1>
        <Link href="/admin/banners" className="text-sm text-zinc-500 hover:underline">
          목록으로
        </Link>
      </div>
      <p className="mb-6 text-xs text-zinc-500">이미지는 바꿀 것만 새로 고르면 돼요. 고르지 않은 이미지는 그대로 유지돼요.</p>
      <BannerForm id={banner.id} initial={banner} />
    </section>
  );
}
