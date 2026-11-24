// 통계 (/admin/stats · Figma ADMIN 10)
// 기간(1 · 7 · 30일 빠른 선택 또는 날짜 직접 선택) → 요약 숫자 4개(앞 기간 대비)
// → 방문 차트 · 가입 차트 · 찜 차트 → 많이 찜된 디자인 10
// 방문 = 같은 사람이 여러 번 와도 모두 셈 / 순 방문자 = 기간 안에 온 서로 다른 사람 수
// 하루만 고르면 차트가 시간별(0~23시), 이틀 이상이면 날짜별이에요.
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { StatChart } from "@/components/admin/charts";
import { EmptyState, Table, Td, Th, Tr } from "@/components/admin/table";
import { PageHeader } from "@/components/admin/ui";
import { parseStatsQuery, todayKst } from "@/lib/admin-stats-query";
import { getAdminStats, type StatTotals } from "@/lib/data/admin-stats";
import { PeriodPicker } from "./period-picker";

export const metadata: Metadata = { title: "통계" };

const BLUE = "#2a78d6";
const ORANGE = "#eb6834";

export default function AdminStatsPage({ searchParams }: PageProps<"/admin/stats">) {
  return (
    <>
      <PageHeader title="통계" />
      <Suspense fallback={<StatsSkeleton />}>
        <Stats searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Stats({ searchParams }: { searchParams: PageProps<"/admin/stats">["searchParams"] }) {
  // 주소를 먼저 읽어야 해요. (요청 정보를 읽기 전에 "지금 시각"을 쓰면 Next가 빌드 때 고정된 값으로 착각해요)
  const params = await searchParams;
  const today = todayKst();
  const query = parseStatsQuery(params, today);
  const stats = await getAdminStats(query.from, query.to);
  const labels = stats.series.map((d) => d.label);
  const chart = { labels, xUnit: stats.unit, date: stats.from };
  const compareLabel = stats.unit === "hour" ? "전날 대비" : "앞 기간 대비";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        {/* key: 주소가 바뀌면(뒤로가기 등) 날짜 칸도 주소에 맞게 다시 채워요. */}
        <PeriodPicker key={`${query.from}~${query.to}`} from={query.from} to={query.to} preset={query.preset} today={today} />
        <p className="text-[15px] leading-[22px] font-medium text-a-fg-secondary tabular-nums">
          {stats.from === stats.to ? stats.from : `${stats.from} ~ ${stats.to}`}
        </p>
      </div>

      <section aria-label="요약" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="방문" unit="회" k="visits" stats={stats} compareLabel={compareLabel} />
        <Kpi label="순 방문자" unit="명" k="visitors" stats={stats} compareLabel={compareLabel} />
        <Kpi label="신규 가입" unit="명" k="signups" stats={stats} compareLabel={compareLabel} />
        <Kpi label="찜" unit="개" k="saves" stats={stats} compareLabel={compareLabel} />
      </section>

      <div className="mt-6 flex flex-col gap-6">
        <StatChart
          {...chart}
          title="방문 · 순 방문자"
          kind="line"
          unit=""
          yTitle="방문 횟수 · 방문자 수"
          series={[
            { key: "visits", label: "방문", color: BLUE, values: stats.series.map((d) => d.visits) },
            { key: "visitors", label: "순 방문자", color: ORANGE, values: stats.series.map((d) => d.visitors) },
          ]}
        />
        {/* 가입과 찜은 의미가 달라서 차트를 나눠요 (한 차트에 두 기준을 섞지 않음) */}
        <div className="grid gap-6 lg:grid-cols-2">
          <StatChart
            {...chart}
            title="신규 가입"
            kind="bar"
            unit="명"
            yTitle="가입자 수 (명)"
            series={[{ key: "signups", label: "신규 가입", color: BLUE, values: stats.series.map((d) => d.signups) }]}
          />
          <StatChart
            {...chart}
            title="찜"
            kind="bar"
            unit="개"
            yTitle="찜한 횟수 (개)"
            series={[{ key: "saves", label: "찜", color: BLUE, values: stats.series.map((d) => d.saves) }]}
          />
        </div>
        {/* 많이 찜된 디자인: 신규 가입 차트와 같은 절반 너비 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <TopDesigns top={stats.top} />
        </div>
      </div>
    </>
  );
}

function TopDesigns({ top }: { top: { id: string; saves: number; title: string | null; thumbnailUrl: string | null }[] }) {
  return (
    <section aria-labelledby="top-designs" className="rounded-xl border border-a-line bg-a-base p-6">
      <h2 id="top-designs" className="mb-4 text-lg leading-7 font-bold">
        많이 찜된 디자인
      </h2>
      {top.length === 0 ? (
        <EmptyState>이 기간에 찜한 디자인이 없어요.</EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th className="w-14 text-center">순위</Th>
              <Th className="w-20">디자인</Th>
              <Th>제목</Th>
              <Th className="w-20 text-right">찜</Th>
            </tr>
          </thead>
          <tbody>
            {top.map((d, i) => (
              <Tr key={d.id}>
                <Td className="text-center font-bold tabular-nums">{i + 1}</Td>
                <Td>
                  <div className="relative size-12 overflow-hidden rounded-md bg-a-muted">
                    {d.thumbnailUrl && <Image src={d.thumbnailUrl} alt="" fill sizes="48px" className="object-cover" />}
                  </div>
                </Td>
                <Td className="max-w-0">
                  <Link href={`/admin/designs/${d.id}`} className="block truncate hover:underline">
                    {d.title ?? "삭제된 디자인"}
                  </Link>
                </Td>
                <Td className="text-right font-bold tabular-nums">{d.saves.toLocaleString("ko-KR")}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}
    </section>
  );
}

// 요약 숫자: 이번 기간 합계 + 앞 기간 대비 증감 (색 대신 ▲▼ 기호와 글자로 표시)
function Kpi({
  label,
  unit,
  k,
  stats,
  compareLabel,
}: {
  label: string;
  unit: string;
  k: keyof StatTotals;
  stats: { totals: StatTotals; previous: StatTotals };
  compareLabel: string;
}) {
  const now = stats.totals[k];
  const prev = stats.previous[k];
  const diff = now - prev;
  const change =
    prev === 0 ? (now === 0 ? "변화 없음" : `+${now.toLocaleString("ko-KR")}`) : `${diff > 0 ? "▲ " : diff < 0 ? "▼ " : ""}${Math.abs(Math.round((diff / prev) * 100))}%`;
  return (
    <div className="rounded-xl border border-a-line bg-a-base p-6">
      <p className="text-[15px] leading-[22px] font-medium text-a-fg-secondary">{label}</p>
      <p className="mt-2 text-[32px] leading-10 font-bold tabular-nums">
        {now.toLocaleString("ko-KR")}
        <span className="ml-1 text-base font-medium text-a-fg-tertiary">{unit}</span>
      </p>
      <p className="mt-1 text-sm leading-5 text-a-fg-secondary tabular-nums">
        {compareLabel} <span className="font-bold text-a-fg">{change}</span>
      </p>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="h-11 w-[640px] max-w-full animate-pulse rounded-lg bg-a-muted" />
      <div className="grid grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-xl bg-a-muted" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-xl bg-a-muted" />
    </div>
  );
}
