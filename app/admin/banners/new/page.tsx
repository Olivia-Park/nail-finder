// 배너 등록 (/admin/banners/new)
import Link from "next/link";
import { BannerForm } from "../banner-form";

export default function NewBannerPage() {
  return (
    <section>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-xl font-bold">배너 등록</h1>
        <Link href="/admin/banners" className="text-sm text-zinc-500 hover:underline">
          목록으로
        </Link>
      </div>
      <BannerForm />
    </section>
  );
}
