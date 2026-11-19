// 관리자 홈 (/admin · Figma ADMIN 01)
// 오늘의 핵심 숫자(방문자 · 찜 · 신규 가입)를 Today Report 카드 하나로 보여줘요.
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/ui";
import { getTodayStats } from "@/lib/data/admin-stats";
import { TodayReport, TodayReportSkeleton } from "./today-report";

export const metadata: Metadata = { title: "관리자 홈" };

export default function AdminHomePage() {
  return (
    <>
      <PageHeader title="홈" />
      <Suspense fallback={<TodayReportSkeleton />}>
        <Report />
      </Suspense>
    </>
  );
}

async function Report() {
  const stats = await getTodayStats();
  return <TodayReport stats={stats} />;
}
