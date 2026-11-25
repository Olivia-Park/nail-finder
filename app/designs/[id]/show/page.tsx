// 보여주기 모드 (/designs/디자인ID/show)
// 별도 주소로 만든 이유: 휴대폰의 "뒤로 가기"를 누르면 자연스럽게 상세 화면으로 돌아가요.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDesign } from "@/lib/data/designs";
import { ShowMode } from "./show-mode";

export const metadata: Metadata = {
  title: "보여주기",
  robots: { index: false }, // 검색 엔진에는 상세 페이지만 노출해요.
};

export default function ShowPage({ params }: PageProps<"/designs/[id]/show">) {
  return (
    <div className="min-h-dvh bg-black">
      <Suspense>
        <ShowContent params={params} />
      </Suspense>
    </div>
  );
}

async function ShowContent({ params }: { params: PageProps<"/designs/[id]/show">["params"] }) {
  const { id } = await params;
  const design = await getDesign(id);
  if (!design) notFound();

  return <ShowMode title={design.title} images={design.images} backHref={`/designs/${design.id}`} />;
}
