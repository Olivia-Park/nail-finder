// 공지사항 (/notice · Figma SCREEN 10 · 11)
// 별도 상세 페이지 없이 목록에서 바로 펼쳐 읽는 아코디언이에요.
// /notice?open=12 로 들어오면 12번 공지가 열린 채로 보여요.
import type { Metadata } from "next";
import { Suspense } from "react";
import { SubHeader } from "@/components/site-header";
import { NoticeList } from "@/components/notice/notice-list";
import { getPublishedNotices } from "@/lib/data/notices";

export const metadata: Metadata = {
  title: "공지사항",
  description: "Naily 운영 소식과 새 기능을 알려드려요.",
};

export default function NoticePage({ searchParams }: PageProps<"/notice">) {
  return (
    <>
      <SubHeader title="공지사항" narrow />
      {/* PC에서는 목록을 720px로 가운데 정렬해요. */}
      <main className="mx-auto w-full max-w-[720px] flex-1 pb-16 lg:pt-4">
        <Suspense fallback={<NoticeSkeleton />}>
          <Notices searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Notices({ searchParams }: { searchParams: PageProps<"/notice">["searchParams"] }) {
  const [{ open }, notices] = await Promise.all([searchParams, getPublishedNotices()]);
  const openId = typeof open === "string" && /^\d+$/.test(open) ? Number(open) : null;
  // key: 주소의 open 값이 바뀌어 다시 들어오면(예: 다른 공유 링크) 열림 상태를 새로 정해요.
  return <NoticeList key={openId ?? "none"} notices={notices} initialOpenId={openId} />;
}

function NoticeSkeleton() {
  return (
    <ul aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="flex flex-col gap-2 border-b border-line px-4 py-5 lg:px-0">
          <div className="h-3 w-20 animate-pulse rounded bg-surface" />
          <div className="h-5 w-3/4 animate-pulse rounded bg-surface" />
        </li>
      ))}
    </ul>
  );
}
